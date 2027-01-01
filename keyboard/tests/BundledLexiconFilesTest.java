package biz.tujia.ime;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;

public final class BundledLexiconFilesTest {
    private static final BundledLexiconFiles.Publisher ATOMIC = (from, to) ->
            Files.move(from.toPath(), to.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);

    private static byte[] fixture(int size, int seed) {
        byte[] data = new byte[size];
        for (int i = 0; i < size; i++) {
            seed = seed * 1664525 + 1013904223;
            data[i] = (byte) (seed >>> 24);
        }
        return data;
    }

    private static String hash(InputStream input) throws Exception {
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[64 * 1024];
        int n;
        while ((n = input.read(buffer)) != -1) sha.update(buffer, 0, n);
        StringBuilder hex = new StringBuilder();
        for (byte b : sha.digest()) hex.append(String.format("%02x", b & 255));
        return hex.toString();
    }

    private static BundledLexiconFiles.Expected expected(byte[] data) throws Exception {
        return new BundledLexiconFiles.Expected(data.length, hash(new ByteArrayInputStream(data)));
    }

    private static File dir(File parent, String name) throws IOException {
        File value = new File(parent, name);
        if (!value.mkdirs()) throw new IOException("Cannot make " + value);
        return value;
    }

    private static void check(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }

    @FunctionalInterface
    private interface Checked { void run() throws Exception; }

    private static void fail(Checked call) throws Exception {
        try {
            call.run();
        } catch (IOException expected) {
            return;
        }
        throw new AssertionError("Expected IOException");
    }

    private static void clean(File directory) {
        File[] children = directory.listFiles();
        if (children != null) for (File child : children) clean(child);
        directory.delete();
    }

    private static void noPublishedImage(File directory) {
        String[] files = directory.list((d, name) ->
                name.endsWith(".bzi") || name.endsWith(".partial"));
        check(files != null && files.length == 0, "Failure published or leaked an image");
    }

    private static void regressions(File root) throws Exception {
        byte[] contents = fixture(2 * 1024 * 1024 + 17, 42);
        BundledLexiconFiles.Expected expected = expected(contents);
        String manifest = contents.length + "\t" + expected.sha256 + "\n";
        BundledLexiconFiles.Expected parsed = BundledLexiconFiles.Expected.read(
                new ByteArrayInputStream(manifest.getBytes(StandardCharsets.US_ASCII)));
        check(parsed.size == expected.size && parsed.sha256.equals(expected.sha256), "Manifest roundtrip");
        fail(() -> BundledLexiconFiles.Expected.read(new ByteArrayInputStream(
                ("1\t../" + expected.sha256 + "\n").getBytes(StandardCharsets.US_ASCII))));
        fail(() -> BundledLexiconFiles.Expected.read(new ByteArrayInputStream(new byte[129])));
        fail(() -> BundledLexiconFiles.Expected.read(new ByteArrayInputStream(
                ("9999999999\t" + expected.sha256 + "\n").getBytes(StandardCharsets.US_ASCII))));

        File simultaneous = dir(root, "simultaneous");
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger opens = new AtomicInteger(), created = new AtomicInteger();
        AtomicReference<Throwable> errors = new AtomicReference<>();
        Runnable writer = () -> {
            try {
                start.await();
                BundledLexiconFiles.Prepared result = BundledLexiconFiles.prepare(simultaneous, expected, () -> {
                    opens.incrementAndGet();
                    return new ByteArrayInputStream(contents);
                }, ATOMIC);
                if (result.created) created.incrementAndGet();
                check(Arrays.equals(contents, Files.readAllBytes(result.image.toPath())), "Concurrent bytes differ");
            } catch (Throwable failure) {
                errors.compareAndSet(null, failure);
            }
        };
        Thread a = new Thread(writer), b = new Thread(writer);
        a.start(); b.start(); start.countDown(); a.join(); b.join();
        if (errors.get() != null) throw new AssertionError(errors.get());
        check(opens.get() == 1 && created.get() == 1, "Concurrent preparations duplicated work");

        BundledLexiconFiles.Prepared existing = BundledLexiconFiles.prepare(simultaneous, expected,
                () -> { throw new AssertionError("Warm start reopened compressed data"); }, ATOMIC);
        check(!existing.created, "Warm start should use existing image");

        File failed = dir(root, "failed");
        fail(() -> BundledLexiconFiles.prepare(failed, expected,
                () -> new ByteArrayInputStream(Arrays.copyOf(contents, contents.length - 1)), ATOMIC));
        noPublishedImage(failed);
        fail(() -> BundledLexiconFiles.prepare(failed, expected,
                () -> new ByteArrayInputStream(Arrays.copyOf(contents, contents.length + 1)), ATOMIC));
        noPublishedImage(failed);
        byte[] corrupted = contents.clone();
        corrupted[100] ^= 1;
        fail(() -> BundledLexiconFiles.prepare(failed, expected,
                () -> new ByteArrayInputStream(corrupted), ATOMIC));
        noPublishedImage(failed);
        fail(() -> BundledLexiconFiles.prepare(failed, expected,
                () -> new ByteArrayInputStream(contents), (from, to) -> { throw new IOException("interrupted publish"); }));
        noPublishedImage(failed);
        // Interrupted previous process may leave a private partial or truncated final.
        File partial = new File(failed, "image-stale.partial");
        Files.write(partial.toPath(), new byte[200]);
        File truncated = new File(failed, "lexicon-" + expected.sha256 + ".bzi");
        Files.write(truncated.toPath(), new byte[20]);
        BundledLexiconFiles.Prepared recovered = BundledLexiconFiles.prepare(failed, expected,
                () -> new ByteArrayInputStream(contents), ATOMIC);
        check(recovered.created && !partial.exists() && Arrays.equals(contents, Files.readAllBytes(recovered.image.toPath())),
                "Recovery from interrupted install");

        // Same-length cache corruption is not scanned on a normal startup;
        // only the native-load-error repair path performs full verification.
        File repairDir = dir(root, "repair");
        BundledLexiconFiles.Prepared original = BundledLexiconFiles.prepare(repairDir, expected,
                () -> new ByteArrayInputStream(contents), ATOMIC);
        check(original.image.setWritable(true), "Cannot simulate private cache corruption");
        Files.write(original.image.toPath(), corrupted);
        check(original.image.setReadOnly(), "Cannot restore read-only cache protection");
        check(!BundledLexiconFiles.prepare(repairDir, expected,
                () -> { throw new AssertionError("Ordinary mmap open must not hash or reread"); }, ATOMIC).created,
                "Ordinary path must not repair");
        fail(() -> BundledLexiconFiles.repair(repairDir, expected,
                () -> new ByteArrayInputStream(corrupted), ATOMIC));
        check(Arrays.equals(corrupted, Files.readAllBytes(original.image.toPath())),
                "Failed repair must not publish a replacement");
        AtomicInteger repairOpens = new AtomicInteger(), repairCreated = new AtomicInteger();
        AtomicReference<Throwable> repairErrors = new AtomicReference<>();
        CountDownLatch repairStart = new CountDownLatch(1);
        Runnable repairer = () -> {
            try {
                repairStart.await();
                BundledLexiconFiles.Prepared repaired = BundledLexiconFiles.repair(repairDir, expected,
                        () -> { repairOpens.incrementAndGet(); return new ByteArrayInputStream(contents); }, ATOMIC);
                if (repaired.created) repairCreated.incrementAndGet();
                check(Arrays.equals(contents, Files.readAllBytes(repaired.image.toPath())), "Repaired image differs");
            } catch (Throwable failure) { repairErrors.compareAndSet(null, failure); }
        };
        Thread fixA = new Thread(repairer), fixB = new Thread(repairer);
        fixA.start(); fixB.start(); repairStart.countDown(); fixA.join(); fixB.join();
        if (repairErrors.get() != null) throw new AssertionError(repairErrors.get());
        check(repairOpens.get() == 1 && repairCreated.get() == 1, "Concurrent repair duplicated extraction");
        check(!BundledLexiconFiles.repair(repairDir, expected,
                () -> { throw new AssertionError("Verified cache does not need regeneration"); }, ATOMIC).created,
                "Already repaired cache must not be replaced");

        // On Android/POSIX, pruning a stale pathname must preserve an already-open descriptor.
        byte[] newer = fixture(1024 * 1024, 63);
        BundledLexiconFiles.Expected next = expected(newer);
        try (InputStream old = new FileInputStream(recovered.image)) {
            BundledLexiconFiles.Prepared latest = BundledLexiconFiles.prepare(failed, next,
                    () -> new ByteArrayInputStream(newer), ATOMIC);
            check(latest.created && !recovered.image.exists(), "Old image was not pruned");
            check(hash(old).equals(expected.sha256), "Already-open prior generation changed");
        }

        // Close the stream after a failed digest as well as after a successful write.
        System.out.println("PASS: manifest, concurrency, warm reuse, wrong/truncated/oversized bytes, "
                + "publication failure, interrupted-file recovery, same-length exceptional repair, immutable-generation pruning");
    }

    private static void copy(InputStream input, OutputStream output) throws IOException {
        byte[] buffer = new byte[64 * 1024];
        int n;
        while ((n = input.read(buffer)) != -1) output.write(buffer, 0, n);
    }

    private static BundledLexiconFiles.Expected expectedZip(ZipFile zip, String name) throws Exception {
        ZipEntry entry = zip.getEntry(name);
        try (InputStream stream = zip.getInputStream(entry)) {
            return new BundledLexiconFiles.Expected(entry.getSize(), hash(stream));
        }
    }

    private static void worker(File directory, File compressed, String sha, String size) throws Exception {
        BundledLexiconFiles.Expected expected = new BundledLexiconFiles.Expected(Long.parseLong(size), sha);
        try (ZipFile zip = new ZipFile(compressed)) {
            BundledLexiconFiles.Prepared image = BundledLexiconFiles.prepare(directory, expected,
                    () -> zip.getInputStream(zip.getEntry("lexicon.bzi")), ATOMIC);
            try (InputStream stream = new FileInputStream(image.image)) {
                check(hash(stream).equals(expected.sha256), "Cross-process image digest");
            }
            System.out.println("created=" + image.created);
        }
    }

    private static void actual(File root, File apk, File exported) throws Exception {
        File compressed = new File(root, "payload.zip");
        BundledLexiconFiles.Expected expected;
        try (ZipFile original = new ZipFile(apk)) {
            expected = expectedZip(original, "assets/lexicon.bzi");
            try (InputStream input = original.getInputStream(original.getEntry("assets/lexicon.bzi"));
                 ZipOutputStream zip = new ZipOutputStream(new FileOutputStream(compressed))) {
                zip.setLevel(9);
                zip.putNextEntry(new ZipEntry("lexicon.bzi"));
                copy(input, zip);
                zip.closeEntry();
            }
        }
        try (ZipFile zip = new ZipFile(compressed)) {
            long compressedSize = zip.getEntry("lexicon.bzi").getCompressedSize();
            File work = dir(root, "actual");
            long start = System.nanoTime();
            BundledLexiconFiles.Prepared prepared = BundledLexiconFiles.prepare(work, expected,
                    () -> zip.getInputStream(zip.getEntry("lexicon.bzi")), ATOMIC);
            long materialize = System.nanoTime() - start;
            start = System.nanoTime();
            BundledLexiconFiles.prepare(work, expected,
                    () -> { throw new AssertionError("Warm access read source"); }, ATOMIC);
            long warm = System.nanoTime() - start;
            try (InputStream input = new FileInputStream(prepared.image)) {
                check(hash(input).equals(expected.sha256), "Extracted official BZI differs");
            }
            if (exported != null) {
                File parent = exported.getCanonicalFile().getParentFile();
                if (parent != null) parent.mkdirs();
                Files.copy(prepared.image.toPath(), exported.toPath(), StandardCopyOption.REPLACE_EXISTING);
            }
            System.out.printf("Official APK index: %d bytes -> %d bytes deflated; SHA256=%s; "
                    + "host verified stream %.3f ms; warm path %.3f ms%n", expected.size, compressedSize,
                    expected.sha256, materialize / 1000000.0, warm / 1000000.0);
        }
        File simultaneous = dir(root, "cross-process");
        String java = new File(System.getProperty("java.home"), "bin/java").getAbsolutePath();
        String[] command = {java, "-cp", System.getProperty("java.class.path"), BundledLexiconFilesTest.class.getName(),
                "--worker", simultaneous.getPath(), compressed.getPath(), expected.sha256, Long.toString(expected.size)};
        Process a = new ProcessBuilder(command).start(), b = new ProcessBuilder(command).start();
        String outA = new String(a.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
        String outB = new String(b.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
        check(a.waitFor() == 0 && b.waitFor() == 0, "Cross-process worker failed");
        check(!outA.equals(outB) && (outA.equals("created=true") || outB.equals("created=true")),
                "Both processes materialized: " + outA + " / " + outB);
        System.out.println("PASS: two simultaneous Java processes materialized one official APK image");
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 0 && args[0].equals("--worker")) {
            worker(new File(args[1]), new File(args[2]), args[3], args[4]);
            return;
        }
        File root = Files.createTempDirectory("bizic-bzi-test").toFile();
        try {
            regressions(root);
            if (args.length != 0) actual(root, new File(args[0]), args.length > 1 ? new File(args[1]) : null);
        } finally {
            clean(root);
        }
    }
}

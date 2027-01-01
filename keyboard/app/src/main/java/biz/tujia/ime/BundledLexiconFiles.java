package biz.tujia.ime;

import java.io.File;
import java.io.FileOutputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.io.RandomAccessFile;
import java.nio.channels.FileLock;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/** Installs an immutable, APK-authenticated image once, without a whole-image heap allocation. */
final class BundledLexiconFiles {
    private static final int BUFFER_BYTES = 64 * 1024;
    private static final long MAX_IMAGE_BYTES = 256L * 1024 * 1024;

    interface Source { InputStream open() throws IOException; }
    interface Publisher { void publish(File from, File to) throws IOException; }

    static final class Expected {
        final long size;
        final String sha256;

        Expected(long size, String sha256) throws IOException {
            if (size <= 0 || size > MAX_IMAGE_BYTES || !sha256.matches("[0-9a-f]{64}"))
                throw new IOException("Invalid bundled lexicon manifest");
            this.size = size;
            this.sha256 = sha256;
        }

        static Expected read(InputStream input) throws IOException {
            byte[] manifest = new byte[128];
            int length = 0;
            int b;
            while ((b = input.read()) != -1) {
                if (length == manifest.length) throw new IOException("Bundled lexicon manifest too large");
                manifest[length++] = (byte) b;
            }
            String line = new String(manifest, 0, length, StandardCharsets.US_ASCII);
            if (!line.matches("[0-9]{1,10}\\t[0-9a-f]{64}\\n"))
                throw new IOException("Malformed bundled lexicon manifest");
            int tab = line.indexOf('\t');
            return new Expected(Long.parseLong(line.substring(0, tab)),
                    line.substring(tab + 1, line.length() - 1));
        }
    }

    static final class Prepared {
        final File image;
        final boolean created;

        Prepared(File image, boolean created) {
            this.image = image;
            this.created = created;
        }
    }

    private static boolean ready(File image, Expected expected) {
        // Only a successfully hashed, fsynced temporary is published under
        // this SHA-named path. The private read-only image is never edited.
        // Do not hash the whole file on every process start: mmap must remain lazy.
        return image.isFile() && image.length() == expected.size;
    }

    private static MessageDigest sha256() throws IOException {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException impossible) {
            throw new IOException(impossible);
        }
    }

    private static String hex(byte[] bytes) {
        final char[] chars = "0123456789abcdef".toCharArray();
        char[] result = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 255;
            result[2 * i] = chars[v >>> 4];
            result[2 * i + 1] = chars[v & 15];
        }
        return new String(result);
    }

    // Only the exceptional native-load-failure path reads an existing image in full.
    private static boolean verified(File image, Expected expected) throws IOException {
        MessageDigest digest = sha256();
        byte[] buffer = new byte[BUFFER_BYTES];
        long count = 0;
        try (InputStream input = new FileInputStream(image)) {
            int n;
            while ((n = input.read(buffer)) != -1) {
                if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                count += n;
                if (count > expected.size) return false;
                digest.update(buffer, 0, n);
            }
        } catch (InterruptedIOException interrupted) {
            throw interrupted;
        } catch (IOException unreadable) {
            return false;
        }
        return count == expected.size && expected.sha256.equals(hex(digest.digest()));
    }

    static synchronized Prepared prepare(File directory, Expected expected, Source source,
                                         Publisher publisher) throws IOException {
        return prepare(directory, expected, source, publisher, false);
    }

    // Revalidate inside the cross-process lock; another process may already
    // have repaired the generation after the failed native load.
    static synchronized Prepared repair(File directory, Expected expected, Source source,
                                        Publisher publisher) throws IOException {
        return prepare(directory, expected, source, publisher, true);
    }

    private static Prepared prepare(File directory, Expected expected, Source source,
                                    Publisher publisher, boolean verifyCached) throws IOException {
        if (!directory.isDirectory() && !directory.mkdirs() && !directory.isDirectory())
            throw new IOException("Cannot create private lexicon directory");
        File image = new File(directory, "lexicon-" + expected.sha256 + ".bzi");
        if (!verifyCached && ready(image, expected)) return new Prepared(image, false);
        // Synchronization above covers threads in this process. The file lock
        // coordinates separate reader/IME processes and survives interrupted writers.
        try (RandomAccessFile guard = new RandomAccessFile(new File(directory, ".prepare.lock"), "rw");
             FileLock ignored = guard.getChannel().lock()) {
            boolean existing = ready(image, expected);
            if (existing && (!verifyCached || verified(image, expected)))
                return new Prepared(image, false);
            File[] interrupted = directory.listFiles((dir, name) -> name.startsWith("image-")
                    && name.endsWith(".partial"));
            if (interrupted != null) for (File file : interrupted) file.delete();
            // An incomplete file may be removed; a same-size corrupt file is
            // atomically replaced only after the replacement passes SHA-256.
            if (!existing && image.exists() && !image.delete())
                throw new IOException("Cannot replace incomplete bundled lexicon");

            File temporary = File.createTempFile("image-", ".partial", directory);
            try {
                MessageDigest digest = sha256();
                long count = 0;
                byte[] buffer = new byte[BUFFER_BYTES];
                try (InputStream input = source.open();
                     FileOutputStream output = new FileOutputStream(temporary)) {
                    int n;
                    while ((n = input.read(buffer)) != -1) {
                        if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                        count += n;
                        if (count > expected.size) throw new IOException("Bundled lexicon too large");
                        digest.update(buffer, 0, n);
                        output.write(buffer, 0, n);
                    }
                    if (count != expected.size || !expected.sha256.equals(hex(digest.digest())))
                        throw new IOException("Bundled lexicon failed length or SHA-256 verification");
                    output.getFD().sync();
                }
                if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                if (!temporary.setReadOnly()) throw new IOException("Cannot protect prepared lexicon");
                publisher.publish(temporary, image);
                if (!ready(image, expected))
                    throw new IOException("Bundled lexicon was not published");
                // Keep the new generation; old already-open descriptors remain valid
                // on Android even if their paths are unlinked. Online update images
                // live outside this directory and are not touched.
                File[] stale = directory.listFiles((dir, name) -> name.matches("lexicon-[0-9a-f]{64}[.]bzi"));
                if (stale != null) for (File file : stale) if (!file.equals(image)) file.delete();
                return new Prepared(image, true);
            } finally {
                temporary.delete();
            }
        }
    }

    private BundledLexiconFiles() {}
}

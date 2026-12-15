package biz.tujia.ime;

import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.security.cert.Certificate;
import java.util.*;
import java.util.zip.ZipFile;
import javax.net.ssl.HttpsURLConnection;

/** Entry point for test_content_delta.py. Never contacts a real release server. */
public class ContentDeltaTest {
    static byte[] payload;
    static String mode;
    static Path segmentDir;
    static long now;
    static List<String> requests = new ArrayList<>();

    static void require(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
    }

    interface Operation { void run() throws Exception; }

    static void reject(Operation operation) throws Exception {
        try { operation.run(); }
        catch (IOException expected) { return; }
        throw new AssertionError("Expected an invalid download or patch to be rejected");
    }

    static class Response extends HttpsURLConnection {
        int offset;
        Response(URL url) { super(url); }
        public int getResponseCode() {
            String range = getRequestProperty("Range");
            requests.add(url.getHost() + " " + range);
            if (mode.equals("redirect")) return 302;
            if (range == null || mode.equals("restart")
                    || (mode.equals("mirror") && url.getHost().equals("gitee.com"))) return 200;
            offset = Integer.parseInt(range.substring(6, range.length() - 1));
            return 206;
        }
        public String getHeaderField(String name) {
            if (name.equals("Location")) return "https://untrusted.invalid/file";
            if (mode.equals("wrong-range")) return "bytes 0-10/11";
            return "bytes " + offset + "-" + (payload.length - 1) + "/" + payload.length;
        }
        public InputStream getInputStream() throws IOException {
            if (segmentDir != null) {
                require(url.getHost().equals("gitee.com"), "GitHub unavailable");
                require(offset == 0, "Mirror does not support Range");
                String name = Path.of(url.getPath()).getFileName().toString();
                byte[] data = Files.readAllBytes(segmentDir.resolve(name));
                if (mode.equals("corrupt")) data[0] ^= 1;
                if (mode.equals("swapped")) data = Files.readAllBytes(segmentDir.resolve(name.replace(".seg1", ".seg0")));
                return new ByteArrayInputStream(data) {
                    public int read(byte[] b, int off, int count) {
                        int n = super.read(b, off, count);
                        if (n > 0) now += n * 400000L; // 20 kbit/s
                        return n;
                    }
                };
            }
            int count = mode.equals("cut") ? 1024 : payload.length - offset;
            return new ByteArrayInputStream(payload, offset, count);
        }
        public void connect() {}
        public void disconnect() {}
        public boolean usingProxy() { return false; }
        public String getCipherSuite() { return ""; }
        public Certificate[] getLocalCertificates() { return null; }
        public Certificate[] getServerCertificates() { return null; }
    }

    static void transport(Path dir) throws Exception {
        String digest = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(payload));
        Path part = ContentDownload.partial(dir.toFile(), digest).toPath();
        Operation fetch = () -> new ContentDownload().fetch(ContentDownload.GITEE, "test.delta",
                dir.toFile(), payload.length, digest, null);
        for (String scenario : List.of("resume", "mirror", "restart", "wrong-range")) {
            requests.clear();
            mode = "cut";
            reject(fetch);
            require(Files.size(part) == 1024, "Lost partial data");
            mode = scenario;
            if (mode.equals("wrong-range")) {
                reject(fetch);
                require(Files.size(part) == 1024, "Appended a mismatched range");
            } else {
                fetch.run();
                require(Arrays.equals(Files.readAllBytes(part), payload), "Resume corrupted bytes");
            }
            require(requests.get(1).equals("gitee.com bytes=1024-"), "Wrong range");
            if (mode.equals("mirror")) require(requests.size() == 2, "Unnecessary origin request");
            Files.delete(part);
        }
        mode = "redirect";
        reject(fetch);
        mode = "normal";
        payload[0] ^= 1;
        reject(fetch);
        require(!Files.exists(part), "Corrupt payload retained");
    }

    static void segmented(Path payloadPath, PublicKey key) throws Exception {
        segmentDir = payloadPath.getParent();
        String name = payloadPath.getFileName().toString();
        byte[] original = Files.readAllBytes(payloadPath);
        String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(original));
        Path part = ContentDownload.partial(segmentDir.toFile(), hash).toPath();
        ContentProgress progress = new ContentProgress(segmentDir.toFile());
        Operation attempt = () -> new ContentDownload(() -> now, progress).fetch(ContentDownload.GITEE, name,
                segmentDir.toFile(), original.length, hash, key);
        mode = "normal";
        try { attempt.run(); throw new AssertionError("Expected first job to pause"); }
        catch (ContentDownload.Pause expected) { /* another job resumes */ }
        byte[] prefix = Files.readAllBytes(part);
        progress.paused();
        int savedPercent = (int) (prefix.length * 100L / original.length);
        require(Arrays.equals(ContentProgress.read(segmentDir.toFile()),
                new int[]{ContentProgress.PAUSED, savedPercent}), "Wrong saved progress");
        progress.start(part.toFile(), original.length);
        require(Arrays.equals(ContentProgress.read(segmentDir.toFile()),
                new int[]{ContentProgress.DOWNLOADING, savedPercent}), "Resume started at zero");
        require(prefix.length > 1048576 && prefix.length < 2097152, "Expected partial second block");
        for (String fault : List.of("corrupt", "swapped")) {
            mode = fault;
            reject(attempt);
            require(Arrays.equals(prefix, Files.readAllBytes(part)), "Failed segment changed the prefix");
        }
        mode = "normal";
        int jobs = 1;
        while (++jobs < 8) {
            long saved = Files.size(part);
            try { attempt.run(); break; }
            catch (ContentDownload.Pause expected) {
                require(Files.size(part) > saved, "No forward progress");
            }
        }
        require(Files.mismatch(part, payloadPath) == -1, "Wrong segmented result");
        require(ContentProgress.read(segmentDir.toFile())[0] == ContentProgress.VERIFYING, "Missing verification");
        progress.clear();
        require(ContentProgress.read(segmentDir.toFile()) == null, "Stale progress after success");
        System.out.println("Gitee only, no Range: verified " + name + " in " + jobs + " jobs");
    }

    public static void main(String[] args) throws Exception {
        URL.setURLStreamHandlerFactory(protocol -> protocol.equals("https") ? new URLStreamHandler() {
            protected URLConnection openConnection(URL url) { return new Response(url); }
        } : null);
        if (args[3].equals("segments")) {
            try (InputStream cert = Files.newInputStream(Path.of(args[0]))) {
                PublicKey key = CertificateFactory.getInstance("X.509").generateCertificate(cert).getPublicKey();
                segmented(Path.of(args[1]), key);
                segmented(Path.of(args[2]), key);
            }
            return;
        }
        File old = new File(args[0]), target = new File(args[1]), patch = new File(args[2]);
        int base;
        try (ZipFile zip = new ZipFile(old)) {
            base = Integer.parseInt(new String(zip.getInputStream(zip.getEntry("version")).readAllBytes()));
        }
        int size = Math.toIntExact(target.length());
        Path output = Files.createTempFile("content-test", ".zip");
        try {
            try (ZipFile apk = new ZipFile(args[3]); ZipFile original = new ZipFile(old)) {
                ContentAssets assets = name -> apk.getInputStream(apk.getEntry("assets/" + name));
                BundledContent bundled = new BundledContent(assets);
                for (var entry : Collections.list(original.entries())) {
                    try (InputStream actual = bundled.open(entry.getName());
                         InputStream expected = original.getInputStream(entry)) {
                        require(Arrays.equals(expected.readAllBytes(), actual.readAllBytes()), entry.getName());
                    }
                }
                reject(() -> bundled.open("missing.tsv"));
                File absent = new File(args[3] + ".missing");
                try (OutputStream out = Files.newOutputStream(output)) {
                    ContentDelta.apply(ContentDelta.source(base, base, assets, absent), patch, base, size, out);
                }
                require(!absent.exists() && Files.mismatch(output, target.toPath()) == -1, "Bad first update from APK");
            }
            try (OutputStream out = Files.newOutputStream(output)) {
                ContentDelta.apply(ContentDelta.source(base, base - 1, null, old), patch, base, size, out);
            }
            require(Files.mismatch(output, target.toPath()) == -1, "Wrong rebuilt ZIP");
            OutputStream sink = OutputStream.nullOutputStream();
            reject(() -> ContentDelta.apply(old, patch, base + 1, size, sink));
            reject(() -> ContentDelta.apply(old, patch, base, size - 1, sink));
            reject(() -> ContentDelta.apply(old, patch, base, size + 1, sink));
            if (target.getName().equals("new.zip")) {
                payload = Files.readAllBytes(patch.toPath());
                transport(target.toPath().getParent());
                for (int[] command : new int[][]{{-2, 1}, {0, 0}, {0, -1}, {Integer.MAX_VALUE, 1}, {-1, 1}}) {
                    try (DataOutputStream out = new DataOutputStream(Files.newOutputStream(output))) {
                        out.writeInt(base);
                        out.writeInt(command[0]);
                        out.writeInt(command[1]);
                    }
                    reject(() -> ContentDelta.apply(old, output.toFile(), base, size, sink));
                }
            }
            System.out.println("Verified " + target.getName() + " from " + base);
        } finally { Files.deleteIfExists(output); }
    }
}

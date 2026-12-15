package biz.tujia.ime;

import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;
import javax.net.ssl.HttpsURLConnection;

/** Shared transport for manifests, full ZIPs and deltas. A partial is keyed by signed SHA-256. */
final class ContentDownload {
    static final String GITEE = "https://gitee.com/luggroo/bizic-dictionary/releases/download/language-data-v1/";
    static final String GITHUB = "https://github.com/luggroo/bizic-dictionary/releases/download/language-data-v1/";

    private static final long BUDGET = TimeUnit.MINUTES.toNanos(8);
    private static final int BLOCK = 1024 * 1024;
    private final LongSupplier clock;
    private final long started;

    private final ContentProgress progress;

    ContentDownload() { this(System::nanoTime, null); }
    ContentDownload(ContentProgress progress) { this(System::nanoTime, progress); }

    ContentDownload(LongSupplier clock) { this(clock, null); }

    ContentDownload(LongSupplier clock, ContentProgress progress) {
        this.progress = progress;
        this.clock = clock;
        started = clock.getAsLong();
    }

    static final class Pause extends IOException {
        Pause(long saved) { super("Continuing in next job, saved bytes=" + saved); }
    }

    String manifest(String base, String channel) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        get(base, channel + ".json", null, bytes, null, 8192, -1);
        return bytes.toString("UTF-8");
    }

    static File partial(File dir, String digest) {
        return new File(dir, "content-" + digest + ".part");
    }

    File fetch(String base, String name, File dir, int size, String digest, PublicKey segmentKey) throws Exception {
        File part = partial(dir, digest);
        if (part.length() > size) part.delete();
        if (progress != null) progress.start(part, size);
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        // A fresh download is always one request. The mirror can ignore Range,
        // so subsequent jobs use independent signed objects on that same host.
        if (part.length() > 0 && part.length() < size && size > BLOCK
                && segmentKey != null && GITEE.equals(base)) {
            segments(base, name, part, size, digest, segmentKey);
        }
        if (part.length() == size) hashPrefix(part, hash);
        else get(base, name, part, null, hash, size, 0);
        if (progress != null) progress.verifying();
        if (!matches(hash, digest)) {
            part.delete();
            throw new IOException("Wrong SHA-256 for " + name);
        }
        return part;
    }

    private void segments(String base, String name, File part, int size, String digest, PublicKey key)
            throws Exception {
        try (RandomAccessFile file = new RandomAccessFile(part, "rw")) {
            long lastBlock = 0;
            for (int index = (int) (file.length() / BLOCK); index * BLOCK < size; index++) {
                if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                long begin = clock.getAsLong();
                int offset = index * BLOCK;
                int count = Math.min(BLOCK, size - offset);
                // Don't begin another slow block if it is likely to hit the OS cutoff.
                long estimate = lastBlock * count / BLOCK;
                if (begin - started >= BUDGET || begin - started + estimate > TimeUnit.MINUTES.toNanos(9))
                    throw new Pause(file.length());
                ByteArrayOutputStream bytes = new ByteArrayOutputStream(count + 1024);
                get(base, name + ".seg" + index, null, bytes, null, count + 1024, offset);
                byte[] signed = bytes.toByteArray();
                if (signed.length <= count) throw new EOFException("Truncated segment " + index);
                Signature verify = Signature.getInstance(key.getAlgorithm().equals("EC") ? "SHA256withECDSA" : "SHA256withRSA");
                verify.initVerify(key);
                verify.update(("segment-v1 " + digest + " " + index + "\n").getBytes(StandardCharsets.US_ASCII));
                verify.update(signed, 0, count);
                if (!verify.verify(signed, count, signed.length - count))
                    throw new IOException("Invalid segment signature " + index);
                // A stopped direct transfer may end halfway through this block.
                // Replace only that tail and never truncate an earlier block.
                file.seek(offset);
                file.write(signed, 0, count);
                file.getFD().sync();
                lastBlock = clock.getAsLong() - begin;
            }
        }
    }

    static boolean matches(MessageDigest hash, String digest) {
        return digest.equals(String.format(Locale.ROOT, "%064x", new java.math.BigInteger(1, hash.digest())));
    }

    private static void hashPrefix(File file, MessageDigest hash) throws IOException {
        try (InputStream prefix = new FileInputStream(file)) {
            byte[] buf = new byte[32768];
            int n;
            while ((n = prefix.read(buf)) != -1) {
                if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                hash.update(buf, 0, n);
            }
        }
    }

    private void get(String base, String name, File part, OutputStream metadata, MessageDigest hash, int limit, int position) throws IOException {
        long offset = part == null ? 0 : part.length();
        URL url = new URL(base + name);
        for (int hop = 0; hop < 5; hop++) {
            String host = url.getHost();
            boolean trustedHost = GITEE.equals(base)
                    ? host.equals("gitee.com") || host.endsWith(".gitee.com") || host.equals("giteeusercontent.com") || host.endsWith(".giteeusercontent.com")
                    : host.equals("github.com") || host.endsWith(".githubusercontent.com");
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null ||
                    !trustedHost)
                throw new IOException("Unexpected release host");
            HttpsURLConnection http = (HttpsURLConnection) url.openConnection();
            http.setRequestProperty("Accept-Encoding", "identity");
            if (offset > 0) http.setRequestProperty("Range", "bytes=" + offset + "-");
            http.setInstanceFollowRedirects(false);
            http.setUseCaches(false);
            http.setConnectTimeout(12000);
            http.setReadTimeout(20000);
            try {
                int status = http.getResponseCode();
                if (status >= 300 && status < 400) {
                    url = new URL(url, http.getHeaderField("Location"));
                    continue;
                }
                boolean append = offset > 0 && status == 206;
                if (append) {
                    String expected = "bytes " + offset + "-" + (limit - 1) + "/" + limit;
                    if (!expected.equals(http.getHeaderField("Content-Range"))) {
                        if (GITHUB.equals(base)) part.delete();
                        throw new IOException("Unexpected resume range for " + name);
                    }
                } else if (status != 200) {
                    if (status == 416 && offset > 0) part.delete();
                    if (status == 404) throw new FileNotFoundException(name);
                    throw new IOException("HTTP " + status + " for " + name);
                }
                try (InputStream in = http.getInputStream()) {
                    if (part == null) {
                        copy(in, metadata, limit, null, position);
                    } else {
                        if (append) hashPrefix(part, hash);
                        try (FileOutputStream file = new FileOutputStream(part, append)) {
                            copy(in, new DigestOutputStream(file, hash), append ? limit - offset : limit, part, append ? offset : 0);
                            if (part.length() != limit) throw new EOFException("Truncated " + name);
                            file.getFD().sync();
                        }
                    }
                }
                return;
            } finally { http.disconnect(); }
        }
        throw new IOException("Too many redirects");
    }

    private void copy(InputStream in, OutputStream out, long limit, File part, long position) throws IOException {
        byte[] buffer = new byte[32768];
        int n;
        while ((n = in.read(buffer)) != -1) {
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            if ((limit -= n) < 0) throw new IOException("Download exceeds bound");
            out.write(buffer, 0, n);
            if (progress != null && position >= 0) {
                position += n;
                progress.downloaded(position);
            }
            if (part != null && limit > 0 && clock.getAsLong() - started >= BUDGET)
                throw new Pause(part.length());
        }
    }
}

package biz.tujia.ime;

import java.io.*;

/** Counterpart to tools/content_delta.py. Only called after verifying the patch. */
final class ContentDelta {
    interface Source { InputStream open() throws IOException; }

    static Source source(int installed, int bundled, ContentAssets assets, File active) {
        return installed == bundled ? () -> assets.open(BundledContent.ZIP) : () -> new FileInputStream(active);
    }

    static void apply(File active, File patch, int base, int size, OutputStream out) throws IOException {
        apply(() -> new FileInputStream(active), patch, base, size, out);
    }

    static void apply(Source source, File patch, int base, int size, OutputStream out) throws IOException {
        try (DataInputStream in = new DataInputStream(new BufferedInputStream(new FileInputStream(patch)))) {
            if (in.readInt() != base) throw new IOException("Wrong delta base");
            byte[] buffer = new byte[32768];
            int remaining = size;
            while (remaining > 0) {
                int offset = in.readInt(), count = in.readInt();
                if (offset < -1 || count <= 0 || count > remaining)
                    throw new IOException("Invalid delta range");
                remaining -= count;
                if (offset == -1) copy(in, out, buffer, count);
                else {
                    // Both AssetInputStream (stored ZIP) and FileInputStream seek on skip.
                    try (DataInputStream old = new DataInputStream(source.open())) {
                        if (old.skipBytes(offset) != offset) throw new EOFException("Invalid source offset");
                        copy(old, out, buffer, count);
                    }
                }
            }
            if (in.read() != -1) throw new IOException("Trailing delta bytes");
        }
    }

    private static void copy(DataInputStream in, OutputStream out, byte[] buffer, int count) throws IOException {
        while (count > 0) {
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            int n = Math.min(buffer.length, count);
            in.readFully(buffer, 0, n);
            out.write(buffer, 0, n);
            count -= n;
        }
    }
}

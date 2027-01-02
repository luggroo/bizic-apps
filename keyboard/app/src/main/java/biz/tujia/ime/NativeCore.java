package biz.tujia.ime;

import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** Only UTF-8 asset data and UTF-16 editor offsets cross this boundary. */
final class NativeCore {
    static { System.loadLibrary("tujia_core"); }

    private NativeCore() { }

    private static final class LocalAssetStream extends FilterInputStream {
        final int size;
        LocalAssetStream(InputStream input, int size) {
            super(input);
            this.size = size;
        }
    }

    // Opt in only for local assets whose underlying streams report their
    // available length. For concatenated assets pass all component streams,
    // as SequenceInputStream.available() only describes the current one.
    static InputStream withLengthHint(InputStream source, InputStream... parts) {
        if (source == null) return null;
        try {
            long size = 0;
            if (parts.length == 0) size = source.available();
            else for (InputStream part : parts) size += part.available();
            if (size >= 0 && size <= Integer.MAX_VALUE)
                return new LocalAssetStream(source, (int) size);
        } catch (IOException ignored) {
            // Reading may succeed even when a size is unavailable.
        }
        return source;
    }

    static byte[] readAsset(InputStream source) throws IOException {
        try (InputStream input = source) {
            // Local assets can report their remaining length. Read these directly
            // into the final JNI byte array, avoiding a growing backing buffer
            // and a full second copy in ByteArrayOutputStream.toByteArray().
            if (input instanceof LocalAssetStream) {
                byte[] data = new byte[((LocalAssetStream) input).size];
                int offset = 0;
                while (offset < data.length) {
                    int count = input.read(data, offset, data.length - offset);
                    if (count < 0) return Arrays.copyOf(data, offset);
                    if (count == 0) {
                        int next = input.read();
                        if (next == -1) return Arrays.copyOf(data, offset);
                        data[offset++] = (byte) next;
                    } else {
                        offset += count;
                    }
                }
                int next = input.read();
                if (next == -1) return data;
                // Keep the behavior correct even if the reported length is not
                // exact: carry the consumed bytes into the streaming fallback.
                try (ByteArrayOutputStream contents = new ByteArrayOutputStream(data.length)) {
                    contents.write(data);
                    contents.write(next);
                    return readRemaining(input, contents);
                }
            }
            // Other stream types need not report their total length.
            try (ByteArrayOutputStream contents = new ByteArrayOutputStream()) {
                return readRemaining(input, contents);
            }
        }
    }

    private static byte[] readRemaining(InputStream input, ByteArrayOutputStream contents) throws IOException {
        byte[] buffer = new byte[8192];
        int size;
        while ((size = input.read(buffer)) != -1) {
            if (size > 0) contents.write(buffer, 0, size);
            else {
                int next = input.read();
                if (next == -1) break;
                contents.write(next);
            }
        }
        return contents.toByteArray();
    }

    static byte[] encode(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }

    private static native boolean sessionEnabled();
    static final boolean SESSION = sessionEnabled();

    static native long mapLexicon(int fd, long offset, long length) throws IOException;
    static native long loadLexicon(byte[] data, byte[] ngrams, byte[] syllableBigrams, byte[] syllableSenses,
                                  byte[] readings, byte[] glossPinyin) throws IOException;
    static native int handwritingContextLength(long model);
    static native void freeLexicon(long model);
    static native String[] previewFields(long model, byte[] id);
    static native CandidateEngine.Candidate[] lookup(long model, byte[] input, int mode, int orthography,
                                                      int operation, byte[] history, int chineseInput);
    static native boolean matchesSpellingPrefix(byte[] input, byte[] ye, byte[] marked, boolean allowYe);
    static native int scoreHandwritingPrefix(long model, byte[] glyphs, boolean includeChineseGlosses);
    static native String suffix(byte[] draft, int consumedUTF16);
    static native String space(byte[] candidate, char before, char after);

    static native long loadStrokes(byte[] data) throws IOException;
    static native void freeStrokes(long model);
    static native int strokeCount(long model);
    static native String[] recognize(long model, float[][] strokes, int limit);
    static native String recognizeStrongStroke(long model, float[][] strokes);
}

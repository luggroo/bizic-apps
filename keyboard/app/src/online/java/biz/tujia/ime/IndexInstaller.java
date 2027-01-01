package biz.tujia.ime;

import android.content.Context;
import android.system.Os;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Input ZIP is already authenticated by ContentUpdateJob. Its atomic rename
 * remains the commit point for the ZIP and the matching immutable image. */
final class IndexInstaller {
    static File image(Context ctx, int revision) {
        return new File(ctx.getFilesDir(), "lexicon-v1-" + revision + ".bzi");
    }

    private static native void compile(byte[] path, byte[] first, byte[] second, byte[] grams,
            byte[] syllables, byte[] senses, byte[] hand, byte[] glosses) throws IOException;

    private static byte[] read(ZipFile zip, String name) throws IOException {
        if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
        ZipEntry entry = zip.getEntry(name + ".tsv");
        if (entry == null || entry.getSize() < 0 || entry.getSize() > 32L * 1024 * 1024)
            throw new IOException("Missing or invalid table: " + name);
        byte[] data = new byte[(int)entry.getSize()];
        try (DataInputStream in = new DataInputStream(zip.getInputStream(entry))) {
            in.readFully(data);
            if (in.read() != -1) throw new IOException("Invalid table size");
        }
        return data;
    }

    static void prepare(Context ctx, ZipFile zip) throws IOException {
        int revision = ContentChannel.version(zip);
        if (revision <= BuildConfig.CONTENT_REVISION) throw new IOException("Obsolete revision");
        System.loadLibrary("bizic_builder");
        File temp = File.createTempFile("index-", ".partial", ctx.getFilesDir());
        try {
            compile(temp.getAbsolutePath().getBytes(StandardCharsets.UTF_8),
                    read(zip, "words"), read(zip, "northern-words"), read(zip, "ngrams"),
                    read(zip, "syllable_bigrams"), read(zip, "syllable_senses"),
                    Handwriting.ENABLED ? read(zip, "handwriting-readings") : new byte[0],
                    read(zip, "gloss-pinyin"));
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            Os.rename(temp.getPath(), image(ctx, revision).getPath());
        } catch (android.system.ErrnoException error) {
            throw new IOException(error);
        } finally {
            temp.delete();
        }
    }

    static void prune(Context ctx, int revision) {
        File keep = image(ctx, revision);
        File[] stale = ctx.getFilesDir().listFiles((dir, name) ->
                name.matches("lexicon-v1-[0-9]+[.]bzi|index-.*[.]partial"));
        if (stale != null) for (File f : stale) if (!keep.equals(f)) f.delete();
    }
}

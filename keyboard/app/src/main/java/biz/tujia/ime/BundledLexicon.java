package biz.tujia.ime;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.system.ErrnoException;
import android.system.Os;
import android.system.OsConstants;
import android.util.Log;

import java.io.File;
import java.io.FileDescriptor;
import java.io.IOException;
import java.io.InputStream;

/** Compressed APK resource, prepared once; uses the ordinary native mmap loader thereafter. */
final class BundledLexicon {
    private static final String IMAGE = "lexicon.bzi";
    private static volatile BundledLexiconFiles.Expected expected;

    private static BundledLexiconFiles.Expected expected(Context context) throws IOException {
        BundledLexiconFiles.Expected value = expected;
        if (value != null) return value;
        try (InputStream input = context.getAssets().open(IMAGE + ".sha256")) {
            value = BundledLexiconFiles.Expected.read(input);
        }
        expected = value;
        return value;
    }

    private static void publish(File temporary, File image) throws IOException {
        try {
            // Same-directory rename is atomic. Sync the parent directory so
            // an interrupted reboot either leaves the valid image or retries.
            Os.rename(temporary.getPath(), image.getPath());
            File parent = image.getParentFile();
            if (parent == null || !parent.isDirectory())
                throw new IOException("Missing prepared lexicon directory");
            // Android's public OsConstants lacks O_DIRECTORY; the app-owned
            // parent is already a directory, and Linux permits O_RDONLY on it.
            FileDescriptor directory = Os.open(parent.getPath(), OsConstants.O_RDONLY, 0);
            try {
                Os.fsync(directory);
            } finally {
                Os.close(directory);
            }
        } catch (ErrnoException failure) {
            throw new IOException(failure);
        }
    }

    private static File directory(Context context) throws IOException {
        File privateFiles = context.getNoBackupFilesDir();
        if (privateFiles == null) throw new IOException("Private lexicon storage is unavailable");
        return new File(privateFiles, "bundled-lexicon");
    }

    private static InputStream stream(Context context) throws IOException {
        return context.getAssets().open(IMAGE, android.content.res.AssetManager.ACCESS_STREAMING);
    }

    static void repair(Context context) throws IOException {
        BundledLexiconFiles.repair(directory(context), expected(context),
                () -> stream(context), BundledLexicon::publish);
    }

    static AssetFileDescriptor open(Context context) throws IOException {
        long start = SystemClock.elapsedRealtimeNanos();
        BundledLexiconFiles.Expected manifest = expected(context);
        BundledLexiconFiles.Prepared ready = BundledLexiconFiles.prepare(directory(context), manifest,
                () -> stream(context), BundledLexicon::publish);
        ParcelFileDescriptor fd = ParcelFileDescriptor.open(ready.image, ParcelFileDescriptor.MODE_READ_ONLY);
        long length = fd.getStatSize();
        if (length != manifest.size) {
            fd.close();
            throw new IOException("Prepared lexicon changed size");
        }
        Log.i("BundledLexicon", "bundled_open_ms=" +
                (SystemClock.elapsedRealtimeNanos() - start) / 1_000_000.0 + " materialized=" + ready.created);
        return new AssetFileDescriptor(fd, 0, length);
    }

    private BundledLexicon() {}
}

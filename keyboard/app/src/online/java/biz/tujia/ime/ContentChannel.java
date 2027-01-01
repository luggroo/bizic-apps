package biz.tujia.ime;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

import java.util.regex.Pattern;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

final class ContentChannel {
    static final String EDITION = (BuildConfig.KEYBOARD_ONLY ? "keyboard-" : "academy-")
            + (Handwriting.ENABLED ? "handwriting" : "typing");
    static File active(Context ctx) { return new File(ctx.getFilesDir(), "content-v1.zip"); }
    private static ContentAssets current;
    // Pin the descriptor together with the ZipFile. Renaming or unlinking
    // the next generation cannot change an already selected dictionary.
    private static android.os.ParcelFileDescriptor selectedImage;
    static android.content.res.AssetFileDescriptor lexicon(Context ctx) throws IOException {
        synchronized (ContentChannel.class) {
            assets(ctx);
            if (selectedImage != null) return new android.content.res.AssetFileDescriptor(
                    android.os.ParcelFileDescriptor.dup(selectedImage.getFileDescriptor()), 0, selectedImage.getStatSize());
        }
        // Do not hold the content-selection monitor across first-time decompression.
        return BundledLexicon.open(ctx);
    }

    static boolean repairBundledLexicon(Context ctx) throws IOException {
        synchronized (ContentChannel.class) {
            assets(ctx);
            // The process pins its content generation; never replace a
            // downloaded newer dictionary with the APK's bundled version.
            if (selectedImage != null) return false;
        }
        BundledLexicon.repair(ctx);
        return true;
    }

    static synchronized ContentAssets assets(Context ctx) {
        if (current != null) return current;
        ContentAssets packaged = ctx.getApplicationContext().getAssets()::open;
        ContentAssets data = select(ctx, packaged);
        current = name -> {
            String grammar = GrammarAssets.binding(name);
            if (grammar != null) return GrammarAssets.script(grammar, data.open(name + ".json"));
            if (name.startsWith("learning/spelling-converter/")) return packaged.open(name.substring("learning/".length()));
            return allowed(name) ? data.open(name) : packaged.open(name);
        };
        return current;
    }

    private static ContentAssets select(Context ctx, ContentAssets packaged) {
        File file = active(ctx);
        if (file.isFile()) {
            try {
                ZipFile zip = new ZipFile(file);
                int revision;
                try { revision = version(zip); }
                catch (IOException invalid) { zip.close(); throw invalid; }
                if (revision > BuildConfig.CONTENT_REVISION) {
                    try {
                        selectedImage = android.os.ParcelFileDescriptor.open(IndexInstaller.image(ctx, revision),
                                android.os.ParcelFileDescriptor.MODE_READ_ONLY);
                    } catch (IOException missing) {
                        zip.close();
                        // The pre-0.5 updater installed verified TSV archives without
                        // creating an image. Schedule local conversion even offline.
                        try {
                            JobScheduler jobs = ctx.getSystemService(JobScheduler.class);
                            if (jobs.getPendingJob(703) == null) {
                                jobs.schedule(new JobInfo.Builder(703,
                                        new ComponentName(ctx, ContentUpdateJob.class)).build());
                            }
                        } catch (RuntimeException unavailable) {
                            Log.w("ContentUpdates", "Local index migration deferred", unavailable);
                        }
                        throw missing;
                    }
                    return name -> {
                        ZipEntry entry = zip.getEntry(name);
                        if (entry == null) throw new FileNotFoundException(name);
                        return zip.getInputStream(entry);
                    };
                }
                zip.close();
            } catch (IOException error) { Log.w("ContentUpdates", "Cannot open saved content", error); }
        }
        try { return new BundledContent(packaged); }
        catch (IOException error) {
            Log.e("ContentUpdates", "Cannot open bundled content", error);
            return name -> { throw new IOException(name, error); };
        }
    }

    private static final Pattern DATA = Pattern.compile(
            "[a-zA-Z0-9_-]+\\.tsv|candidate-previews/[0-9]+\\.json|ime-dictionary/[a-z0-9-]+\\.(tsv|json)"
            + "|learning/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\\.json(?:\\.gz)?");
    static boolean allowed(String name) {
        return name.equals("version") || DATA.matcher(name).matches();
    }

    static int version(ZipFile zip) throws IOException {
        ZipEntry entry = zip.getEntry("version");
        if (entry == null || entry.getSize() > 10) throw new IOException("Missing content version");
        try (BufferedReader in = new BufferedReader(new InputStreamReader(zip.getInputStream(entry), StandardCharsets.US_ASCII))) {
            return Integer.parseInt(in.readLine());
        } catch (NumberFormatException invalid) { throw new IOException(invalid); }
    }

    static void accepted(Context ctx) {
        ctx.getSharedPreferences("content-updates", 0).edit().putBoolean("accepted", true).apply();
        start(ctx);
    }

    static void start(Context ctx) {
        if (!ctx.getSharedPreferences("content-updates", 0).getBoolean("accepted", false)) return;
        JobScheduler jobs = ctx.getSystemService(JobScheduler.class);
        ComponentName service = new ComponentName(ctx, ContentUpdateJob.class);
        if (jobs.getPendingJob(701) != null) return;
        jobs.schedule(new JobInfo.Builder(701, service).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setBackoffCriteria(30000L, JobInfo.BACKOFF_POLICY_LINEAR)
                .setPeriodic(24 * 60 * 60 * 1000L).build());
        jobs.schedule(new JobInfo.Builder(702, service).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setBackoffCriteria(30000L, JobInfo.BACKOFF_POLICY_LINEAR).build());
    }
}

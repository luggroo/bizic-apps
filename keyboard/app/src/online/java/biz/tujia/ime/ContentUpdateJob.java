package biz.tujia.ime;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.os.Handler;
import android.os.Looper;
import android.system.Os;
import android.util.Base64;
import android.util.Log;
import org.json.JSONObject;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import static biz.tujia.ime.ContentDownload.GITEE;
import static biz.tujia.ime.ContentDownload.GITHUB;

public final class ContentUpdateJob extends JobService {
    private static final int MAX_DOWNLOAD = 96 * 1024 * 1024;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Map<JobParameters, Future<?>> tasks = new HashMap<>();
    private final Handler main = new Handler(Looper.getMainLooper());

    @Override public boolean onStartJob(JobParameters job) {
        tasks.put(job, worker.submit(() -> {
            boolean reschedule = false;
            if (job.getJobId() == 703) {
                boolean retry = false;
                File saved = ContentChannel.active(this);
                try {
                    if (saved.isFile()) try (ZipFile zip = new ZipFile(saved)) {
                        int revision = ContentChannel.version(zip);
                        if (revision > BuildConfig.CONTENT_REVISION && !IndexInstaller.image(this, revision).isFile()) {
                            IndexInstaller.prepare(this, zip);
                        }
                    }
                } catch (IOException | RuntimeException | LinkageError error) {
                    Log.w("ContentUpdates", "Cannot migrate the saved dictionary yet", error);
                    retry = true;
                }
                boolean again = retry;
                main.post(() -> { if (tasks.remove(job) != null) jobFinished(job, again); });
                return;
            }
            ContentProgress progress = new ContentProgress(getFilesDir());
            try {
                refresh(new ContentDownload(progress));
                progress.clear();
            } catch (ContentDownload.Pause pause) {
                Log.i("ContentUpdates", pause.getMessage());
                reschedule = true;
            } catch (Exception | LinkageError error) {
                Log.w("ContentUpdates", "Content check failed", error);
                reschedule = true;
            }
            if (reschedule) progress.paused();
            boolean retry = reschedule;
            main.post(() -> { if (tasks.remove(job) != null) jobFinished(job, retry); });
        }));
        return true;
    }

    @Override public boolean onStopJob(JobParameters job) {
        Future<?> task = tasks.remove(job);
        if (task != null) task.cancel(true);
        return true;
    }

    @Override public void onDestroy() { worker.shutdownNow(); super.onDestroy(); }

    private void refresh(ContentDownload transfer) throws Exception {
        try {
            refreshFrom(GITEE, transfer);
        } catch (Exception failure) {
            if (failure instanceof ContentDownload.Pause || Thread.currentThread().isInterrupted()) throw failure;
            Log.w("ContentUpdates", "Gitee update unavailable, checking GitHub", failure);
            refreshFrom(GITHUB, transfer);
        }
    }

    // A valid Gitee response, including "up to date", completes the check.
    private void refreshFrom(String base, ContentDownload transfer) throws Exception {
        String channel = "data-v1-" + ContentChannel.EDITION;
        JSONObject manifest = new JSONObject(transfer.manifest(base, channel));
        String record = manifest.getString("record");
        String[] fields = record.split(" ", -1);
        if (fields.length != 4 || !channel.equals(fields[0]) || !fields[3].matches("[a-f0-9]{64}"))
            throw new IOException("Incompatible release manifest");
        int version = Integer.parseInt(fields[1]), size = Integer.parseInt(fields[2]);
        if (size <= 0 || size > MAX_DOWNLOAD) throw new IOException("Invalid release size");
        PublicKey key;
        try (InputStream cert = getResources().openRawResource(R.raw.content_publisher)) {
            key = CertificateFactory.getInstance("X.509").generateCertificate(cert).getPublicKey();
        }
        verify(key, record, manifest.getString("signature"));
        if (version <= BuildConfig.CONTENT_REVISION) return;
        File active = ContentChannel.active(this);
        int installed = BuildConfig.CONTENT_REVISION;
        if (active.exists()) try (ZipFile zip = new ZipFile(active)) {
            installed = Math.max(installed, ContentChannel.version(zip));
        } catch (IOException corrupt) {
            Log.w("ContentUpdates", "Replacing unreadable saved content", corrupt);
        }
        if (version <= installed) {
            // Repair the derived image when upgrading an existing TSV installation.
            if (!IndexInstaller.image(this, installed).isFile()) {
                try (ZipFile zip = new ZipFile(active)) { IndexInstaller.prepare(this, zip); }
            }
            return;
        }
        File temp = downloadRelease(transfer, base, channel, manifest, key, record, active, installed, size, fields[3]);
        try {
            try (ZipFile zip = new ZipFile(temp)) {
                if (ContentChannel.version(zip) != version || zip.getEntry("words.tsv") == null
                        || zip.getEntry("northern-words.tsv") == null
                        || (!BuildConfig.KEYBOARD_ONLY && zip.getEntry("learning/prepared/home.json.gz") == null))
                    throw new IOException("Incomplete content archive");
                long expanded = 0;
                Enumeration<? extends ZipEntry> entries = zip.entries();
                while (entries.hasMoreElements()) {
                    ZipEntry entry = entries.nextElement();
                    if (!ContentChannel.allowed(entry.getName()) || entry.getSize() < 0 ||
                            (expanded += entry.getSize()) > 160L * 1024 * 1024)
                        throw new IOException("Invalid content entry");
                }
                IndexInstaller.prepare(this, zip);
            }
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            Os.rename(temp.getPath(), active.getPath());
            IndexInstaller.prune(this, version);
        } finally {
            if (!Thread.currentThread().isInterrupted()) temp.delete();
        }
    }

    private File downloadRelease(ContentDownload transfer, String base, String channel, JSONObject manifest, PublicKey key,
                                 String record, File active, int installed, int size, String digest) throws Exception {
        PublicKey segmentKey = manifest.has("segments") && "1".equals(manifest.getString("segments")) ? key : null;
        File dir = getFilesDir();
        File full = ContentDownload.partial(dir, digest);
        String patchHash = null;
        int patchSize = 0;
        // An APK with only the mapped index cannot reconstruct compressed TSV
        // bytes for member-offset patches. Use a full signed ZIP exactly once.
        if (installed > BuildConfig.CONTENT_REVISION && !full.exists() && manifest.has("delta")) {
            try {
                String delta = manifest.getString("delta");
                String[] info = delta.split(" ", -1);
                if (info.length == 3 && Integer.toString(installed).equals(info[0])
                        && info[2].matches("[a-f0-9]{64}")) {
                    verify(key, record + " " + delta, manifest.getString("deltaSignature"));
                    patchSize = Integer.parseInt(info[1]);
                    if (patchSize > 0 && patchSize <= MAX_DOWNLOAD) patchHash = info[2];
                }
            } catch (Exception invalid) {
                Log.w("ContentUpdates", "Ignoring invalid delta metadata", invalid);
            }
        }
        File patch = patchHash == null ? null : ContentDownload.partial(dir, patchHash);
        File[] stale = dir.listFiles((folder, name) -> name.matches("content-[a-f0-9]{64}\\.part"));
        if (stale != null) {
            for (File f : stale) if (!f.equals(full) && !f.equals(patch)) f.delete();
        }
        if (patch != null) {
            try {
                transfer.fetch(base, channel + ".delta", dir, patchSize, patchHash, segmentKey);
                rebuild(active, patch, installed, full, size, digest);
                Log.i("ContentUpdates", channel + " rebuilt from " + installed + ", delta bytes=" + patchSize);
                return full;
            } catch (IOException error) {
                if (error instanceof ContentDownload.Pause || Thread.currentThread().isInterrupted()) throw error;
                // Keep useful partial transfers across hosts and scheduler retries.
                if (patch.length() > 0 && patch.length() < patchSize && !(error instanceof FileNotFoundException))
                    throw error;
                Log.w("ContentUpdates", "Cannot apply delta from " + installed + ", using ZIP", error);
                patch.delete();
            }
        }
        Log.i("ContentUpdates", channel + " using full ZIP, bytes=" + size);
        return transfer.fetch(base, channel + ".zip", dir, size, digest, segmentKey);
    }

    private static void verify(PublicKey key, String record, String signature) throws Exception {
        Signature verify = Signature.getInstance(key.getAlgorithm().equals("EC") ? "SHA256withECDSA" : "SHA256withRSA");
        verify.initVerify(key);
        verify.update(record.getBytes(StandardCharsets.US_ASCII));
        if (!verify.verify(Base64.decode(signature, Base64.DEFAULT)))
            throw new IOException("Invalid publisher signature");
    }

    private void rebuild(File active, File patch, int installed, File full, int size, String digest) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try {
            try (FileOutputStream file = new FileOutputStream(full)) {
                ContentDelta.Source source = ContentDelta.source(installed, BuildConfig.CONTENT_REVISION,
                        getAssets()::open, active);
                ContentDelta.apply(source, patch, installed, size, new DigestOutputStream(file, hash));
                file.getFD().sync();
            }
            if (!ContentDownload.matches(hash, digest)) throw new IOException("Delta output SHA-256 mismatch");
            patch.delete();
        } catch (Exception error) {
            full.delete();
            throw error;
        }
    }
}

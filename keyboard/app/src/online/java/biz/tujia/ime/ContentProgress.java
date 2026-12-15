package biz.tujia.ime;

import java.io.*;

/** The reader runs in a separate process. Publish only a phase and a percentage,
 * never user data or a path. A display failure must not block an update. */
final class ContentProgress {
    static final String NAME = "content-progress";
    static final int DOWNLOADING = 1, VERIFYING = 2, PAUSED = 3;
    private final File status;
    private File part;
    private int total, last = -1;
    private long lastWrite;

    ContentProgress(File dir) { status = new File(dir, NAME); }

    void start(File part, int total) {
        this.part = part;
        this.total = total;
        last = -1;
        downloaded(part.length());
    }

    void downloaded(long bytes) {
        int percent = Math.min(99, (int) (bytes * 100 / total));
        long now = System.nanoTime();
        // A resumed block can overlap the previous partial tail.
        if (last >= 0 && (percent <= last || now - lastWrite < 250_000_000L)) return;
        lastWrite = now;
        last = percent;
        publish(DOWNLOADING, percent);
    }

    void verifying() { publish(VERIFYING, 100); }

    void paused() {
        if (part == null) return;
        if (part.length() == 0) clear();
        else publish(PAUSED, (int) (part.length() * 100 / total));
    }

    void clear() { status.delete(); }

    private void publish(int phase, int percent) {
        File next = new File(status.getParentFile(), NAME + ".tmp");
        try (FileOutputStream out = new FileOutputStream(next)) {
            out.write(phase);
            out.write(percent);
        } catch (IOException ignored) { return; }
        if (!next.renameTo(status)) next.delete();
    }

    static int[] read(File dir) {
        File file = new File(dir, NAME);
        try (FileInputStream in = new FileInputStream(file)) {
            int phase = in.read(), percent = in.read();
            if (phase < DOWNLOADING || phase > PAUSED || percent < 0 || percent > 100) return null;
            // A killed worker cannot send its stop event.
            if (System.currentTimeMillis() - file.lastModified() > 120_000) phase = PAUSED;
            return new int[]{phase, percent};
        } catch (IOException absent) { return null; }
    }
}

package biz.tujia.ime;

import java.util.ArrayDeque;
import java.util.function.LongSupplier;

/** Main thread only. Keep a whole gesture together even when the buffer wraps.
 * No editor identity, coordinates, key contents, or absolute timestamps. */
final class BackspaceTrace {
    static final int LIMIT = 64, MINUTES = 10;
    enum Source { TOUCH, CLICK, KEY }
    enum Mode { IPA, HAND, SPELL, HAN }
    enum Request { DELETE, SELECTION, DRAFT, KEY_PAIR }

    private final LongSupplier clock;
    private final ArrayDeque<Entry> recent = new ArrayDeque<>();
    private long started, until;
    private int sequence;

    BackspaceTrace(LongSupplier clock) { this.clock = clock; }

    void start() { start(false); }

    void start(boolean continuous) {
        clear();
        started = clock.getAsLong();
        until = continuous ? Long.MAX_VALUE : started + MINUTES * 60_000L;
    }

    void stop() { until = 0; }

    void clear() {
        stop();
        recent.clear();
        sequence = 0;
    }

    boolean enabled() { return clock.getAsLong() < until; }

    Entry begin(Source source, Mode mode, long delay, int repeat) {
        if (!enabled()) return null;
        if (recent.size() == LIMIT) recent.removeFirst();
        Entry entry = new Entry(++sequence, source, mode, delay, repeat);
        recent.addLast(entry);
        return entry;
    }

    final class Entry {
        private final StringBuilder line = new StringBuilder();
        private final Source source;
        private int callbacks, requests;

        Entry(int id, Source source, Mode mode, long delay, int repeat) {
            this.source = source;
            line.append('#').append(id).append(' ').append(mode).append(' ').append(source);
            if (source == Source.KEY) line.append(" repeat=").append(repeat);
            mark(source == Source.CLICK ? "click" : "down");
            if (source != Source.CLICK) line.append(" lag=").append(delay);
        }

        private void mark(String event) {
            line.append(" +").append(clock.getAsLong() - started).append(' ').append(event);
        }

        void release(long delay) { mark("up"); line.append(" lag=").append(delay); }
        void cancel() { mark("cancel"); }

        void callback(int selection, boolean slow) {
            callbacks++;
            mark("callback");
            line.append(" selection=").append(selection);
            if (slow) line.append(" slow");
        }

        void recentKey() { line.append(" recentKey"); }
        void read(long millis) { line.append(" read=").append(millis); }

        void request(Request kind, int units) {
            requests++;
            mark("request");
            line.append('=').append(kind);
            if (kind != Request.KEY_PAIR) line.append('(').append(units).append(')');
        }

        void result(boolean accepted) { mark(accepted ? "accepted" : "rejected"); }
        void finish() { mark("end"); }
    }

    int touches() {
        int count = 0;
        for (Entry entry : recent) if (entry.source == Source.TOUCH) count++;
        return count;
    }

    int callbacks() {
        int count = 0;
        for (Entry entry : recent) count += entry.callbacks;
        return count;
    }

    int requests() {
        int count = 0;
        for (Entry entry : recent) count += entry.requests;
        return count;
    }

    String report() {
        StringBuilder text = new StringBuilder();
        for (Entry entry : recent) text.append(entry.line).append('\n');
        return text.toString();
    }
}

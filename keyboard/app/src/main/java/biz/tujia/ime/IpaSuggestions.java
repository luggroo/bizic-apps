package biz.tujia.ime;

import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.view.inputmethod.InputConnection;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** One pending refresh, one worker. The worker only reads the editor and matches words.
 * View state, selection, cache updates and every editor mutation stay on the main thread. */
final class IpaSuggestions {
    interface Listener {
        boolean current(InputConnection editor, int cursor, int dialects);
        void display(String prefix, int dialects, List<IpaKeyboard.Entry> matches);
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ScheduledThreadPoolExecutor worker = new ScheduledThreadPoolExecutor(1,
            task -> new Thread(() -> {
                Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND);
                task.run();
            }, "Tujia-IPA-suggestions"));
    private Future<?> pending;
    private volatile int revision;
    private IpaContext.Speed speed = new IpaContext.Speed();
    private IpaContext context;
    private InputConnection owner;
    private final IpaContext.Recent recent = new IpaContext.Recent();

    IpaSuggestions() { worker.setRemoveOnCancelPolicy(true); }

    void cancel() {
        revision++;
        if (pending != null) pending.cancel(false);
        pending = null;
    }

    void invalidate() {
        cancel();
        context = null;
        owner = null;
        recent.clear();
    }

    void reset() {
        invalidate();
        speed = new IpaContext.Speed();
    }

    void close() {
        reset();
        worker.shutdownNow();
    }

    boolean slow() { return speed.slow(SystemClock.uptimeMillis()); }

    void observe(long millis) { speed.observe(SystemClock.uptimeMillis(), millis); }

    IpaContext cached(InputConnection editor, int cursor) {
        return owner == editor && context != null && context.at(cursor) ? context : null;
    }

    void append(InputConnection editor, int position, CharSequence text) {
        cancel();
        context = context != null && editor == owner ? context.append(position, text) : null;
        if (owner != editor) recent.clear();
        owner = editor;
        recent.typed(position, text, context, SystemClock.uptimeMillis());
    }

    String takeRecentKey(InputConnection editor, int position) {
        if (owner != editor) recent.clear();
        return recent.take(position, SystemClock.uptimeMillis());
    }

    void remove(InputConnection editor, int position, CharSequence observed, int count) {
        cancel();
        context = context != null && editor == owner ? context.remove(position, observed, count) : null;
    }

    void refresh(InputConnection editor, int cursor, int dialects, IpaKeyboard lexicon,
                 CandidateEngine engine, UserDictionary personal, Listener listener) {
        cancel();
        int request = revision;
        IpaContext cached = cached(editor, cursor);
        IpaContext.Speed session = speed;
        pending = worker.schedule(() -> {
            if (revision != request) return;
            IpaContext snapshot = cached;
            if (snapshot == null) {
                long start = SystemClock.uptimeMillis();
                CharSequence left = editor.getTextBeforeCursor(IpaContext.WINDOW, 0);
                long middle = SystemClock.uptimeMillis();
                CharSequence right = left == null || revision != request ? null : editor.getTextAfterCursor(1, 0);
                long elapsed = Math.max(middle - start, SystemClock.uptimeMillis() - middle);
                IpaContext read = IpaContext.from(cursor, left, right);
                main.post(() -> {
                    // Even if typing overtook this read, remember the delay for this editor.
                    if (speed == session) observe(elapsed);
                    if (revision != request || !listener.current(editor, cursor, dialects)) return;
                    context = read;
                    owner = editor;
                });
                snapshot = read;
            }
            if (revision != request) return;
            String prefix = snapshot == null ? null : snapshot.prefix();
            List<IpaKeyboard.Entry> matches = match(prefix, dialects, lexicon, engine, personal);
            if (revision != request) return;
            main.post(() -> {
                if (revision == request && listener.current(editor, cursor, dialects))
                    listener.display(prefix, dialects, matches);
            });
        }, slow() ? 350 : 65, TimeUnit.MILLISECONDS);
    }

    private static List<IpaKeyboard.Entry> match(String prefix, int dialects, IpaKeyboard lexicon,
                                                 CandidateEngine engine, UserDictionary personal) {
        if (prefix == null) return Collections.emptyList();
        if (prefix.isEmpty()) {
            if (dialects == 0 || lexicon == null || engine == null) return Collections.emptyList();
            return lexicon.starters(engine.ipaOpenings(), dialects);
        }
        List<String> learned = personal == null || dialects == 0 ? Collections.emptyList()
                : personal.completions(UserDictionary.Form.IPA, prefix);
        return IpaKeyboard.withVerbatim(prefix, lexicon, dialects, learned);
    }
}

package biz.tujia.ime;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.util.Log;

import java.io.IOException;
import java.io.InputStream;

/** A process owns one immutable native dictionary; a service only observes its availability. */
final class LexiconStore {
    interface Listener {
        void onLexiconLoaded(CandidateEngine engine);
    }

    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    // Only the main looper reads and writes these fields.
    private static CandidateEngine cached;
    private static boolean loading;
    private static Listener observer;

    static void load(Context context, Listener listener) {
        observer = listener;
        if (cached != null) {
            listener.onLexiconLoaded(cached);
            return;
        }
        if (loading) return;
        loading = true;
        Context app = context.getApplicationContext();
        new Thread(() -> {
            Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND);
            ContentAssets assets = ContentChannel.assets(app);
            CandidateEngine result;
            long begin = android.os.SystemClock.elapsedRealtimeNanos();
            try (android.content.res.AssetFileDescriptor image = ContentChannel.lexicon(app);
                 InputStream ipa = assets.open("handwriting-ipa.tsv");
                 InputStream tones = Handwriting.ENABLED ? assets.open("handwriting-tones.tsv") : null) {
                result = new CandidateEngine(image, ipa, tones);
                Log.i("BizicIndex", "mapped ns=" + (android.os.SystemClock.elapsedRealtimeNanos() - begin));
            } catch (IOException | RuntimeException | LinkageError failure) {
                Log.e("TujiaIME", "Could not load bundled dictionary", failure);
                result = null;
            }
            CandidateEngine completed = result;
            MAIN.post(() -> {
                cached = completed;
                loading = false;
                if (observer != null) observer.onLexiconLoaded(cached);
            });
        }, "Tujia-lexicon").start();
    }

    static void detach(Listener listener) {
        if (observer == listener) observer = null;
    }

    private LexiconStore() { }
}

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
            try (InputStream words = assets.open("words.tsv");
                 InputStream northern = assets.open("northern-words.tsv");
                 InputStream ngrams = assets.open("ngrams.tsv");
                 InputStream syllables = assets.open("syllable_bigrams.tsv");
                 InputStream senses = assets.open("syllable_senses.tsv");
                 InputStream readings = Handwriting.ENABLED ? assets.open("handwriting-readings.tsv") : null;
                 InputStream ipa = assets.open("handwriting-ipa.tsv");
                 InputStream tones = Handwriting.ENABLED ? assets.open("handwriting-tones.tsv") : null;
                 InputStream glossPinyin = assets.open("gloss-pinyin.tsv")) {
                // The combined lexicon is the largest input. Use both local
                // lengths, not SequenceInputStream.available() alone.
                InputStream combined = NativeCore.withLengthHint(
                        new java.io.SequenceInputStream(words, northern), words, northern);
                result = new CandidateEngine(combined, NativeCore.withLengthHint(ngrams),
                        NativeCore.withLengthHint(syllables), NativeCore.withLengthHint(senses),
                        NativeCore.withLengthHint(readings), ipa, tones, NativeCore.withLengthHint(glossPinyin));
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

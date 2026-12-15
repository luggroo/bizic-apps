package biz.tujia.ime;

import android.content.Context;
import android.os.FileObserver;
import android.view.View;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;
import java.io.File;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/** Observe the job's private status file across the reader and keyboard processes. */
final class UpdateUi {
    private static final Executor reads = Executors.newSingleThreadExecutor();

    static void addTo(LinearLayout body, Context strings, boolean dark) {
        TextView line = new TextView(body.getContext());
        SettingsText.NOTE.apply(line);
        line.setTextColor(dark ? 0xffbfbfbf : 0xff696969);
        line.setVisibility(View.GONE);
        body.addView(line);
        observe(line, state -> {
            line.setText(label(strings, state));
            line.setVisibility(state == null ? View.GONE : View.VISIBLE);
        });
    }

    static void watch(WebView browser) {
        observe(browser, state -> render(browser, state));
    }

    static void ready(WebView browser) {
        read(browser, state -> render(browser, state));
    }

    private static String label(Context strings, int[] state) {
        if (state == null) return "";
        if (state[0] == ContentProgress.VERIFYING) return strings.getString(R.string.update_verify);
        int format = state[0] == ContentProgress.PAUSED ? R.string.update_paused : R.string.update_download;
        return strings.getString(format, state[1]);
    }

    private static void render(WebView browser, int[] state) {
        Context context = browser.getContext();
        String zh = label(ReaderLanguage.localized(context, false), state);
        String en = label(ReaderLanguage.localized(context, true), state);
        browser.evaluateJavascript("window.bizicUpdateProgress && window.bizicUpdateProgress("
                + JSONObject.quote(zh) + "," + JSONObject.quote(en) + ")", null);
    }

    private static void read(View view, Consumer<int[]> show) {
        reads.execute(() -> {
            int[] state = ContentProgress.read(view.getContext().getFilesDir());
            view.post(() -> { if (view.isAttachedToWindow()) show.accept(state); });
        });
    }

    @SuppressWarnings("deprecation") // File-based constructor requires API 29.
    private static void observe(View view, Consumer<int[]> show) {
        File dir = view.getContext().getFilesDir();
        FileObserver observer = new FileObserver(dir.getPath(), FileObserver.MOVED_TO | FileObserver.DELETE) {
            @Override public void onEvent(int event, String path) {
                if (ContentProgress.NAME.equals(path)) read(view, show);
            }
        };
        view.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            @Override public void onViewAttachedToWindow(View attached) {
                observer.startWatching();
                read(view, show);
            }
            @Override public void onViewDetachedFromWindow(View detached) { observer.stopWatching(); }
        });
    }
}

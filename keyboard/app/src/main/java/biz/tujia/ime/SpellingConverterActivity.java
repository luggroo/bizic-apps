package biz.tujia.ime;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class SpellingConverterActivity extends Activity {
    static final String EXTRA_SOURCE = "biz.tujia.ime.CONVERTER_SOURCE";
    // Match the source field limit in spelling-converter/ui.js before crossing the Activity boundary.
    static String sourceText(CharSequence source) {
        int end = Math.min(source.length(), 6000);
        if (end < source.length() && end > 0 && Character.isHighSurrogate(source.charAt(end - 1))) end--;
        return source.subSequence(0, end).toString();
    }

    private static final String ROOT = "/spelling-converter/";
    private static final String PAGE = "https://" + LearningOrigin.HOST + ROOT + "index.html";
    private static final String ASSETS = "index.html|ui.css|rules.js|engine.js|ui.js|android.js";
    private WebView browser;
    private LinearLayout layout;
    private Context strings;
    private boolean dark, english;

    @Override protected void onCreate(Bundle state) {
        dark = getIntent().getBooleanExtra(LearningActivity.EXTRA_READER_DARK, false);
        english = getIntent().getBooleanExtra(LearningActivity.EXTRA_READER_EN, false);
        if (dark) setTheme(R.style.DarkSetupTheme);
        super.onCreate(state);
        strings = ReaderLanguage.localized(this, english);
        setTitle(strings.getText(R.string.setup_spelling_converter));

        int canvas = dark ? 0xff182521 : 0xfff6f7f2;
        layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(canvas);
        setContentView(layout);
        getWindow().setStatusBarColor(canvas);
        getWindow().setNavigationBarColor(canvas);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
        if (Build.VERSION.SDK_INT >= 35) {
            getWindow().setDecorFitsSystemWindows(false);
            layout.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets sides = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                view.setPadding(sides.left, sides.top, sides.right, sides.bottom);
                return WindowInsets.CONSUMED;
            });
            layout.requestApplyInsets();
        }

        Button back = new Button(this, null, android.R.attr.borderlessButtonStyle);
        SettingsText.ACTION.apply(back);
        back.setText(strings.getText(R.string.setup_back_button));
        back.setContentDescription(strings.getText(R.string.setup_back));
        back.setTextColor(dark ? 0xffa9e5d0 : 0xff145449);
        back.setAllCaps(false);
        back.setOnClickListener(view -> finish());
        layout.addView(back, new LinearLayout.LayoutParams(-2, -2));

        openConverter();
    }

    private void openConverter() {
        clearContent();
        try {
            browser = new WebView(this);
            configureWebView();
            browser.setBackgroundColor(Color.TRANSPARENT);
            layout.addView(browser, new LinearLayout.LayoutParams(-1, 0, 1));
            browser.loadUrl(PAGE + "?lang=" + (english ? "en" : "zh") + "&theme=" + (dark ? "dark" : "light"));
        } catch (RuntimeException | LinkageError failure) {
            android.util.Log.w("TujiaConverter", "WebView initialization: " + failure.getClass().getSimpleName());
            showUnavailable();
        }
    }

    private void clearContent() {
        while (layout.getChildCount() > 1) layout.removeViewAt(1);
        if (browser != null) { browser.destroy(); browser = null; }
    }

    private void showUnavailable() {
        clearContent();
        TextView error = new TextView(this);
        SettingsText.OPTION.apply(error);
        error.setText(strings.getText(R.string.setup_converter_unavailable));
        layout.addView(error);
        Button retry = new Button(this);
        SettingsText.ACTION.apply(retry);
        retry.setText(strings.getText(R.string.converter_retry));
        retry.setOnClickListener(view -> openConverter());
        layout.addView(retry);
    }

    @SuppressWarnings("deprecation")
    private void configureWebView() {
        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setTextZoom(Math.round(100 * getResources().getConfiguration().fontScale));
        browser.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                String source = getIntent().getStringExtra(EXTRA_SOURCE);
                if (view == browser && url.startsWith(PAGE + "?") && source != null && !source.isEmpty()) {
                    view.evaluateJavascript("setTrialSource(" + org.json.JSONObject.quote(source) + ")", null);
                }
            }

            @Override public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                if (view == browser) showUnavailable();
                return true;
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (response.getStatusCode() >= 400 && request.getUrl().getPath() != null
                        && request.getUrl().getPath().startsWith(ROOT))
                    view.post(() -> { if (view == browser && !isFinishing()) showUnavailable(); });
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String name = LearningOrigin.assetName(uri.getEncodedPath());
                if ("GET".equals(request.getMethod())
                        && LearningOrigin.isLocal(uri.getScheme(), uri.getEncodedAuthority())
                        && name != null && name.startsWith(ROOT.substring(1))
                        && name.substring(ROOT.length() - 1).matches(ASSETS)) {
                    try {
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; "
                                + "style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'");
                        headers.put("X-Content-Type-Options", "nosniff");
                        return new WebResourceResponse(LearningOrigin.mime(name), "UTF-8", 200, "OK", headers,
                                getAssets().open(name));
                    } catch (IOException missing) {
                        // Missing bundled assets take the same local error path.
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
    }

    @Override protected void onDestroy() {
        clearContent();
        super.onDestroy();
    }
}

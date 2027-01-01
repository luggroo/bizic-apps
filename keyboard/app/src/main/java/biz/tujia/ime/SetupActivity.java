package biz.tujia.ime;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.database.ContentObserver;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PersistableBundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.JsonReader;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class SetupActivity extends Activity {
    static final String FROM_ACADEMY_INTRO = "biz.tujia.ime.ACADEMY_KEYBOARD_INTRO";
    private static final String GUIDE_SEEN = "keyboard_guide_seen";
    private int INK;
    private int MUTED;
    private int RED;
    private int surface;
    private int cardSurface;
    private int fieldSurface;
    private int fieldBorder;
    private boolean dark;
    private static final String BUG_EMAIL = "yulouzhou+bizic@qq.com";
    private InputMethodManager keyboard;
    private Context strings;
    private TextView status;
    private LinearLayout imeCard, settingsContent;
    private Button enable;
    private Button select;
    private TextView spelling, handwriting;
    private TextView spellingExample, handExample;
    private ScrollView scroll;
    private boolean pinImeNotice;
    private LinearLayout lookup;
    private EditText trial;
    private KeyboardGuide guide;
    private final ContentObserver imeStateObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
        @Override public void onChange(boolean selfChange) { refresh(); }
    };
    private final android.content.SharedPreferences.OnSharedPreferenceChangeListener settingsListener = (prefs, key) -> {
        if (lookup == null) return;
        refresh();
        if (key == null || key.startsWith("chinese_")) lookup.post(this::refreshLookup);
    };

    private android.widget.Switch ipaNorth, ipaSouth;
    private boolean refreshingIpa;
    private static final int FIRST_DISCLOSURE = 1;
    private boolean waitingForDisclosure;
    private boolean academyGuidePending;
    private boolean lexiconReady, lexiconPreparing;

    @Override public void onCreate(Bundle state) {
        boolean systemDark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        dark = getIntent().getBooleanExtra("biz.tujia.ime.READER_DARK", systemDark);
        if (dark) setTheme(R.style.DarkSetupTheme);
        super.onCreate(state);
        prepareLexicon();
        if (BuildConfig.KEYBOARD_ONLY && !getSharedPreferences("reader_disclosure", MODE_PRIVATE)
                .getBoolean("acknowledged_diagnostics_opt_in", false)) {
            waitingForDisclosure = true;
            if (state == null) startActivityForResult(new Intent(this, PrivacyActivity.class)
                    .putExtra(PrivacyActivity.FIRST_LAUNCH, true), FIRST_DISCLOSURE);
            return;
        }
        academyGuidePending = state == null ? getIntent().getBooleanExtra(FROM_ACADEMY_INTRO, false)
                : state.getBoolean("academy_guide_pending");
        strings = this;
        if (getIntent().hasExtra("biz.tujia.ime.READER_EN")) {
            Configuration language = new Configuration(getResources().getConfiguration());
            language.setLocale(getIntent().getBooleanExtra("biz.tujia.ime.READER_EN", false)
                    ? Locale.ENGLISH : Locale.SIMPLIFIED_CHINESE);
            strings = createConfigurationContext(language);
        }
        keyboard = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        INK = dark ? 0xfff8eeeb : 0xff392b27;
        MUTED = dark ? 0xffd8c3bf : 0xff745950;
        RED = dark ? 0xffffafa0 : 0xffab3929;
        surface = dark ? 0xff211d1d : 0xfffffaf5;
        cardSurface = dark ? 0xff3b2725 : 0xfffae9df;
        fieldSurface = dark ? 0xff302a29 : 0xfffff1e8;
        fieldBorder = dark ? 0xff806661 : 0xffddc5b7;
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.setBackgroundColor(surface);
        scroll = new ScrollView(this);
        scroll.setBackgroundColor(surface);
        getWindow().setStatusBarColor(surface);
        int systemBars = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            getWindow().setNavigationBarColor(surface);
            if (!dark) systemBars |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        getWindow().getDecorView().setSystemUiVisibility(systemBars);
        scroll.setFillViewport(true);
        if (Build.VERSION.SDK_INT >= 35) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets sides = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                // Resize the viewport so ScrollView keeps the focused editor above the IME.
                ViewGroup.MarginLayoutParams layout = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
                if (layout.leftMargin != sides.left || layout.topMargin != sides.top
                        || layout.rightMargin != sides.right || layout.bottomMargin != sides.bottom) {
                    layout.setMargins(sides.left, sides.top, sides.right, sides.bottom);
                    v.setLayoutParams(layout);
                }
                return insets;
            });
        }
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(24), dp(27), dp(24), dp(24));
        // The system keyboard opens when the reader explicitly taps the trial editor.
        body.setFocusableInTouchMode(true);
        scroll.addView(body);
        root.addView(scroll, new android.widget.FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        Button back = action(strings.getString(R.string.setup_back_button), false, v -> finish());
        back.setContentDescription(strings.getString(R.string.setup_back));
        body.addView(back);
        TextView title = label(strings.getString(R.string.setup_keyboard_title), SettingsText.TITLE, INK);
        body.addView(title);
        addSpaced(body, label(strings.getString(R.string.setup_keyboard_subtitle), SettingsText.NOTE, MUTED), 5);
        if (BuildConfig.KEYBOARD_ONLY) UpdateUi.addTo(body, strings, dark);
        imeCard = new LinearLayout(this);
        imeCard.setGravity(Gravity.CENTER_VERTICAL);
        imeCard.setPadding(dp(12), 0, dp(4), 0);
        addSpaced(body, imeCard, 12);
        scroll.setOnScrollChangeListener((v, x, y, oldX, oldY) -> updateNoticePosition());
        imeCard.addOnLayoutChangeListener((v, l, t, r, b, oldL, oldT, oldR, oldB) -> updateNoticePosition());
        status = label("", SettingsText.OPTION, INK);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        imeCard.addView(status, new LinearLayout.LayoutParams(0, -2, 1));
        enable = action(strings.getString(R.string.setup_enable_system), false, v -> {
            if (!lexiconReady) { prepareLexicon(); return; }
            try {
                startActivity(new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS));
            } catch (ActivityNotFoundException e) {
                status.setText(strings.getString(R.string.setup_enable_hint));
            }
        });
        imeCard.addView(enable, new LinearLayout.LayoutParams(-2, -2));
        select = action(strings.getString(R.string.setup_select_keyboard), false, v -> {
            if (!lexiconReady) { prepareLexicon(); return; }
            keyboard.showInputMethodPicker();
        });
        imeCard.addView(select, new LinearLayout.LayoutParams(-2, -2));

        settingsContent = section(body, 0);
        settingsContent.setVisibility(View.GONE);
        settingsContent.addView(action(strings.getString(R.string.guide_start), false, v -> guide.start()));
        LinearLayout traceActions = new LinearLayout(this);
        traceActions.setGravity(Gravity.CENTER_VERTICAL);
        traceActions.addView(action(strings.getString(R.string.setup_backspace), false, v -> showBackspaces()),
                new LinearLayout.LayoutParams(0, -2, 1));
        Button copyTrace = action(strings.getString(R.string.setup_trace_copy), false, v -> copyBackspaces());
        copyTrace.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        copyTrace.setPadding(dp(8), dp(4), 0, dp(4));
        traceActions.addView(copyTrace, new LinearLayout.LayoutParams(0, -2, 1));
        addSpaced(settingsContent, traceActions, 4);
        LinearLayout editor = section(settingsContent, 8);
        trial = new EditText(this) {
            @Override public boolean onPrivateIMECommand(String action, Bundle data) {
                if (KeyboardGuide.COMMAND.equals(action) && guide != null && data != null) {
                    guide.keyboardTarget(data.getString("step"), data.getParcelable("target"));
                    return true;
                }
                return super.onPrivateIMECommand(action, data);
            }
        };
        trial.setId(R.id.trial_editor);
        SettingsText.OPTION.apply(trial);
        trial.setTextColor(INK);
        trial.setHintTextColor(MUTED);
        trial.setHint(strings.getString(R.string.setup_trial_hint));
        trial.setMinLines(2);
        trial.setMaxLines(5);
        trial.setGravity(Gravity.TOP | Gravity.START);
        trial.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        trial.setImeOptions(EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        trial.setBackground(shape(fieldSurface, fieldBorder, 10));
        trial.setPadding(dp(12), dp(10), dp(12), dp(10));
        editor.addView(trialHeader(trial));
        TextView trialHint = label(strings.getString(R.string.setup_trial_instructions), SettingsText.NOTE, MUTED);
        addSpaced(editor, trialHint, 6);
        addSpaced(editor, trial, 12);
        Button converter = action(strings.getString(R.string.setup_spelling_converter), false,
                v -> startActivity(new Intent(this, SpellingConverterActivity.class)
                        .putExtra(LearningActivity.EXTRA_READER_DARK, dark)
                        .putExtra(LearningActivity.EXTRA_READER_EN, ReaderLanguage.english(strings))
                        .putExtra(SpellingConverterActivity.EXTRA_SOURCE, SpellingConverterActivity.sourceText(trial.getText()))));
        editor.addView(converter, new LinearLayout.LayoutParams(-2, -2));
        addSpaced(settingsContent, label(strings.getString(Handwriting.ENABLED ? R.string.output_hint : R.string.output_hint_typing), SettingsText.NOTE, MUTED), 18);
        addOutputRow(settingsContent, false);
        if (Handwriting.ENABLED) addOutputRow(settingsContent, true);
        lookup = section(settingsContent, 12);
        refreshLookup();
        LinearLayout personal = section(settingsContent, 24);
        personal.addView(label(strings.getString(R.string.setup_personal_title), SettingsText.SECTION, INK));
        CheckBox learn = new CheckBox(this);
        SettingsText.OPTION.apply(learn);
        learn.setText(strings.getString(R.string.setup_personal_switch));
        learn.setTextColor(INK);
        learn.setMinHeight(dp(48));
        learn.setChecked(KeyboardSettings.personalLearning(this));
        learn.setOnCheckedChangeListener((button, checked) ->
                KeyboardSettings.setPersonalLearning(this, checked));
        addSpaced(personal, learn, 8);
        addSpaced(personal, label(strings.getString(R.string.setup_personal_hint), SettingsText.NOTE, MUTED), 4);
        addSpaced(personal, action(strings.getString(R.string.personal_view), false, v -> showPersonal()), 4);

        LinearLayout diagnostics = section(settingsContent, 24);
        diagnostics.addView(label(strings.getString(R.string.setup_diagnostics_title), SettingsText.SECTION, INK));
        addSpaced(diagnostics, label(strings.getString(R.string.reader_privacy), SettingsText.NOTE, MUTED), 6);
        CheckBox record = new CheckBox(this);
        SettingsText.OPTION.apply(record);
        record.setText(strings.getString(R.string.setup_record_actions));
        record.setTextColor(INK);
        record.setMinHeight(dp(48));
        record.setSaveEnabled(false);
        record.setChecked(KeyboardSettings.crashRecording(this));
        record.setOnCheckedChangeListener((button, checked) -> {
            KeyboardSettings.setCrashRecording(this, checked);
            CrashReports.setRecording(checked);
        });
        addSpaced(diagnostics, record, 8);
        addSpaced(diagnostics, label(strings.getString(R.string.setup_sensitive_fields),
                SettingsText.OPTION, INK), 4);
        addSpaced(diagnostics, label(strings.getString(R.string.setup_diagnostics_detail, CrashReports.EVENT_LIMIT), SettingsText.NOTE, MUTED), 6);
        addSpaced(diagnostics, action(strings.getString(R.string.setup_view_crash), false, v -> showCrash()), 8);
        if (BuildConfig.IPA_DIAGNOSTICS) {
            addSpaced(diagnostics, label(strings.getString(R.string.setup_backspace_continuous,
                    BackspaceTrace.LIMIT), SettingsText.NOTE, MUTED), 8);
        }
        if (BuildConfig.KEYBOARD_ONLY) addSpaced(diagnostics,
                action(strings.getString(R.string.privacy_title), false,
                        v -> startActivity(new Intent(this, PrivacyActivity.class))), 8);
        TextView contact = label(BUG_EMAIL, SettingsText.NOTE, MUTED);
        contact.setTextIsSelectable(true);
        addSpaced(diagnostics, contact, 4);
        Button info = action(Handwriting.ENABLED ? strings.getString(R.string.setup_version_sources_hand) : strings.getString(R.string.setup_version_sources), false, v -> showSources());
        addSpaced(settingsContent, info, 20);
        LinearLayout ipaSection = section(settingsContent, 18);
        ipaSection.setPadding(dp(16), dp(12), dp(16), dp(8));
        ipaSection.setBackground(shape(cardSurface, Color.TRANSPARENT, 12));
        ipaSection.addView(label(strings.getString(R.string.setup_ipa_dictionary), SettingsText.SECTION, INK));
        addSpaced(ipaSection, label(strings.getString(R.string.setup_ipa_scope), SettingsText.NOTE, MUTED), 4);
        LinearLayout ipaOptions = section(ipaSection, 4);
        ipaOptions.setPaddingRelative(dp(16), 0, 0, 0);
        ipaNorth = ipaDialectOption(ipaOptions, strings.getString(R.string.setup_north), IpaKeyboard.NORTH);
        ipaSouth = ipaDialectOption(ipaOptions, strings.getString(R.string.setup_south), IpaKeyboard.SOUTH);

        guide = new KeyboardGuide(root, scroll, strings, trial, enable, select, keyboard, dark, lookup, () -> {
            if (getIntent().getBooleanExtra(FROM_ACADEMY_INTRO, false)) finish();
        });
        scroll.addOnLayoutChangeListener((view, l, t, r, b, oldL, oldT, oldR, oldB) -> {
            if (b - t != oldB - oldT) scroll.post(guide::revealTarget);
        });
        if (state == null) body.requestFocus();
        else guide.resume(state);
        getSharedPreferences("keyboard", MODE_PRIVATE).registerOnSharedPreferenceChangeListener(settingsListener);
        getContentResolver().registerContentObserver(Settings.Secure.getUriFor(Settings.Secure.ENABLED_INPUT_METHODS),
                false, imeStateObserver);
        getContentResolver().registerContentObserver(Settings.Secure.getUriFor(Settings.Secure.DEFAULT_INPUT_METHOD),
                false, imeStateObserver);
    }

    private String backspaceReport() {
        BackspaceTrace trace = CrashReports.backspaces;
        String events = trace.report();
        if (events.isEmpty()) return "";
        return strings.getString(R.string.setup_backspace_summary, trace.touches(), trace.callbacks(),
                trace.requests()) + "\n" + events;
    }

    private void copyBackspaces() {
        String report = backspaceReport();
        if (report.isEmpty()) {
            int message = CrashReports.backspaces.enabled() ? R.string.setup_trace_empty : R.string.setup_trace_inactive;
            Toast.makeText(this, strings.getString(message), Toast.LENGTH_SHORT).show();
            return;
        }
        String title = strings.getString(R.string.setup_backspace);
        copyReport(title, title + " · Android " + Build.VERSION.RELEASE + "\n" + report, R.string.setup_trace_copied);
    }

    private void showBackspaces() {
        BackspaceTrace trace = CrashReports.backspaces;
        boolean active = trace.enabled();
        String title = strings.getString(R.string.setup_backspace);
        String message = BuildConfig.IPA_DIAGNOSTICS
                ? strings.getString(R.string.setup_backspace_continuous, BackspaceTrace.LIMIT)
                : strings.getString(R.string.setup_backspace_detail, BackspaceTrace.MINUTES, BackspaceTrace.LIMIT);
        String report = backspaceReport();
        AlertDialog.Builder dialog = new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(report.isEmpty() ? message : message + "\n\n" + report)
                .setPositiveButton(strings.getString(active ? R.string.setup_trace_stop : R.string.setup_trace_start),
                        (d, w) -> {
                            CrashReports.setBackspaceTracing(this, !active);
                            Toast.makeText(this, strings.getString(active ? R.string.setup_trace_stopped
                                    : R.string.setup_trace_started), Toast.LENGTH_SHORT).show();
                        });
        if (report.isEmpty()) {
            dialog.setNegativeButton(strings.getString(R.string.setup_close), null);
        } else {
            dialog.setNegativeButton(strings.getString(R.string.setup_copy), (d, w) -> copyBackspaces());
            dialog.setNeutralButton(strings.getString(R.string.setup_delete), (d, w) -> {
                CrashReports.setBackspaceTracing(this, false);
                trace.clear();
            });
        }
        dialog.show();
    }

    private void showCrash() {
        String report = CrashReports.read(this);
        AlertDialog.Builder builder = new AlertDialog.Builder(this).setTitle(strings.getString(R.string.setup_crash_title));
        if (report.isEmpty()) {
            builder.setMessage(strings.getString(R.string.setup_no_crash)).setPositiveButton(strings.getString(R.string.setup_close), null).show();
            return;
        }
        AlertDialog dialog = builder.setMessage(report)
                .setNeutralButton(strings.getString(R.string.setup_delete), (d, w) -> CrashReports.clear(this))
                .setNegativeButton(strings.getString(R.string.setup_email), null)
                .setPositiveButton(strings.getString(R.string.setup_copy), null).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v ->
                copyReport(strings.getString(R.string.setup_crash_label), report, R.string.setup_crash_copied));
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setOnClickListener(v -> emailCrash(report));
    }

    private LinearLayout trialHeader(EditText trial) {
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = label(strings.getString(R.string.setup_trial_title), SettingsText.SECTION, INK);
        title.setLabelFor(trial.getId());
        row.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        Button copy = action(strings.getString(R.string.setup_trial_copy), false, v -> {
            ClipboardManager clipboard = getSystemService(ClipboardManager.class);
            if (clipboard == null || trial.length() == 0) return;
            clipboard.setPrimaryClip(ClipData.newPlainText(title.getText(), trial.getText().toString()));
            if (Build.VERSION.SDK_INT < 33) {
                Toast.makeText(this, strings.getString(R.string.setup_trial_copied), Toast.LENGTH_SHORT).show();
            }
        });
        Button clear = action(strings.getString(R.string.setup_trial_clear), false, v -> {
            AlertDialog dialog = new AlertDialog.Builder(this)
                    .setTitle(strings.getString(R.string.setup_trial_clear_title))
                    .setNegativeButton(strings.getString(R.string.setup_cancel), null)
                    .setPositiveButton(strings.getString(R.string.setup_trial_clear_confirm), (d, which) -> {
                        trial.getText().clear();
                        keyboard.restartInput(trial);
                    }).show();
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(RED);
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE).requestFocus();
        });
        ColorStateList actionColor = new ColorStateList(
                new int[][]{{android.R.attr.state_enabled}, {}},
                new int[]{MUTED, (MUTED & 0x00ffffff) | 0x80000000});
        for (Button button : new Button[]{copy, clear}) {
            button.setGravity(Gravity.CENTER);
            button.setMinWidth(dp(48));
            button.setMinimumWidth(dp(48));
            button.setPadding(dp(8), dp(4), dp(8), dp(4));
            button.setTextColor(actionColor);
            button.setEnabled(false);
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-2, -2);
            params.setMarginStart(dp(8));
            row.addView(button, params);
        }
        trial.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override public void afterTextChanged(Editable text) {
                boolean hasText = text.length() > 0;
                copy.setEnabled(hasText);
                clear.setEnabled(hasText);
            }
        });
        return row;
    }

    private void copyReport(String title, String report, int confirmation) {
        ClipData clip = ClipData.newPlainText(title, report);
        if (Build.VERSION.SDK_INT >= 33) {
            PersistableBundle extras = new PersistableBundle();
            extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true);
            clip.getDescription().setExtras(extras);
        }
        getSystemService(ClipboardManager.class).setPrimaryClip(clip);
        if (Build.VERSION.SDK_INT < 33) {
            Toast.makeText(this, strings.getString(confirmation), Toast.LENGTH_SHORT).show();
        }
    }

    private void emailCrash(String report) {
        Uri mail = Uri.parse("mailto:" + BUG_EMAIL
                + "?subject=" + Uri.encode(strings.getString(R.string.setup_crash_label))
                + "&body=" + Uri.encode(report.replace("\n", "\r\n")));
        try {
            startActivity(new Intent(Intent.ACTION_SENDTO, mail));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, strings.getString(R.string.setup_email_unavailable), Toast.LENGTH_LONG).show();
        }
    }

    private void updateNoticePosition() {
        // Keep the notice in the scroll layout so its original space and its buttons stay intact.
        int offset = pinImeNotice ? Math.max(0, scroll.getScrollY() - imeCard.getTop()) : 0;
        imeCard.setTranslationY(offset);
        imeCard.setTranslationZ(offset > 0 ? dp(3) : 0);
    }

    /** Stage the compressed dictionary now, while the user is setting up the IME. */
    private void prepareLexicon() {
        if (lexiconReady || lexiconPreparing) return;
        lexiconPreparing = true;
        refresh();
        Context app = getApplicationContext();
        new Thread(() -> {
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
            boolean ok;
            try (android.content.res.AssetFileDescriptor ignored = ContentChannel.lexicon(app)) {
                ok = true;
            } catch (IOException | RuntimeException failure) {
                android.util.Log.w("TujiaIME", "Cannot prepare bundled lexicon during setup", failure);
                ok = false;
            }
            boolean ready = ok;
            runOnUiThread(() -> {
                if (isDestroyed() || isFinishing()) return;
                lexiconReady = ready;
                lexiconPreparing = false;
                refresh();
            });
        }, "Tujia-prepare-lexicon").start();
    }

    private void refresh() {
        if (status == null) return;
        ImeStatus ime = ImeStatus.read(this);
        settingsContent.setVisibility(ime.enabled ? View.VISIBLE : View.GONE);
        pinImeNotice = !ime.selected;
        updateNoticePosition();
        boolean needsEnable = !ime.enabled && !ime.selected;
        int fill = needsEnable ? (dark ? 0xff472b2a : 0xfffce8e6) : (dark ? 0xff42371e : 0xfffff3ce);
        int accent = needsEnable ? (dark ? 0xffffb4aa : 0xff9f3228) : (dark ? 0xffeac48f : 0xff83561f);
        imeCard.setBackground(ime.selected ? null : shape(fill, Color.TRANSPARENT, 12));
        (ime.selected ? SettingsText.NOTE : SettingsText.OPTION).apply(status);
        status.setTextColor(ime.selected ? (dark ? 0xffa5d5b2 : 0xff356746) : INK);
        status.setText(strings.getText(ime.selected ? R.string.setup_status_selected :
                needsEnable ? R.string.setup_status_disabled : R.string.setup_status_enabled));
        enable.setVisibility(needsEnable ? View.VISIBLE : View.GONE);
        enable.setTextColor(accent);
        select.setVisibility(needsEnable ? View.GONE : View.VISIBLE);
        select.setTextColor(ime.selected ? MUTED : accent);
        select.setText(strings.getText(ime.selected ? R.string.setup_switch_short : R.string.setup_choose_short));
        select.setContentDescription(strings.getText(ime.selected ? R.string.setup_switch_keyboard : R.string.setup_select_keyboard));
        enable.setText(strings.getText(R.string.setup_enable_system));
        enable.setEnabled(!lexiconPreparing);
        select.setEnabled(!lexiconPreparing);
        if (!lexiconReady) {
            status.setText(strings.getText(lexiconPreparing ? R.string.setup_lexicon_preparing :
                    R.string.setup_lexicon_unavailable));
            if (!lexiconPreparing) {
                enable.setText(strings.getText(R.string.setup_lexicon_retry));
                select.setText(strings.getText(R.string.setup_lexicon_retry));
                select.setContentDescription(strings.getText(R.string.setup_lexicon_retry));
            }
        }
        if (guide != null) guide.syncSetup(ime);
        outputSummary(spelling, false);
        if (handwriting != null) outputSummary(handwriting, true);
        int dialects = KeyboardSettings.ipaDialects(this);
        if (ipaNorth != null) {
            refreshingIpa = true;
            ipaNorth.setChecked((dialects & IpaKeyboard.NORTH) != 0);
            ipaSouth.setChecked((dialects & IpaKeyboard.SOUTH) != 0);
            refreshingIpa = false;
        }
    }

    private void refreshLookup() {
        if (lookup.getChildCount() == 0) lookup.addView(new ChineseLookupControls(this, strings, INK, MUTED, false, () -> {}));
        else ((ChineseLookupControls) lookup.getChildAt(0)).refresh();
    }

    private String outputName(OutputForm form) {
        switch (form) {
            case YE: return strings.getString(R.string.setup_ye);
            case MARKED: return strings.getString(R.string.setup_marked);
            case HAN: return strings.getString(R.string.setup_han);
            default: return strings.getString(R.string.setup_ipa_output);
        }
    }

    private void addOutputRow(LinearLayout parent, boolean hand) {
        LinearLayout card = section(parent, 8);
        card.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30aa412d),
                shape(cardSurface, Color.TRANSPARENT, 12), null));
        card.setPadding(dp(14), dp(9), dp(14), dp(9));
        card.setOnClickListener(v -> chooseSpelling(hand));
        card.setFocusable(true);
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        card.addView(row);
        TextView source = label(strings.getString(hand ? R.string.mode_hand : R.string.mode_pinyin), SettingsText.OPTION, INK);
        row.addView(source, new LinearLayout.LayoutParams(0, -2, 1));
        TextView over = label(strings.getString(R.string.output_arrow), SettingsText.NOTE, MUTED);
        over.setGravity(Gravity.CENTER);
        row.addView(over, new LinearLayout.LayoutParams(dp(64), -2));
        TextView target = label("", SettingsText.OPTION, RED);
        target.setGravity(Gravity.END);
        row.addView(target, new LinearLayout.LayoutParams(0, -2, 1));

        LinearLayout examples = new LinearLayout(this);
        examples.setGravity(Gravity.CENTER_VERTICAL);
        addSpaced(card, examples, 4);
        TextView input = label(hand ? "秘兹卡" : "bizika", SettingsText.NOTE, MUTED);
        examples.addView(input, new LinearLayout.LayoutParams(0, -2, 1));
        ImageView line = new ImageView(this);
        line.setImageResource(R.drawable.ic_output_arrow);
        line.setImageTintList(ColorStateList.valueOf(MUTED));
        line.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        examples.addView(line, new LinearLayout.LayoutParams(dp(64), dp(14)));
        TextView example = label("", SettingsText.NOTE, MUTED);
        example.setGravity(Gravity.END);
        examples.addView(example, new LinearLayout.LayoutParams(0, -2, 1));
        if (hand) { handwriting = target; handExample = example; }
        else { spelling = target; spellingExample = example; }
        card.setTag(hand ? "hand-output" : "pinyin-output");
    }

    private void outputSummary(TextView target, boolean hand) {
        OutputForm form = hand ? KeyboardSettings.handOutput(this) : KeyboardSettings.typingOutput(this);
        String name = outputName(form);
        target.setText(name + " ▾");
        (hand ? handExample : spellingExample).setText(form.example);
        ((View) target.getParent().getParent()).setContentDescription(
                strings.getString(hand ? R.string.mode_hand : R.string.mode_pinyin) + " → " + name);
    }

    private void chooseSpelling(boolean hand) {
        OutputForm[] forms = OutputForm.values();
        String[] choices = new String[forms.length];
        for (int i = 0; i < forms.length; i++) choices[i] = outputName(forms[i]) + "　" + forms[i].example;
        OutputForm current = hand ? KeyboardSettings.handOutput(this) : KeyboardSettings.typingOutput(this);
        new AlertDialog.Builder(this).setTitle(strings.getString(hand ? R.string.mode_hand : R.string.mode_pinyin))
                .setSingleChoiceItems(choices, current.ordinal(), (dialog, which) -> {
                    if (hand) KeyboardSettings.setHandOutput(this, forms[which]);
                    else KeyboardSettings.setTypingOutput(this, forms[which]);
                    dialog.dismiss();
                }).setNegativeButton(strings.getText(R.string.setup_cancel), null).show();
    }

    private void showPersonal() {
        android.content.SharedPreferences words = getSharedPreferences("user_dictionary", MODE_PRIVATE);
        java.util.List<String> keys = UserDictionary.visibleKeys(words);
        AlertDialog.Builder list = new AlertDialog.Builder(this).setTitle(strings.getText(R.string.setup_personal_title))
                .setNegativeButton(strings.getText(R.string.setup_close), null);
        if (keys.isEmpty()) list.setMessage(strings.getText(R.string.personal_empty));
        else {
            android.widget.ListView entries = new android.widget.ListView(this);
            android.widget.ArrayAdapter<String> adapter = new android.widget.ArrayAdapter<String>(
                    this, android.R.layout.simple_list_item_1, new ArrayList<>(keys)) {
                @Override public View getView(int position, View recycled, ViewGroup parent) {
                    String key = getItem(position);
                    String word = key.substring(key.indexOf('\t') + 1);
                    LinearLayout row = new LinearLayout(SetupActivity.this);
                    row.setGravity(Gravity.CENTER_VERTICAL);
                    row.setPadding(dp(16), dp(4), dp(8), dp(4));
                    String kind = key.substring(0, key.indexOf('\t'));
                    String format = "IPA".equals(kind) ? strings.getString(R.string.setup_ipa_output) : strings.getString(
                            "YE".equals(kind) ? R.string.setup_ye : R.string.setup_marked);
                    TextView text = label(word + "\n" + format + " · " + strings.getString(R.string.personal_uses,
                            words.getInt(key, 0)), SettingsText.OPTION, INK);
                    row.addView(text, new LinearLayout.LayoutParams(0, -2, 1));
                    Button delete = action(strings.getString(R.string.setup_delete), false, v ->
                            new AlertDialog.Builder(SetupActivity.this).setTitle(word)
                                    .setNegativeButton(strings.getText(R.string.setup_cancel), null)
                                    .setPositiveButton(strings.getText(R.string.setup_delete), (dialog, which) -> {
                                        words.edit().remove(key).apply();
                                        keys.remove(key);
                                        remove(key);
                                    }).show());
                    delete.setContentDescription(strings.getString(R.string.setup_delete) + " " + word);
                    row.addView(delete);
                    return row;
                }
            };
            LinearLayout items = new LinearLayout(this);
            items.setOrientation(LinearLayout.VERTICAL);
            items.setFocusableInTouchMode(true);
            EditText search = new EditText(this);
            SettingsText.OPTION.apply(search);
            search.setHint(strings.getText(R.string.personal_search));
            search.setSingleLine();
            items.addView(search);
            search.addTextChangedListener(new TextWatcher() {
                public void beforeTextChanged(CharSequence text, int start, int count, int after) {}
                public void onTextChanged(CharSequence text, int start, int before, int count) {
                    String query = text.toString().trim().toLowerCase(Locale.ROOT);
                    adapter.setNotifyOnChange(false);
                    adapter.clear();
                    for (String key : keys) {
                        String word = key.substring(key.indexOf('\t') + 1);
                        if (word.toLowerCase(Locale.ROOT).contains(query)) adapter.add(key);
                    }
                    adapter.notifyDataSetChanged();
                }
                public void afterTextChanged(Editable text) {}
            });
            TextView empty = label(strings.getString(R.string.personal_no_match), SettingsText.OPTION, INK);
            empty.setPadding(dp(16), dp(16), dp(16), dp(16));
            items.addView(empty);
            items.addView(entries);
            entries.setEmptyView(empty);
            entries.setAdapter(adapter);
            list.setView(items);
        }
        list.show();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putBoolean("academy_guide_pending", academyGuidePending);
        if (guide != null) guide.save(out);
    }

    @Override protected void onDestroy() {
        if (guide != null) getContentResolver().unregisterContentObserver(imeStateObserver);
        getSharedPreferences("keyboard", MODE_PRIVATE).unregisterOnSharedPreferenceChangeListener(settingsListener);
        super.onDestroy();
    }

    private android.widget.Switch ipaDialectOption(LinearLayout parent, String label, int flag) {
        android.widget.Switch option = new android.widget.Switch(this);
        option.setId(flag == IpaKeyboard.NORTH ? R.id.ipa_north : R.id.ipa_south);
        option.setMinHeight(dp(48));
        SettingsText.OPTION.apply(option);
        option.setText(label);
        option.setTextColor(INK);
        option.setChecked((KeyboardSettings.ipaDialects(this) & flag) != 0);
        option.setOnCheckedChangeListener((button, checked) -> {
            if (refreshingIpa) return;
            int current = KeyboardSettings.ipaDialects(this);
            KeyboardSettings.setIpaDialects(this, checked ? current | flag : current & ~flag);
        });
        parent.addView(option, new LinearLayout.LayoutParams(-1, -2));
        return option;
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != FIRST_DISCLOSURE || !waitingForDisclosure) return;
        if (result != RESULT_OK) { finish(); return; }
        getSharedPreferences("reader_disclosure", MODE_PRIVATE).edit()
                .putBoolean("acknowledged_diagnostics_opt_in", true).apply();
        recreate();
    }

    @Override protected void onResume() { super.onResume(); if (!waitingForDisclosure) refresh(); }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus || waitingForDisclosure || guide == null) return;
        refresh();
        if (academyGuidePending) {
            academyGuidePending = false;
            guide.start();
        } else if (BuildConfig.KEYBOARD_ONLY) {
            android.content.SharedPreferences prefs = getSharedPreferences("keyboard_onboarding", MODE_PRIVATE);
            if (!prefs.getBoolean(GUIDE_SEEN, false)) {
                prefs.edit().putBoolean(GUIDE_SEEN, true).apply();
                guide.start();
            }
        }
    }

    private void showSources() {
        StringBuilder versions = new StringBuilder();
        try {
            String version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            versions.append(strings.getString(R.string.app_version, version)).append('\n');
        } catch (PackageManager.NameNotFoundException ignored) {}
        try (JsonReader reader = new JsonReader(new InputStreamReader(
                ContentChannel.assets(this).open("learning/offline-manifest.json"), StandardCharsets.UTF_8))) {
            reader.beginObject();
            while (reader.hasNext()) {
                if (reader.nextName().equals("contentVersion")) {
                    versions.append(strings.getString(R.string.content_version, reader.nextString())).append('\n');
                    break;
                }
                reader.skipValue();
            }
        } catch (IOException ignored) {}
        String source = versions + "\n" + strings.getString(R.string.setup_lexicon_source);
        AlertDialog.Builder dialog = new AlertDialog.Builder(this);
        if (Handwriting.ENABLED) {
            dialog.setTitle(strings.getString(R.string.setup_lexicon_hand_title));
            source += "\n\n" + strings.getString(R.string.setup_handwriting_source);
            dialog.setNeutralButton(strings.getString(R.string.setup_handwriting_license), (p,b) -> showAsset(strings.getString(R.string.setup_handwriting_license_title), "handwriting/NOTICE.txt", "handwriting/ARPHICPL.TXT",
                    "ismantic/NOTICE.txt", "ismantic/LICENSE.txt", "licenses/onnxruntime-LICENSE.txt",
                    "licenses/onnxruntime-ThirdPartyNotices.txt"));
        } else {
            dialog.setTitle(strings.getString(R.string.setup_lexicon_title));
        }
        dialog.setMessage(source)
                .setNegativeButton(strings.getString(R.string.setup_dialect_license), (p,b) -> showAsset(strings.getString(R.string.setup_dialect_license), "dialect-data-LICENSE.txt"))
                .setPositiveButton(strings.getString(R.string.setup_close), null).show();
    }

    private void showAsset(String title, String... paths) {
        StringBuilder text = new StringBuilder();
        try {
            for (String path : paths) {
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(ContentChannel.assets(this).open(path), "UTF-8"))) {
                    String line;
                    while ((line = reader.readLine()) != null) text.append(line).append('\n');
                }
                text.append('\n');
            }
        } catch (IOException e) {
            text.append(strings.getString(R.string.setup_license_error));
        }
        new AlertDialog.Builder(this).setTitle(title).setMessage(text).setPositiveButton(strings.getString(R.string.setup_close), null).show();
    }

    private LinearLayout section(LinearLayout parent, int top) {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        addSpaced(parent, panel, top);
        return panel;
    }

    private void addSpaced(LinearLayout parent, View child, int top) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(top);
        parent.addView(child, lp);
    }

    private Button action(String title, boolean primary, View.OnClickListener listener) {
        Button b = new Button(this);
        b.setText(title);
        SettingsText.ACTION.apply(b);
        b.setSingleLine(false);
        b.setAllCaps(false);
        b.setMinHeight(dp(48));
        b.setTextColor(primary ? (dark ? 0xff3a1712 : Color.WHITE) : RED);
        b.setGravity(primary ? Gravity.CENTER : Gravity.START | Gravity.CENTER_VERTICAL);
        b.setPadding(primary ? dp(16) : 0, dp(4), dp(12), dp(4));
        b.setStateListAnimator(null);
        b.setBackgroundTintList(null);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30aa412d),
                shape(primary ? RED : Color.TRANSPARENT, Color.TRANSPARENT, 10),
                shape(Color.WHITE, Color.TRANSPARENT, 10)));
        b.setOnClickListener(listener);
        return b;
    }

    private TextView label(String value, SettingsText style, int color) {
        TextView t = new TextView(this);
        t.setText(value);
        style.apply(t);
        t.setTextColor(color);
        return t;
    }

    private GradientDrawable shape(int fill, int line, int radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(fill);
        shape.setCornerRadius(dp(radius));
        if (line != Color.TRANSPARENT) shape.setStroke(dp(1), line);
        return shape;
    }
    private int dp(int value) { return Math.round(getResources().getDisplayMetrics().density * value); }
}

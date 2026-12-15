package biz.tujia.ime;

import android.content.Context;
import android.view.Gravity;
import android.widget.CheckBox;
import android.widget.GridLayout;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.widget.TextView;

import java.util.function.Consumer;

/** One set of controls for the app and the IME. All state lives in KeyboardSettings. */
final class ChineseLookupControls extends LinearLayout {
    private final Switch master, southwestern, mandarin;
    private final TextView fuzzy;
    private static final int RETROFLEX_MASK = 14;
    private final GridLayout rules;
    private final boolean compact;
    private final String fuzzyLabel;
    private boolean expanded, loading;

    ChineseLookupControls(Context context, Context strings, int ink, int muted, boolean compact, Runnable changed) {
        super(context);
        this.compact = compact;
        fuzzyLabel = strings.getString(R.string.lookup_fuzzy);
        expanded = !compact;
        setOrientation(VERTICAL);
        int inset = dp(compact ? 8 : 0);
        setPadding(inset, 0, inset, 0);
        master = toggle(this, strings.getString(R.string.lookup_title), ink, KeyboardSettings.chineseReverse(context),
                v -> { KeyboardSettings.setChineseReverse(context, v); changed.run(); sync(); });
        TextView example = new TextView(context);
        example.setText("吃饭  →  zir gaf");
        SettingsText.NOTE.apply(example);
        example.setTextColor(muted);
        if (!compact) addView(example);
        LinearLayout children = new LinearLayout(context);
        children.setOrientation(VERTICAL);
        children.setPaddingRelative(dp(16), 0, 0, 0);
        addView(children);
        if (compact) children.setVisibility(GONE);
        ChineseInputOptions saved = KeyboardSettings.chineseInputOptions(context);
        southwestern = toggle(children, strings.getString(R.string.setup_southwestern), ink, saved.southwestern,
                v -> { KeyboardSettings.setChineseInputOptions(context, KeyboardSettings.chineseInputOptions(context).withSouthwestern(v)); changed.run(); });
        mandarin = toggle(children, strings.getString(R.string.setup_mandarin), ink, saved.mandarin,
                v -> { KeyboardSettings.setChineseInputOptions(context, KeyboardSettings.chineseInputOptions(context).withMandarin(v)); changed.run(); sync(); });
        fuzzy = new TextView(context);
        fuzzy.setTextColor(ink);
        fuzzy.setGravity(Gravity.CENTER_VERTICAL);
        SettingsText.OPTION.apply(fuzzy);
        fuzzy.setText(fuzzyLabel);
        fuzzy.setContentDescription(fuzzyLabel);
        fuzzy.setMinimumHeight(dp(44));
        fuzzy.setTag("guide-fuzzy");
        children.addView(fuzzy);
        rules = new GridLayout(context);
        rules.setColumnCount(2);
        children.addView(rules);
        ChineseInputConfig config = ChineseInputConfig.get(context);
        CheckBox retroflex = null;
        for (int i = 0; i < config.masks.length; i++) {
            final int mask = config.masks[i];
            CheckBox box = new CheckBox(context);
            SettingsText.OPTION.apply(box);
            box.setTextColor(ink);
            box.setTag(mask);
            box.setText(mask == RETROFLEX_MASK ? strings.getString(R.string.lookup_retroflex) : config.labels[i]);
            box.setChecked((saved.fuzzyRules & mask) != 0);
            box.setMinHeight(dp(44));
            if (mask == RETROFLEX_MASK) retroflex = box;
            else addRule(box, false);
            box.setOnCheckedChangeListener((button, on) -> {
                if (loading) return;
                KeyboardSettings.setChineseInputOptions(context, KeyboardSettings.chineseInputOptions(context).withFuzzyRule(mask, on));
                changed.run();
            });
        }
        if (retroflex != null) addRule(retroflex, true);
        if (compact) fuzzy.setOnClickListener(v -> { expanded = !expanded; sync(); });
        master.setTag("guide-lookup");
        sync();
    }

    private void addRule(CheckBox box, boolean fullWidth) {
        int index = rules.getChildCount();
        int row = fullWidth ? (index + 1) / 2 : index / 2;
        GridLayout.LayoutParams cell = new GridLayout.LayoutParams(
                GridLayout.spec(row), GridLayout.spec(fullWidth ? 0 : index % 2,
                fullWidth ? 2 : 1, GridLayout.FILL, fullWidth ? 2f : 1f));
        cell.width = 0;
        rules.addView(box, cell);
    }

    void refresh() {
        loading = true;
        ChineseInputOptions options = KeyboardSettings.chineseInputOptions(getContext());
        master.setChecked(KeyboardSettings.chineseReverse(getContext()));
        southwestern.setChecked(options.southwestern);
        mandarin.setChecked(options.mandarin);
        for (int i = 0; i < rules.getChildCount(); i++) {
            CheckBox box = (CheckBox) rules.getChildAt(i);
            box.setChecked((options.fuzzyRules & (int) box.getTag()) != 0);
        }
        loading = false;
        sync();
    }

    private void sync() {
        boolean active = master.isChecked();
        southwestern.setEnabled(active);
        mandarin.setEnabled(active);
        southwestern.setAlpha(active ? 1f : .45f);
        mandarin.setAlpha(active ? 1f : .45f);
        boolean available = active && mandarin.isChecked();
        fuzzy.setEnabled(available);
        fuzzy.setAlpha(available ? 1f : .45f);
        if (compact) fuzzy.setText(fuzzyLabel + (expanded ? "  ▴" : "  ▾"));
        rules.setVisibility(expanded ? VISIBLE : GONE);
        rules.setAlpha(available ? 1f : .45f);
        for (int i = 0; i < rules.getChildCount(); i++) rules.getChildAt(i).setEnabled(available);
    }

    private Switch toggle(LinearLayout parent, String title, int ink, boolean on, Consumer<Boolean> change) {
        Switch view = new Switch(getContext());
        SettingsText.OPTION.apply(view);
        view.setText(title);
        view.setTextColor(ink);
        view.setMinHeight(dp(48));
        view.setChecked(on);
        parent.addView(view, new LayoutParams(-1, -2));
        view.setOnCheckedChangeListener((button, checked) -> { if (!loading) change.accept(checked); });
        return view;
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
}

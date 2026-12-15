package biz.tujia.ime;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ObjectAnimator;
import android.content.Context;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.graphics.Rect;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** A coach bar in the existing setup activity. The trial editor remains the IME target. */
final class KeyboardGuide {
    enum Step { ENABLE, SELECT, TRIAL, PINYIN, OUTPUT, DETAIL, HAND, IPA, DIALECTS, LOOKUP, FUZZY }
    static final String COMMAND = "biz.tujia.ime.GUIDE";
    private final GuidePopover bar;
    private final Context strings;
    private final String imeLabel;
    private final View enable, select;
    private final EditText trial;
    private final InputMethodManager keyboard;
    private final View lookup;
    private final Runnable onClose;
    private final TextView instruction, demo;
    private final Button next;
    private int index = -1;
    private int firstStep;

    KeyboardGuide(android.widget.FrameLayout root, ScrollView page, Context strings, EditText trial, View enable, View select,
                  InputMethodManager keyboard, boolean dark, View lookup, Runnable onClose) {
        this.strings = strings;
        imeLabel = ImeStatus.systemLabel(root.getContext());
        this.trial = trial;
        this.enable = enable;
        this.select = select;
        this.keyboard = keyboard;
        this.lookup = lookup;
        this.onClose = onClose;
        Context context = root.getContext();
        int fill = dark ? 0xff263e61 : 0xffe6efff;
        bar = new GuidePopover(root, page, fill);
        LinearLayout content = new LinearLayout(context);
        content.setOrientation(LinearLayout.VERTICAL);
        bar.addView(content);
        int pad = (int) (12 * root.getResources().getDisplayMetrics().density);
        content.setPadding(pad, pad, pad, pad / 2);
        android.graphics.drawable.GradientDrawable background = new android.graphics.drawable.GradientDrawable();
        background.setColor(fill);
        background.setCornerRadius(16 * root.getResources().getDisplayMetrics().density);
        bar.setBackground(background);
        instruction = new TextView(context);
        SettingsText.OPTION.apply(instruction);
        instruction.setTextColor(dark ? 0xffffffff : 0xff18345c);
        instruction.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        content.addView(instruction);
        LinearLayout controls = new LinearLayout(context);
        controls.setGravity(Gravity.CENTER_VERTICAL);
        content.addView(controls);
        demo = new TextView(context);
        SettingsText.OPTION.apply(demo);
        demo.setTextColor(dark ? 0xffbcd6ff : 0xff245a9b);
        demo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        controls.addView(demo, new LinearLayout.LayoutParams(0, -2, 1));
        Button skip = button(context, strings.getString(R.string.guide_skip));
        skip.setTextColor(dark ? 0xffd7e6ff : 0xff174a88);
        skip.setOnClickListener(v -> restore(-1));

        next = button(context, strings.getString(R.string.guide_next));
        next.setTextColor(dark ? 0xffd7e6ff : 0xff174a88);
        next.setOnClickListener(v -> {
            if (index == Step.ENABLE.ordinal() || index == Step.SELECT.ordinal()) {
                ImeStatus status = ImeStatus.read(context);
                syncSetup(status);
                if (!status.enabled && !status.selected) enable.performClick();
                else if (!status.selected) select.performClick();
                return;
            }
            int following = index + 1;
            if (!Handwriting.ENABLED && following == Step.HAND.ordinal()) following++;
            restore(following);
        });
        controls.addView(next);
        controls.addView(skip);
    }

    private static Button button(Context context, String label) {
        Button button = new Button(context, null, android.R.attr.borderlessButtonStyle);
        SettingsText.ACTION.apply(button);
        button.setText(label);
        button.setAllCaps(false);
        button.setMinWidth(0);
        button.setMinimumWidth(0);
        return button;
    }

    private String originalText;
    private int originalStart, originalEnd;

    void start() {
        if (index < 0) {
            KeyboardSettings.startPractice(trial.getContext());
            originalText = trial.getText().toString();
            originalStart = trial.getSelectionStart();
            originalEnd = trial.getSelectionEnd();
            trial.setText("");
        }
        ImeStatus status = ImeStatus.read(trial.getContext());
        firstStep = (status.selected ? Step.TRIAL : status.enabled ? Step.SELECT : Step.ENABLE).ordinal();
        restore(firstStep);
        keyboard.restartInput(trial);
    }

    void syncSetup(ImeStatus status) {
        if (index < 0) return;
        if (index > Step.SELECT.ordinal() && status.enabled) return;
        int position = (status.selected ? Step.TRIAL : status.enabled ? Step.SELECT : Step.ENABLE).ordinal();
        if (position < firstStep) firstStep = position;
        if (position != index) restore(position);
    }

    void revealTarget() {
        if (index < 0) return;
        Step step = Step.values()[index];
        View target = step == Step.ENABLE ? enable : step == Step.SELECT ? select
                : step == Step.FUZZY ? lookup : trial;
        if (!target.isShown()) return;
        Rect region = new Rect(0, 0, target.getWidth(), target.getHeight());
        if (step == Step.FUZZY) {
            int room = bar.getHeight() + Math.round(24 * trial.getResources().getDisplayMetrics().density);
            region.top = -room;
            region.bottom = Math.min(region.bottom, Math.max(1, ((View)bar.getParent()).getHeight() - room));
        }
        target.requestRectangleOnScreen(region, true);
    }

    void keyboardTarget(String step, Rect rect) {
        if (index >= 0 && Step.values()[index].name().equals(step) && rect != null)
            bar.keyboardTarget(rect);
    }

    void save(Bundle out) {
        out.putInt("guide_step", index);
        out.putInt("guide_first", firstStep);
        out.putString("guide_original", originalText);
        out.putInt("guide_start", originalStart);
        out.putInt("guide_end", originalEnd);
    }

    void resume(Bundle state) {
        firstStep = state.getInt("guide_first", 0);
        originalText = state.getString("guide_original");
        originalStart = state.getInt("guide_start");
        originalEnd = state.getInt("guide_end");
        if (state.getInt("guide_step", -1) >= 0) restore(state.getInt("guide_step"));
    }

    void restore(int position) {
        index = position >= 0 && position < Step.values().length ? position : -1;
        trial.setPrivateImeOptions(index < 0 ? null : COMMAND + "/" + Step.values()[index].name());
        if (index < 0) {
            bar.dismiss();
            send("");
            if (originalText != null) {
                trial.setText(originalText);
                trial.setSelection(Math.max(0, originalStart), Math.max(0, originalEnd));
                originalText = null;
                keyboard.restartInput(trial);
            }
            onClose.run();
            return;
        }
        Step step = Step.values()[index];
        View anchor = step == Step.ENABLE ? enable : step == Step.SELECT ? select
                : step == Step.FUZZY ? lookup.findViewWithTag("guide-lookup") : trial;
        boolean keyboardTarget = step == Step.OUTPUT || step == Step.DETAIL || step == Step.HAND
                || step == Step.IPA || step == Step.DIALECTS;
        bar.pointAt(anchor, step == Step.ENABLE || step == Step.SELECT, keyboardTarget);
        String[] steps = strings.getResources().getStringArray(R.array.keyboard_guide);
        int count = Step.values().length - firstStep - (Handwriting.ENABLED ? 0 : 1);
        int number = index + 1 - firstStep - (!Handwriting.ENABLED && index > Step.HAND.ordinal() ? 1 : 0);
        instruction.setText(number + "/" + count + "   " + steps[index].replace("%1$s", imeLabel));
        next.setText(strings.getText(step == Step.FUZZY ? R.string.setup_done : R.string.guide_next));
        String[] frames = strings.getResources().getStringArray(R.array.keyboard_guide_motion)[index].split("\\|");
        demo.setText(frames[0].replace("%1$s", imeLabel));
        for (int i = 1; i < frames.length; i++) {
            String frame = frames[i].replace("%1$s", imeLabel);
            demo.postDelayed(() -> {
                if (index == position && bar.isAttachedToWindow()) { demo.setText(frame); }
            }, i * (step == Step.OUTPUT ? 1100L : 620L));
        }
        if (step == Step.ENABLE || step == Step.SELECT) {
            View target = step == Step.ENABLE ? enable : select;
            target.requestRectangleOnScreen(new Rect(0, 0, target.getWidth(), target.getHeight()), true);
            pulse(target);
            return;
        }
        if (step == Step.FUZZY) {
            send("");
            keyboard.hideSoftInputFromWindow(trial.getWindowToken(), 0);
            lookup.post(() -> { if (index == position) { revealTarget(); pulse(lookup); } });
            return;
        }
        trial.requestFocus();
        trial.post(() -> {
            if (index != position) return;
            trial.requestRectangleOnScreen(new Rect(0, 0, trial.getWidth(), trial.getHeight()));
            keyboard.showSoftInput(trial, InputMethodManager.SHOW_IMPLICIT);
            send(step.name());
            trial.postDelayed(() -> {
                if (index == position) send(step.name());
            }, 600);
        });
        if (step == Step.TRIAL) pulse(trial);
    }

    private void send(String step) {
        Bundle payload = new Bundle();
        payload.putString("step", step);
        keyboard.sendAppPrivateCommand(trial, COMMAND, payload);
    }

    static void pulse(View target) {
        if (target == null || target.getWidth() == 0 || target.getHeight() == 0
                || target.getTag(R.id.guide_glow) != null) return;
        float density = target.getResources().getDisplayMetrics().density;
        int inset = Math.max(1, Math.round(2 * density));
        GradientDrawable halo = new GradientDrawable();
        halo.setCornerRadius(10 * density);
        halo.setColor(0x164788ff);
        halo.setStroke(2 * inset, 0x704788ff);
        GradientDrawable ring = new GradientDrawable();
        ring.setCornerRadius(8 * density);
        ring.setColor(android.graphics.Color.TRANSPARENT);
        ring.setStroke(inset, 0xff387dde);
        LayerDrawable glow = new LayerDrawable(new android.graphics.drawable.Drawable[]{halo, ring});
        glow.setLayerInset(1, inset, inset, inset, inset);
        glow.setBounds(0, 0, target.getWidth(), target.getHeight());
        target.getOverlay().add(glow);
        target.setTag(R.id.guide_glow, glow);
        Runnable remove = () -> {
            target.getOverlay().remove(glow);
            target.setTag(R.id.guide_glow, null);
        };
        if (android.provider.Settings.Global.getFloat(target.getContext().getContentResolver(),
                android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) <= 0f) {
            target.postDelayed(remove, 1000);
            return;
        }
        ObjectAnimator animation = ObjectAnimator.ofInt(glow, "alpha", 80, 245, 130, 225, 0);
        animation.setDuration(1450);
        animation.addListener(new AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(Animator ignored) { remove.run(); }
        });
        animation.start();
    }
}

package biz.tujia.ime;

import android.graphics.Typeface;
import android.util.TypedValue;
import android.widget.TextView;

/** Shared type scale for controls in the setup activity, walkthrough and IME settings. */
enum SettingsText {
    TITLE(24, Typeface.DEFAULT_BOLD),
    SECTION(18, Typeface.DEFAULT_BOLD),
    OPTION(16, Typeface.DEFAULT),
    ACTION(16, Typeface.create("sans-serif-medium", Typeface.NORMAL)),
    NOTE(14, Typeface.DEFAULT);

    final int sp;
    private final Typeface face;

    SettingsText(int sp, Typeface face) {
        this.sp = sp;
        this.face = face;
    }

    void apply(TextView view) {
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        view.setTypeface(face);
        view.setLetterSpacing(0f);
    }
}

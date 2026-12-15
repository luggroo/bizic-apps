package biz.tujia.ime;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.text.Layout;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Positions the guide beside a live control, including when the control sticks to the top. */
final class GuidePopover extends ScrollView {
    private final FrameLayout viewport;
    private final ScrollView page;
    private final View tip;
    private final int gap, tipHeight;
    private final int[] location = new int[2];
    private final Rect visible = new Rect();
    private final Rect imeBounds = new Rect();
    private View anchor;
    private boolean preferBelow, keyboardTarget;
    private int availableHeight = Integer.MAX_VALUE;

    GuidePopover(FrameLayout viewport, ScrollView page, int fill) {
        super(viewport.getContext());
        this.viewport = viewport;
        this.page = page;
        float density = getResources().getDisplayMetrics().density;
        gap = Math.round(12 * density);
        tipHeight = Math.round(10 * density);
        setId(R.id.guide_panel);
        setFocusable(false);
        setElevation(8 * density);
        FrameLayout.LayoutParams size = new FrameLayout.LayoutParams(-1, -2);
        viewport.addView(this, size);
        tip = new Tip(getContext(), fill);
        tip.setId(R.id.guide_pointer);
        tip.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        tip.setElevation(getElevation() + 1);
        viewport.addView(tip, new FrameLayout.LayoutParams(2 * tipHeight, tipHeight));
        dismiss();
        // Pre-draw also observes scrolling, insets, translated sticky notices and font reflow.
        viewport.getViewTreeObserver().addOnPreDrawListener(() -> {
            if (getVisibility() == VISIBLE) position();
            return true;
        });
    }

    void pointAt(View target, boolean below, boolean inKeyboard) {
        anchor = target;
        preferBelow = below;
        keyboardTarget = inKeyboard;
        imeBounds.setEmpty();
        availableHeight = Integer.MAX_VALUE;
        scrollTo(0, 0);
        setVisibility(VISIBLE);
        tip.setVisibility(VISIBLE);
        requestLayout();
    }

    void keyboardTarget(Rect screenBounds) {
        if (keyboardTarget) {
            imeBounds.set(screenBounds);
            invalidate();
        }
    }

    void dismiss() {
        setVisibility(GONE);
        tip.setVisibility(GONE);
        reservePageBottom(0);
    }

    @Override protected void onMeasure(int widthSpec, int heightSpec) {
        int w = Math.min(MeasureSpec.getSize(widthSpec) - 2 * gap, 30 * gap);
        int h = Math.min(MeasureSpec.getSize(heightSpec) / 2, availableHeight);
        super.onMeasure(MeasureSpec.makeMeasureSpec(Math.max(1, w), MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(Math.max(1, h), MeasureSpec.AT_MOST));
    }

    private void position() {
        if (getWidth() == 0 || getHeight() == 0) return;
        viewport.getLocationOnScreen(location);
        int originX = location[0], originY = location[1];
        int height = viewport.getHeight();
        int x, top, bottom;
        if (keyboardTarget) {
            // The IME owns a separate window. Put the tip at its near edge and align it
            // with the highlighted key or panel without covering the keyboard or the editor.
            x = imeBounds.isEmpty() ? viewport.getWidth() / 2 : imeBounds.centerX() - originX;
            top = bottom = height;
        } else {
            anchor.getLocationOnScreen(location);
            if (!anchor.getLocalVisibleRect(visible)) visible.set(0, 0, anchor.getWidth(), anchor.getHeight());
            top = clamp(location[1] - originY + visible.top, 0, height);
            bottom = clamp(location[1] - originY + visible.bottom, 0, height);
            x = location[0] - originX + visible.centerX();
            if (anchor instanceof android.widget.Button) {
                TextView label = (TextView) anchor;
                Layout layout = label.getLayout();
                if (layout != null && layout.getLineCount() > 0)
                    x = location[0] - originX + label.getCompoundPaddingLeft()
                            + Math.round((layout.getLineLeft(0) + layout.getLineRight(0)) / 2);
            }
        }
        int above = top - tipHeight - gap, below = height - bottom - tipHeight - gap;
        int desired = Math.min(height / 2, getChildAt(0).getHeight());
        boolean placeBelow = !keyboardTarget && (preferBelow ? below >= desired || below >= above
                : above < desired && below > above);
        int limit = Math.max(1, placeBelow ? below : above);
        if (limit != availableHeight) {
            availableHeight = limit;
            if (getHeight() > limit || getHeight() < Math.min(limit, desired)) requestLayout();
        }
        int left = clamp(x - getWidth() / 2, gap, viewport.getWidth() - getWidth() - gap);
        int y = placeBelow ? bottom + tipHeight : top - tipHeight - getHeight();
        setTranslationX(left);
        setTranslationY(y);
        tip.setRotation(placeBelow ? 0f : 180f);
        tip.setTranslationX(clamp(x - tipHeight, left + gap, left + getWidth() - 2 * tipHeight - gap));
        tip.setTranslationY(placeBelow ? y - tipHeight : y + getHeight());
        reservePageBottom(keyboardTarget ? getHeight() + tipHeight + gap : 0);
    }

    private void reservePageBottom(int pixels) {
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) page.getLayoutParams();
        if (lp.bottomMargin == pixels) return;
        lp.bottomMargin = pixels;
        page.setLayoutParams(lp);
    }

    private static int clamp(int n, int min, int max) {
        return Math.max(min, Math.min(max, n));
    }

    private static final class Tip extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path shape = new Path();
        Tip(Context context, int color) { super(context); paint.setColor(color); }
        @Override protected void onSizeChanged(int w, int h, int oldW, int oldH) {
            shape.reset();
            shape.moveTo(0, h);
            shape.lineTo(w / 2f, 0);
            shape.lineTo(w, h);
            shape.close();
        }
        @Override protected void onDraw(Canvas canvas) { canvas.drawPath(shape, paint); }
    }
}

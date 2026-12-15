package biz.tujia.ime;

import android.content.Context;

final class ContentChannel {
    static ContentAssets assets(Context context) { return context.getAssets()::open; }
    static void accepted(Context context) {}
    static void start(Context context) {}
}

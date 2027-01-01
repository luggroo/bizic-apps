package biz.tujia.ime;

import android.content.Context;

final class ContentChannel {
    static ContentAssets assets(Context context) { return context.getAssets()::open; }
    static android.content.res.AssetFileDescriptor lexicon(Context context) throws java.io.IOException {
        return BundledLexicon.open(context);
    }
    static boolean repairBundledLexicon(Context context) throws java.io.IOException {
        BundledLexicon.repair(context);
        return true;
    }
    static void accepted(Context context) {}
    static void start(Context context) {}
}

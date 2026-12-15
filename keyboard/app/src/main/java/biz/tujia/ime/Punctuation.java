package biz.tujia.ime;

/** The first two entries are also the keys beside the space bar. */
final class Punctuation {
    static final String HAN = "，。：；？！（）";
    static final String LATIN = ",.:;?!()";

    static boolean paired(char mark) {
        return HAN.indexOf(mark) >= 0 || LATIN.indexOf(mark) >= 0;
    }

    static char alternate(char mark) {
        int i = HAN.indexOf(mark);
        return i >= 0 ? LATIN.charAt(i) : HAN.charAt(LATIN.indexOf(mark));
    }

    static boolean spaced(char mark) {
        return ",.:;?!".indexOf(mark) >= 0;
    }

    static boolean closes(char mark) {
        return paired(mark) && mark != '(' && mark != '（';
    }

    static boolean needsSpace(CharSequence right) {
        if (right == null || right.length() == 0) return true;
        char next = right.charAt(0);
        return !Character.isWhitespace(next) && !Character.isSpaceChar(next) && !closes(next);
    }
}

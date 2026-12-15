package biz.tujia.ime;

public final class PunctuationTest {
    public static void main(String[] args) {
        check(Punctuation.HAN.equals("，。：；？！（）"));
        check(Punctuation.LATIN.equals(",.:;?!()"));
        for (int i = 0; i < Punctuation.HAN.length(); i++) {
            char han = Punctuation.HAN.charAt(i), latin = Punctuation.LATIN.charAt(i);
            check(Punctuation.paired(han) && Punctuation.paired(latin));
            check(Punctuation.alternate(han) == latin && Punctuation.alternate(latin) == han);
            check(!Punctuation.spaced(han) && Punctuation.spaced(latin) == (i < 6));
        }
        for (String next : new String[]{" ", "\u00a0", "\n", "。", "!", ")", "）"})
            check(!Punctuation.needsSpace(next));
        for (String next : new String[]{null, "", "m", "字", "("}) check(Punctuation.needsSpace(next));
        check(!Punctuation.paired('-') && !Punctuation.spaced('/'));
        System.out.println("Punctuation pairs and automatic spacing passed");
    }

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError("Unexpected punctuation policy");
    }
}

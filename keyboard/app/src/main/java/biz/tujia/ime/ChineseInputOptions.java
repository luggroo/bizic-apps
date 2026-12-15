package biz.tujia.ime;

/** Independently selected Chinese pronunciations and optional Mandarin fuzzy pairs. */
final class ChineseInputOptions {
    final boolean mandarin, southwestern;
    final int fuzzyRules;
    private final int[] pairs;

    ChineseInputOptions(boolean mandarin, boolean southwestern, int fuzzyRules, int[] pairs) {
        this.mandarin = mandarin;
        this.southwestern = southwestern;
        this.pairs = pairs.clone();
        int rules = fuzzyRules & 255;
        // Preserve previously selected rules when multiple bits share one checkbox.
        for (int pair : pairs) if ((pair & (pair - 1)) != 0 && (rules & pair) != 0) rules |= pair;
        this.fuzzyRules = rules;
    }

    static ChineseInputOptions fromLegacy(String mode, int savedRules, ChineseInputOptions defaults) {
        if ("MANDARIN".equals(mode)) return new ChineseInputOptions(true, false, 0, defaults.pairs);
        if ("FUZZY".equals(mode)) return new ChineseInputOptions(true, false, savedRules, defaults.pairs);
        if ("SOUTHWESTERN".equals(mode)) return new ChineseInputOptions(false, true, 0, defaults.pairs);
        return defaults;
    }

    ChineseInputOptions withMandarin(boolean enabled) {
        return new ChineseInputOptions(enabled, southwestern, fuzzyRules, pairs);
    }

    ChineseInputOptions withSouthwestern(boolean enabled) {
        return new ChineseInputOptions(mandarin, enabled, fuzzyRules, pairs);
    }

    ChineseInputOptions withFuzzyRule(int rule, boolean enabled) {
        return new ChineseInputOptions(mandarin, southwestern,
                enabled ? fuzzyRules | rule : fuzzyRules & ~rule, pairs);
    }

    boolean hasPronunciation() { return mandarin || southwestern; }

    int flags() {
        return (southwestern ? CandidateEngine.CHINESE_SOUTHWESTERN : 0)
                | (mandarin ? CandidateEngine.CHINESE_FUZZY | fuzzyRules : CandidateEngine.CHINESE_NO_MANDARIN);
    }
}

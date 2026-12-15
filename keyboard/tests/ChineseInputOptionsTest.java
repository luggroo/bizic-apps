package biz.tujia.ime;

import java.io.SequenceInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

/** Check legacy migration and the actual native lookup flags used by Android. */
public final class ChineseInputOptionsTest {
    private static final int RETROFLEX = 14;
    private static final int[] PAIRS = {1, RETROFLEX, 16, 32, 64, 128};
    private static void check(boolean pass, String message) {
        if (!pass) throw new AssertionError(message);
    }

    private static boolean meal(CandidateEngine engine, ChineseInputOptions options, String input) {
        if (!options.hasPronunciation()) return false;
        return engine.reverseChinese(input, CandidateEngine.Mode.PINYIN, CandidateEngine.Orthography.DIACRITIC,
                "", false, options.flags()).stream().anyMatch(c -> c.shortMeaning.equals("吃饭"));
    }

    public static void main(String[] args) throws Exception {
        ChineseInputOptions defaults = new ChineseInputOptions(true, true, 255, PAIRS);
        ChineseInputOptions fresh = ChineseInputOptions.fromLegacy(null, 1, defaults);
        check(fresh.mandarin && fresh.southwestern && fresh.fuzzyRules == 255, "Fresh defaults enable every fuzzy pair");
        ChineseInputOptions oldMandarin = ChineseInputOptions.fromLegacy("MANDARIN", 1, defaults);
        check(oldMandarin.mandarin && !oldMandarin.southwestern && oldMandarin.fuzzyRules == 0,
                "Legacy Mandarin did not enable the previously inactive fuzzy mask");
        ChineseInputOptions oldFuzzy = ChineseInputOptions.fromLegacy("FUZZY", 1 | (1 << 2), defaults);
        check(oldFuzzy.mandarin && !oldFuzzy.southwestern && oldFuzzy.fuzzyRules == (1 | RETROFLEX),
                "Legacy fuzzy pairs remain enabled when the retroflex pairs are grouped");
        ChineseInputOptions oldSouthwestern = ChineseInputOptions.fromLegacy("SOUTHWESTERN", 1, defaults);
        check(!oldSouthwestern.mandarin && oldSouthwestern.southwestern && oldSouthwestern.fuzzyRules == 0,
                "Legacy regional choice remains selected without activating fuzzy pairs");
        ChineseInputOptions toggled = new ChineseInputOptions(true, true, 1, PAIRS).withMandarin(false);
        check(toggled.fuzzyRules == 1 && (toggled.flags() & 1) == 0,
                "Disabled Mandarin retains its fuzzy choices without applying them");
        check((toggled.withMandarin(true).flags() & 1) != 0, "Re-enabling Mandarin restores its fuzzy choices");
        ChineseInputOptions grouped = fresh.withFuzzyRule(RETROFLEX, true).withFuzzyRule(RETROFLEX, false);
        check((grouped.fuzzyRules & RETROFLEX) == 0, "The grouped checkbox clears all three pairs");

        Path asset = Paths.get(args[0]);
        try (CandidateEngine engine = new CandidateEngine(new SequenceInputStream(Files.newInputStream(asset),
                     Files.newInputStream(asset.resolveSibling("northern-words.tsv"))),
                     Files.newInputStream(asset.resolveSibling("ngrams.tsv")), null, null, null,
                     Files.newInputStream(Paths.get("app/src/main/assets/handwriting-ipa.tsv")), null,
                     Files.newInputStream(asset.resolveSibling("gloss-pinyin.tsv")))) {
            check(meal(engine, fresh, "chifan") && meal(engine, fresh, "qihuan"), "Both pronunciations work together");
            ChineseInputOptions mandarinOnly = new ChineseInputOptions(true, false, 0, PAIRS);
            check(meal(engine, mandarinOnly, "chifan") && !meal(engine, mandarinOnly, "qihuan"),
                    "Mandarin can be enabled independently");
            ChineseInputOptions southwesternOnly = fresh.withMandarin(false);
            check(!meal(engine, southwesternOnly, "chifan") && meal(engine, southwesternOnly, "qihuan"),
                    "Southwestern Mandarin can be enabled independently");
            check(!meal(engine, mandarinOnly, "chihuan") && meal(engine, mandarinOnly.withFuzzyRule(1, true), "chihuan"),
                    "f / hu changes the real candidates only when enabled");
            check(meal(engine, mandarinOnly.withFuzzyRule(1, true)
                    .withFuzzyRule(RETROFLEX, true), "cihuan"),
                    "Multiple checked fuzzy pairs work in one phrase");
            List<CandidateEngine.Candidate> diverse = CandidateEngine.diversifyChineseMeanings(
                    engine.reverseChinese("ga", CandidateEngine.Mode.HAN, CandidateEngine.Orthography.YE,
                            "", false, fresh.flags()));
            check(diverse.size() >= 3 && diverse.get(0).shortMeaning.equals("夹")
                    && diverse.get(1).shortMeaning.equals("嫁") && diverse.get(2).shortMeaning.equals("肉")
                    && diverse.get(2).text.equals("石"),
                    "One candidate per Chinese sense appears before repeated 夹 entries");
            check(!fresh.withMandarin(false).withSouthwestern(false).hasPronunciation(),
                    "Turning both pronunciations off skips typed Chinese lookup");
        }
        System.out.println("Android Chinese input migration and pronunciation choices passed");
    }
}

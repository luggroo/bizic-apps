package biz.tujia.ime;

import biz.tujia.ime.CandidateEngine.Candidate;
import biz.tujia.ime.CandidateEngine.Mode;
import biz.tujia.ime.CandidateEngine.Orthography;
import java.io.SequenceInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;

/** Exercise the actual debug switch and the same candidate route used by the IME. */
public final class SessionBridgeTest {
    private static void check(boolean pass, String message) {
        if (!pass) throw new AssertionError(message);
    }

    private static Candidate find(List<Candidate> rows, String text, String id) {
        return rows.stream().filter(c -> c.text.equals(text) && c.lexemeIds.equals(id))
            .findFirst().orElseThrow(() -> new AssertionError(text + " missing for " + id));
    }

    // Host-only timing. This includes completion, native lookup and JNI marshalling,
    // excluding Android's editor, preference reads, layout and frame scheduling.
    private static void benchmark(CandidateEngine engine, ChineseInputOptions options) {
        String[] input = {"ngaf", "ga", "gaf", "gaf-bo-la", "chifan", "chirou", "chidongxi",
                "gahu", "mairou", "xiexin", "ngafyer", "qihuan", "bifzixkar", "bánrīcāi"};
        int keys = Arrays.stream(input).mapToInt(String::length).sum();
        long[] ns = new long[10 * keys];
        int n = 0;
        for (int pass = -3; pass < 10; pass++) for (String word : input) for (int i = 1; i <= word.length(); i++) {
            String prefix = word.substring(0, i);
            long start = System.nanoTime();
            engine.spellingCompletions(prefix, "w309", Mode.PINYIN, Orthography.DIACRITIC);
            engine.typingMatches(prefix, Mode.PINYIN, Orthography.DIACRITIC, "w309", options);
            if (pass >= 0) ns[n++] = System.nanoTime() - start;
        }
        Arrays.sort(ns);
        System.out.printf("Host JNI session=%s n=%d P50=%dns P95=%dns P99=%dns%n",
                NativeCore.SESSION, n, ns[(n+1)/2-1], ns[(95*n+99)/100-1], ns[(99*n+99)/100-1]);
    }

    public static void main(String[] args) throws Exception {
        Path dir = Paths.get(args[0]);
        boolean enabled = "1".equals(args[1]);
        check(NativeCore.SESSION == enabled, "JNI build switch did not take effect");
        ChineseInputOptions mandarin = new ChineseInputOptions(true, false, 0, new int[0]);
        Orthography marked = Orthography.DIACRITIC;
        try (CandidateEngine engine = new CandidateEngine(new SequenceInputStream(
                    Files.newInputStream(dir.resolve("words.tsv")), Files.newInputStream(dir.resolve("northern-words.tsv"))),
                    Files.newInputStream(dir.resolve("ngrams.tsv")), null, null,
                    Files.newInputStream(dir.resolve("handwriting-readings.tsv")), null, null,
                    Files.newInputStream(args.length > 2 ? Paths.get(args[2]) : dir.resolve("gloss-pinyin.tsv")))) {
            if (Boolean.getBoolean("bizic.benchmark")) {
                benchmark(engine, mandarin);
                return;
            }
            // The legacy spelling card merges several senses of gaf, including
            // non-verbs. Its surface cannot be used to infer an arbitrary ID.
            Candidate eat = engine.typingMatches("gaf", Mode.PINYIN, Orthography.YE, "w309", null)
                    .stream().filter(c -> c.text.equals("gaf")).findFirst().get();
            check((eat.session != null) == enabled, "Legacy build must not invoke the session");
            Candidate extended = engine.handwrittenWordsAndExtensions("𠀀前波粒").stream()
                    .filter(c -> c.text.equals("波立垄")).findFirst().get();
            check(extended.consumed == 2 && extended.handPrefixLength == 2, "Handwriting edit boundary");
            check(engine.handwrittenWords("前˻阿", Mode.HAN, marked).isEmpty(), "Caret inside joined Han");
            List<Candidate> reverseOff = engine.typingMatches("chirou", Mode.PINYIN, marked, "", null);
            check(reverseOff.stream().noneMatch(c -> c.chineseReverse), "Reverse disabled");
            if (enabled) {
                check(eat.session.history.equals("w309"), "Spelling has the same history as reverse lookup");
                Candidate predicted = find(engine.nextWords("w2548", Mode.HAN, Orthography.YE), "架", "w684");
                check(predicted.session.history.equals("w2548") && predicted.session.start == 0
                        && predicted.session.end == 0, "Prediction context is not editable text");
                Candidate ov = find(engine.typingMatches("chirou", Mode.PINYIN, marked, "w309", mandarin),
                        "sǐ gá", "w2059 w684");
                check(ov.session.composed && ov.session.history.equals("w309") && ov.consumed == 6,
                        "Ordered OV source IDs and caller-supplied history");
                check(ov.session.pos.equals("vt.") && ov.session.dialect.equals("north")
                        && ov.session.fixedTone.equals("f"), "Preserve POS, dialect and final tone");
                check(!ov.session.source.isEmpty() && !ov.session.rankReason.isEmpty()
                        && !ov.meaning.contains("w2059"), "Source and rank stay separate from the gloss");
                check(extended.session.start == 3 && extended.session.end == 5
                        && extended.appendSuffix().session == extended.session, "Original UTF-16 range survives projection");
                check(engine.typingMatches("chirou", Mode.PINYIN, marked, "",
                        mandarin.withMandarin(false).withSouthwestern(true)).stream()
                        .noneMatch(c -> c.lexemeIds.equals("w2059 w684")), "Do not re-enable Mandarin via OV");
                Candidate alias = find(engine.typingMatches("chidongxi", Mode.PINYIN, marked, "", mandarin),
                        "yě gá", "han-tujia-85-f8914bb80cee28");
                check(!alias.session.composed && alias.session.history.isEmpty()
                        && alias.session.verbHost.equals("w684") && alias.session.nextEndings.length > 0,
                        "Alias retains one dictionary ID and no previous editor history");
                check(ov.session.verbHost.equals("w684") && ov.session.nextEndings.length > 0,
                        "Verb host and available endings are determined by the final object-verb ID");
            }
        }
        System.out.println("Android JNI bridge passed (session=" + enabled + ")");
    }
}

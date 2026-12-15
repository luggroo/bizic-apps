package biz.tujia.ime;

/** The output forms of dictionary entry xu213-1-3, available before the keyboard loads its dictionary. */
enum OutputForm {
    YE("叶氏拼音", "bifzixkar", CandidateEngine.Orthography.YE),
    MARKED("调号拼音", "bízīkǎ", CandidateEngine.Orthography.DIACRITIC),
    HAN("汉字谐音", "秘兹佧", null),
    IPA("音标", "pi³⁵tsɿ⁵⁵kʰa²¹", CandidateEngine.Orthography.IPA);

    final String name, example;
    final CandidateEngine.Orthography spelling;

    OutputForm(String name, String example, CandidateEngine.Orthography spelling) {
        this.name = name;
        this.example = example;
        this.spelling = spelling;
    }

    static OutputForm current(boolean han, CandidateEngine.Orthography spelling) {
        if (!han && spelling == CandidateEngine.Orthography.IPA) return IPA;
        return han ? HAN : spelling == CandidateEngine.Orthography.DIACRITIC ? MARKED : YE;
    }
}

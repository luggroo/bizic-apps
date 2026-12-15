// Replacement driver for the heap probe's optional replay entry point.
// A separate process keeps these queries out of the heap accounting.
#include <iomanip>
#include <iostream>

static int replayMain(int, char** argv) {
    using namespace tujia;
#ifdef BIZIC_PACKED
    Lexicon dict(mapIndex((std::string(argv[1]) + "/bizic.idx").c_str()));
#else
    auto read = [&](const std::string& name) {
        std::ifstream file(std::string(argv[1]) + "/" + name + ".tsv");
        if (!file) throw std::runtime_error(name);
        return std::string(std::istreambuf_iterator<char>(file), {});
    };
    Lexicon dict(read("words") + read("northern-words"), read("ngrams"),
                 read("syllable_bigrams"), read("syllable_senses"), {}, read("gloss-pinyin"));
#endif
    std::string key;
    while (std::getline(std::cin, key)) {
        for (int mode = 0; mode < 3; ++mode) {
            auto hits = dict.spellingCompletions(key, "w1585 w2548",
                mode == 2 ? Mode::Han : Mode::Pinyin,
                mode == 1 ? Orthography::Diacritic : Orthography::Ye);
            std::cout << std::quoted(key) << '\t' << mode << '\t' << hits.size();
            for (const auto& c : hits) {
                std::cout << '\t' << std::quoted(c.text) << ' ' << std::quoted(c.meaning)
                          << ' ' << c.consumed << ' ' << std::quoted(c.shortMeaning)
                          << ' ' << int(c.kind) << ' ' << c.syllableOnly
                          << ' ' << std::quoted(c.lexemeIds) << ' ' << std::quoted(c.lastSyllable)
                          << ' ' << c.plainHanLoan << ' ' << std::quoted(c.hanSenseId)
                          << ' ' << c.handPrefixLength << ' ' << c.exactHandCompletion
                          << ' ' << c.chineseReverse;
                for (int offset : c.joinedHanRanges) std::cout << ' ' << offset;
            }
            std::cout << '\n';
        }
    }
    return 0;
}

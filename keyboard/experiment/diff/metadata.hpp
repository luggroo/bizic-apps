#pragma once
#include <iomanip>

// Replay APIs outside the Rime editor contract. For a moved caret the old
// caller supplies the exact substring before it. The new one supplies the
// full buffer and UTF-16 offset. Do not use a display string as an ID.
static void metadata(const tujia::Lexicon& dict, std::ostream& out) {
    using namespace tujia;
#ifdef LEGACY
    enum class Intent { Lookup, Reverse, Handwritten, NextGlyph, Next, Completion, Syllable };
#endif
    auto test = [&](const char* name, Intent action, std::string input, Mode mode,
                    std::string history = "", uint32_t flags = 0, bool hand = false, int caret = -1) {
#ifdef LEGACY
        std::vector<Candidate> hits;
        auto style = Orthography::Ye;
        switch (action) {
        case Intent::Lookup: hits = dict.lookup(input, mode, style); break;
        case Intent::Reverse: hits = dict.reverseChinese(input, mode, style, history, hand, flags); break;
        case Intent::Handwritten: hits = dict.handwrittenWords(input, mode, style, true); break;
        case Intent::NextGlyph: hits = dict.nextHandwrittenGlyphs(input); break;
        case Intent::Next: hits = dict.nextWords(history, mode, style); break;
        case Intent::Completion: hits = dict.spellingCompletions(input, history, mode, style); break;
        case Intent::Syllable: hits = dict.nextSyllables(input, mode, style); break;
        }
#else
        Session session(dict);
        session.reset(history);
        Request r;
        r.intent = action;
        r.input = caret < 0 ? input : input + "gaf";
        r.mode = mode;
        r.output = Output::Ye;
        r.caret = caret;
        r.chineseInput = flags;
        r.handwritten = hand;
        auto hits = session.query(r);
        for (auto& c : hits) {
            if (c.history != history || c.end - c.start != c.consumed || c.start < 0 ||
                (caret >= 0 && c.end > caret))
                throw std::runtime_error(name);
        }
#endif
        out << name << '\t' << hits.size();
        for (auto& c : hits) {
            out << '\t' << std::quoted(c.text) << ' ' << std::quoted(c.meaning) << ' '
                << c.consumed << ' ' << std::quoted(c.shortMeaning) << ' ' << int(c.kind)
                << ' ' << c.syllableOnly << ' ' << std::quoted(c.lexemeIds) << ' '
                << std::quoted(c.lastSyllable) << ' ' << c.plainHanLoan << ' '
                << std::quoted(c.hanSenseId) << ' ' << c.handPrefixLength << ' '
                << c.exactHandCompletion << ' ' << c.chineseReverse;
            for (auto n : c.joinedHanRanges) out << ' ' << n;
        }
        out << '\n';
    };
    test("same-tone", Intent::Lookup, "gar", Mode::Han);
    test("loan", Intent::Lookup, "mav", Mode::Han);
    test("joined", Intent::Lookup, "enrgeir", Mode::Han);
    test("multi-id", Intent::Lookup, "ngafyergaf", Mode::Pinyin);
    test("moved", Intent::Lookup, "ngaf", Mode::Pinyin, "", 0, false, 4);
    test("combining", Intent::Lookup, "ba\u0301nri\u0304ca\u0304i", Mode::Han, "", 0, false, 11);
    test("invalid", Intent::Lookup, "\xed\xa0\x80", Mode::Han);
    test("southwestern", Intent::Reverse, "qihuan", Mode::Pinyin, "", ChineseSouthwestern | ChineseNoMandarin);
    test("fuzzy", Intent::Reverse, "cihuan", Mode::Pinyin, "", ChineseFHu | ChineseChC);
    test("reverse", Intent::Reverse, "chi", Mode::Pinyin, "w1585 w2548");
    test("replace", Intent::Reverse, "前吃", Mode::Han, "", 0, true, 2);
    test("extensions", Intent::Handwritten, "𠀀波立", Mode::Han, "", 0, false, 4);
    test("brackets", Intent::Handwritten, "前˻阿安˼", Mode::Han);
    test("incomplete", Intent::Handwritten, "前˻阿", Mode::Han);
    test("glyph", Intent::NextGlyph, "波立", Mode::Han);
    test("prefix", Intent::Completion, "banri", Mode::Han, "w1585");
    test("next", Intent::Next, "", Mode::Pinyin, "w1585 w2548");
    test("syllable", Intent::Syllable, "kar", Mode::Han);
}

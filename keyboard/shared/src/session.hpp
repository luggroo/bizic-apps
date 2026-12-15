#pragma once
#include "lexicon.hpp"
#include <unordered_map>

namespace tujia {

enum class Output { Ye, Marked, Ipa, DirectIpa };
enum class Intent { Mixed, Lookup, Reverse, Handwritten, Next, Completion, Syllable, IpaPrefix, NextGlyph };
struct Request {
    std::string input;
    Mode mode = Mode::Pinyin;
    Output output = Output::Marked;
    Intent intent = Intent::Mixed;
    uint32_t chineseInput = 0;
    bool handwritten = false; // reverse lookup at caret
    int caret = -1; // UTF-16 in input, -1 means end
    int dialects = 3; // IPA index: 1 north, 2 south
    bool includeExtensions = true;
    bool learn = false; // session-local, opt in
};

// Session candidates retain Candidate's ordered lexemeIds and editor boundaries.
struct Choice : Candidate {
    std::string history, source, pos, dialect, rankReason, verbHost, chain;
    std::string allowedTones, fixedTone, phraseGloss;
    std::vector<std::string> nextEndings;
    int start = 0, end = 0, rank = 0;
    bool composed = false, loan = false;
};

// One per input context. The immutable lexicon must outlive the session.
class Session {
public:
    explicit Session(const Lexicon& words);
    std::vector<Choice> query(const Request& request) const;
    void commit(const Choice& choice, bool learn = false);
    void reset(std::string history = {});
    const std::string& history() const { return history_; }
    void setIpa(const std::string& tsv);
    bool addPhrase(std::string key, std::string text);
private:
    const Lexicon& words_;
    std::string history_;
    std::unordered_map<std::string, int> counts_;
    std::unordered_map<std::string, std::vector<std::string>> phrases_;
    struct Ipa { int mask; std::string text, gloss, normalized; };
    std::vector<Ipa> ipa_;
};
} // namespace tujia

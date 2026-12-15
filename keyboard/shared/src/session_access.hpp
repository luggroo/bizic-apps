#pragma once
#include "lexicon.hpp"
#include <string_view>

namespace tujia {

// Internal view of the existing indices. Never resolve a selection by display text.
struct SessionAccess {
    struct Info {
        std::string_view ye, pos;
        bool verb = false, loan = false;
        uint64_t frequency = 0;
    };
    static Info info(const Lexicon&, const std::string& id);
    static Candidate compose(const Lexicon&, const std::string& ids, Mode, Orthography, int consumed);
    static std::vector<Candidate> exact(const Lexicon&, const std::string&, Mode, Orthography);
    static std::vector<Candidate> shortPrefix(const Lexicon&, const std::string& folded,
                                               Mode, Orthography, int consumed);
    static bool prefix(const std::string& raw, int& caret, std::string& input, std::string& folded);
    static bool rare(const std::string& han, std::u32string_view common);
};
} // namespace tujia

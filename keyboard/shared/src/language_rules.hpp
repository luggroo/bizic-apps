#pragma once
#include "language_rules_data.hpp"
#include <algorithm>
#include <iterator>
#include <string>
#include <vector>

namespace tujia::rules {

// The chain is a sequence of base names separated by '-', independent of
// the orthography used for display. The host decides when to show modals.
inline bool follows(std::string_view chain, std::string_view base) {
    if (chain.empty()) {
        for (const auto& e : endings) if (e.base == base) return true;
        return false;
    }
    const auto last = chain.substr(chain.rfind('-') + 1);
    for (auto terminal : detail::terminal) if (last == terminal) return false;
    for (const auto& e : endings) if (e.nominal && e.base == last) return false;
    for (auto link : detail::special) if (link.chain == chain && link.base == base) return true;
    for (const auto& e : endings) if (e.base == base) return e.nominal;
    return false;
}

inline std::string separator(std::string_view chain, std::string_view base) {
    for (auto link : detail::special)
        if (link.chain == chain && link.base == base) return std::string(link.separator);
    for (auto p : detail::separators) if (p.key == base) return std::string(p.value);
    return "-";
}

inline std::string gloss(std::string_view chain, const Ending& e) {
    for (auto link : detail::special)
        if (link.chain == chain && link.base == e.base) return std::string(link.gloss);
    return std::string(e.gloss);
}

inline std::string convertedChain(std::string_view word) {
    const auto pos = word.rfind('-');
    if (pos != word.npos) {
        for (auto p : detail::converted) if (word.substr(pos+1) == p.key) return std::string(p.value);
    }
    return {};
}

inline bool matchesPrefix(const Ending& e, std::string_view prefix) {
    if (e.base.substr(0, prefix.size()) == prefix || e.ye.substr(0, prefix.size()) == prefix) return true;
    if (e.modal) {
        for (auto p : detail::prefixes)
            if (p.key == e.base && p.value.substr(0, prefix.size()) == prefix) return true;
    }
    return false;
}

namespace detail {
// An x or r can start another syllable. Choose the shortest syllable that
// permits a complete reading to the right, respecting explicit boundaries.
template<class Emit>
bool segment(std::string_view ye, Emit emit) {
    if (ye.empty()) return false;
    std::vector<const Syllable*> next(ye.size(), nullptr);
    auto boundary = [](char c) { return c == ' ' || c == '-'; };
    for (size_t i = ye.size(); i-- > 0;) {
        if (boundary(ye[i])) continue;
        for (size_t n = 2; n <= maxSyllable && n <= ye.size() - i; ++n) {
            if (i+n < ye.size() && !next[i+n] && !boundary(ye[i+n])) continue;
            auto key = ye.substr(i, n);
            auto row = std::lower_bound(std::begin(syllables), std::end(syllables), key,
                [](const Syllable& row, std::string_view k) { return row.ye < k; });
            if (row != std::end(syllables) && row->ye == key) {
                next[i] = row;
                break;
            }
        }
    }
    for (size_t i = 0; i < ye.size();) {
        auto row = next[i];
        if (!row && !boundary(ye[i])) return false;
        emit(row, ye[i]);
        i += row ? std::string_view(row->ye).size() : 1;
    }
    return true;
}

inline std::string convert(std::string_view ye, bool ipa) {
    std::string result;
    bool known = segment(ye, [&](const Syllable* row, char c) {
        if (row) result += ipa ? row->ipa : row->marked;
        else if (ipa && c == '-') result += ipaSeparator;
        else result += c;
    });
    return known ? result : std::string{};
}
} // namespace detail

inline std::vector<std::string> splitYe(std::string_view ye) {
    std::vector<std::string> result;
    if (!detail::segment(ye, [&](const detail::Syllable* row, char) {
        if (row) result.emplace_back(row->ye);
    })) result.clear();
    return result;
}

inline std::string yeToIpa(std::string_view ye) { return detail::convert(ye, true); }
inline std::string yeToMarked(std::string_view ye) { return detail::convert(ye, false); }

namespace detail {
// Inputs have already passed the session UTF-8 decoder. Keep comparisons on
// complete scalars, including decomposed vowel marks and superscript digits.
inline std::string_view unit(std::string_view text) {
    if (text.empty()) return {};
    size_t n = 1;
    while (n < text.size() && (text[n] & 0xc0) == 0x80) ++n;
    return text.substr(0, n);
}

inline bool combining(std::string_view cp) {
    return cp.size() == 2 && cp >= "\u0300" && cp <= "\u036f";
}

inline bool isDigit(std::string_view cp) {
    return !cp.empty() && digits.find(cp) != digits.npos;
}
} // namespace detail

// Decompose only the reviewed IPA inventory. This is deliberately narrower
// than the general-purpose Unicode normalizer used for editor text.
inline std::string normalizedIpa(std::string_view text) {
    std::string result;
    result.reserve(text.size());
    while (!text.empty()) {
        auto cp = detail::unit(text);
        text.remove_prefix(cp.size());
        if (cp.size() == 1) {
            char c = cp[0];
            if (c >= 'A' && c <= 'Z') c += 'a' - 'A';
            if (c == 'g') result += "ɡ";
            else if (c != ' ') result += c;
        } else {
            if (cp == "’") cp = "'";
            for (auto p : detail::decomposition) {
                if (p.key == cp) { cp = p.value; break; }
            }
            result += cp;
        }
    }
    return result;
}

// Both arguments are normalized. A supplied tone must match. Omitted tones
// may stand between letters or before a hyphen. Southern h alternations only
// apply to entries tagged as southern. Rank exact, prefix, then relaxed nasal.
inline int ipaMatch(std::string_view prefix, std::string_view entry, int dialectMask) {
    if (prefix.empty()) return -1;
    if (prefix == entry) return 0;
    bool previousLetter = false;
    int rank = 1;
    while (!prefix.empty()) {
        auto p = detail::unit(prefix);
        prefix.remove_prefix(p.size());
        bool mark = detail::combining(p);
        bool letter = !detail::isDigit(p) && !mark && p != "-" && p != "'";
        auto e = detail::unit(entry);
        if (previousLetter && (letter || p == "-")) {
            while (detail::isDigit(e)) {
                entry.remove_prefix(e.size());
                e = detail::unit(entry);
            }
        }
        if (e.empty()) return -1;
        entry.remove_prefix(e.size());
        if (p != e) {
            if (!(dialectMask & 2)) return -1;
            if (e == detail::weak) {
                while (detail::combining(detail::unit(entry))) {
                    entry.remove_prefix(detail::unit(entry).size());
                }
            } else if (e != detail::voiceless) return -1;
            if (p == detail::voiced) {
                if (entry.empty() || detail::front.find(detail::unit(entry)) == detail::front.npos)
                    return -1;
            } else if (p != detail::voiceless) return -1;
        }
        if (!prefix.empty() && optionalNasal.find(p) != optionalNasal.npos &&
            detail::unit(entry) == "\u0303" && !detail::combining(detail::unit(prefix))) {
            entry.remove_prefix(detail::unit(entry).size());
            rank = 2;
        }
        if (!mark) previousLetter = letter;
    }
    return rank;
}

// Direct Rime mode handles physical ASCII keys. Replaying the remaining raw
// keys after Backspace also undoes an unfinished multi-key shortcut.
struct DirectOption { std::string text; std::string_view label; };
inline std::string directIpa(std::string_view input, std::vector<DirectOption>* menu = nullptr) {
    std::string keys, result;
    for (size_t i = 0; i < input.size(); ++i) {
        char c = input[i];
        if (c == ':' && i+1 < input.size() && input[i+1] >= '1' && input[i+1] <= '5') continue;
        if (c < 32 || c > 126) return {};
        keys += c;
    }
    std::vector<std::string_view> tokens;
    std::vector<size_t> vowels;
    std::vector<bool> nasal;
    std::string_view prefix;
    size_t split = 0;
    for (std::string_view rest = keys; !rest.empty();) {
        if (rest.front() == '~' || rest.front() == '|') {
            if (rest.front() == '~' && !vowels.empty()) {
                nasal[vowels.back()] = true;
                vowels.pop_back();
            }
            rest.remove_prefix(1);
            continue;
        }
        // Only complete token boundaries can start a suggestion. In "ng",
        // the "g" must never open the menu for a separate consonant.
        if (menu && prefix.empty() && rest.size() <= 3) {
            for (auto hint : detail::hints) if (hint.prefix == rest) {
                prefix = rest;
                split = tokens.size();
                break;
            }
        }
        auto symbol = rest.substr(0, 1);
        size_t consumed = 1;
        for (auto p : detail::codes) {
            if (rest.substr(0, p.key.size()) != p.key) continue;
            symbol = p.value;
            consumed = p.key.size();
            break;
        }
        if (detail::vowels.find(symbol) != detail::vowels.npos) vowels.push_back(tokens.size());
        tokens.push_back(symbol);
        nasal.push_back(false);
        rest.remove_prefix(consumed);
    }
    for (size_t i = 0; i < tokens.size(); ++i) {
        if (menu && !prefix.empty() && i == split) {
            for (auto hint : detail::hints) if (hint.prefix == prefix)
                menu->push_back({result + std::string(hint.symbol), hint.label});
        }
        result += tokens[i];
        if (nasal[i]) result += "\u0303";
    }
    return result;
}
} // namespace tujia::rules

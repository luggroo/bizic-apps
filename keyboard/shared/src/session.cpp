#include "session.hpp"
#include "session_access.hpp"
#include "session_index.hpp"
#include "language_rules.hpp"

#include <algorithm>
#include <sstream>
#include <unordered_set>

namespace tujia {
namespace {
using Choices = std::vector<Choice>;
using Access = SessionAccess;

std::string tail(const std::string& ids) {
    return ids.substr(ids.rfind(' ') + 1);
}

std::string context(const std::string& ids) {
    // Match the bounded local continuation window in Lexicon::predictedIds.
    size_t at = ids.size();
    for (int i = 0; i < 32; ++i) {
        if (!at || (at = ids.rfind(' ', at - 1)) == ids.npos) return ids;
    }
    return ids.substr(at + 1);
}

std::string keyOf(const Choice& c) {
    return c.lexemeIds + "\t" + c.chain + "\t" + c.text;
}

std::string tone(std::string_view syllable) {
    if (syllable.empty() || std::string_view("xfrv").find(syllable.back()) == syllable.npos) return {};
    return std::string(1, syllable.back());
}

void continuations(Choice& c) {
    c.nextEndings.clear();
    if (c.verbHost.empty() && c.chain.empty()) return;
    for (const auto& e : rules::endings) {
        if (!e.marked.empty() && rules::follows(c.chain, e.base))
            c.nextEndings.emplace_back(e.base);
    }
}

std::string dialect(int mask) {
    return mask == 1 ? "north" : mask == 2 ? "south" : "both";
}

// Handle explicit boundaries as well as the mobile 'zz' escape. Each step
// consumes a whole base or toned form, except the final prefix under edit.
void suffixes(Choices& out, const Choice& host, std::string_view prefix, Output output,
              int consumed, bool implicit = false) {
    const auto next = prefix.find('-');
    const auto part = prefix.substr(0, next);
    if (next != prefix.npos && part.empty()) return;
    for (const auto& e : rules::endings) {
        if (!rules::follows(host.chain, e.base)) continue;
        if (next != prefix.npos || implicit) {
            if (part != e.base && part != e.ye) continue;
        } else if (!rules::matchesPrefix(e, part)) continue;
        auto form = output == Output::Ye ? e.ye : output == Output::Ipa ? e.ipa : e.marked;
        if (form.empty()) continue;
        Choice c = host;
        const auto separator = rules::separator(host.chain, e.base);
        c.text += output == Output::Ipa && separator != " " ? rules::ipaSeparator : separator;
        c.text += form;
        c.chain += (host.chain.empty() ? "" : "-") + std::string(e.base);
        c.shortMeaning = rules::gloss(host.chain, e);
        if (!c.meaning.empty()) c.meaning += " · ";
        c.meaning += c.shortMeaning;
        c.source = "suffix";
        c.rankReason = "licensed-ending";
        c.lastSyllable = std::string(e.ye);
        auto parts = rules::splitYe(e.ye);
        if (!parts.empty()) c.lastSyllable = parts.back();
        c.fixedTone = e.fixed ? tone(e.ye) : "";
        c.allowedTones.clear();
        for (const auto& option : rules::endings)
            if (option.base == e.base) c.allowedTones += tone(option.ye);
        c.start = 0;
        c.end = c.consumed = consumed;
        if (next != prefix.npos) {
            suffixes(out, c, prefix.substr(next + 1), output, consumed);
        } else {
            continuations(c);
            out.push_back(std::move(c));
        }
    }
}

struct Lookup {
    const Lexicon& words;
    const Request& req;
    const std::string& history;
    std::string input, folded;
    int length;
    Orthography style;

    Lookup(const Lexicon& words, const Request& req, const std::string& history)
        : words(words), req(req), history(history), length(req.caret),
          style(req.output == Output::Marked ? Orthography::Diacritic : Orthography::Ye) {}

    Choice enrich(Candidate raw, std::string source, std::string reason) const {
        Choice c{};
        static_cast<Candidate&>(c) = std::move(raw);
        c.history = history;
        c.source = std::move(source);
        c.rankReason = std::move(reason);
        const bool atCaret = req.intent == Intent::Handwritten || req.handwritten || !c.consumed;
        c.end = atCaret ? length : c.consumed;
        c.start = c.end - c.consumed;
        if (!c.lexemeIds.empty()) {
            auto id = tail(c.lexemeIds);
            auto info = Access::info(words, id);
            if (info.verb) c.verbHost = id;
            c.pos = info.pos;
            c.loan = info.loan;
            c.dialect = "north";
            c.chain = rules::convertedChain(c.text);
            if (c.lastSyllable.empty()) {
                auto parts = rules::splitYe(info.ye);
                if (!parts.empty()) c.lastSyllable = parts.back();
            }
            continuations(c);
        }
        c.fixedTone = c.allowedTones = tone(c.lastSyllable);
        if (!c.chain.empty()) {
            const auto last = c.chain.substr(c.chain.rfind('-') + 1);
            c.allowedTones.clear();
            for (const auto& e : rules::endings) if (e.base == last) {
                c.allowedTones += tone(e.ye);
                if (!e.fixed) c.fixedTone.clear();
            }
        }
        if (req.output == Output::Ipa && req.mode == Mode::Pinyin)
            c.text = rules::yeToIpa(c.text);
        return c;
    }

    void append(Choices& out, std::vector<Candidate> raw, const std::string& source,
                const std::string& reason) const {
        for (auto& c : raw) {
            auto result = enrich(std::move(c), source, reason);
            if (!result.text.empty()) out.push_back(std::move(result));
        }
    }

    Choices reverse() const {
        Choices out;
        if (!(req.chineseInput & ChineseNoMandarin) || req.handwritten) {
            auto first = std::begin(index::phrases);
            if (!req.handwritten)
                first = std::lower_bound(first, std::end(index::phrases), folded,
                    [](const auto& p, const auto& key) { return p.code < key; });
            for (auto p = first; p != std::end(index::phrases); ++p) {
                if (!req.handwritten && p->code != folded) break;
                if (req.handwritten && (input.size() < p->label.size() ||
                    input.compare(input.size() - p->label.size(), p->label.size(), p->label) != 0)) continue;
                int consumed = length;
                if (req.handwritten) {
                    int units = -1;
                    std::string raw, normalized;
                    if (!Access::prefix(std::string(p->label), units, raw, normalized)) continue;
                    consumed = units;
                }
                auto raw = Access::compose(words, std::string(p->ids), req.mode, style, consumed);
                if (raw.text.empty()) continue; // a filtered-out source must stay filtered
                raw.chineseReverse = true;
                raw.shortMeaning = p->label;
                auto c = enrich(std::move(raw), std::string(p->origin), "ov");
                c.composed = p->origin == "composed";
                c.phraseGloss = p->label;
                if (!p->components.empty()) {
                    auto ids = std::string(p->components);
                    auto verb = tail(ids);
                    if (!Access::info(words, ids.substr(0, ids.find(' '))).ye.empty() &&
                        Access::info(words, verb).verb) {
                        c.verbHost = verb;
                        continuations(c);
                    }
                }
                if (!c.text.empty()) out.push_back(std::move(c));
            }
        }
        // The default physical-key schema uses standard Mandarin only.
        // Reverse-only clients retain their original fuzzy and regional flags.
        uint32_t flags = req.chineseInput;
        if (!flags && req.intent == Intent::Mixed) flags = ChineseCustom;
        const auto phraseCount = out.size();
        auto more = words.reverseChinese(input, req.mode, style, history, req.handwritten, flags);
        for (auto& candidate : more) {
            if (std::any_of(out.begin(), out.end(), [&](const auto& c) {
                return c.lexemeIds == candidate.lexemeIds && c.shortMeaning == candidate.shortMeaning
                       && c.consumed == candidate.consumed;
            })) continue;
            auto c = enrich(std::move(candidate), "reverse", "reading/context/frequency");
            if (!c.text.empty()) out.push_back(std::move(c));
        }
        // Mobile reverse lookup skips the mixed-menu ranker. Whole entries
        // in the projection precede guesses, so move only that final group.
        if (phraseCount && out[phraseCount - 1].composed && req.intent == Intent::Reverse && !req.handwritten) {
            auto end = out.begin() + phraseCount;
            auto guesses = std::find_if(out.begin(), end, [](const auto& c) { return c.composed; });
            std::rotate(guesses, end, out.end());
        }
        return out;
    }

    // Prefer a complete attested spelling over implicit suffix splitting.
    Choices roots() const {
        Choices out;
        append(out, Access::exact(words, input, req.mode, style), "dictionary", "spelling/frequency");
        auto other = reverse();
        // Do not let a weak, untoned interjection suppress a frequent
        // Chinese reading. Never displace an explicitly toned spelling.
        bool promote = !other.empty() && other.front().rankReason == "ov";
        if (!promote && !out.empty() && !other.empty() && tone(folded).empty()
            && folded.find_first_not_of("abcdefghijklmnopqrstuvwxyz") == std::string::npos) {
            const auto direct = Access::info(words, out.front().lexemeIds);
            const auto reverse = Access::info(words, other.front().lexemeIds);
            promote = reverse.frequency > direct.frequency + 60;
        }
        auto slot = promote ? out.begin() : out.end();
        out.insert(slot, std::make_move_iterator(other.begin()), std::make_move_iterator(other.end()));
        return out;
    }

    Choices mixed() const {
        auto key = folded;
        for (size_t i = 0; (i = key.find("zz", i)) != key.npos; ++i) key.replace(i, 2, "-");
        const size_t boundary = key.find('-');
        const bool canSuffix = req.mode == Mode::Pinyin && !req.handwritten;
        if (canSuffix && boundary != key.npos) {
            Choices forms;
            if (boundary == 0) {
                Choice empty{};
                empty.history = history;
                suffixes(forms, empty, key.substr(1), req.output, length);
            } else {
                Lookup stem(words, req, history);
                stem.length = -1;
                if (!Access::prefix(key.substr(0, boundary), stem.length, stem.input, stem.folded)) return {};
                auto hits = stem.roots();
                const bool ov = !hits.empty() && !hits.front().phraseGloss.empty();
                for (const auto& c : hits) {
                    if (c.verbHost.empty() || (ov && c.phraseGloss.empty())) continue;
                    suffixes(forms, c, key.substr(boundary + 1), req.output, length);
                    if (!ov && !forms.empty()) break;
                }
            }
            if (!forms.empty()) return forms;
        }
        auto out = roots();
        if (!out.empty() && out.front().rankReason == "ov") return out;
        const bool toned = !out.empty() && !tone(folded).empty() &&
            Access::info(words, tail(out.front().lexemeIds)).ye == folded;
        if (canSuffix && !toned && boundary == key.npos) {
            for (const auto& e : rules::endings) {
                if (e.marked.empty() || key.size() < e.base.size() + 2 ||
                    key.compare(key.size() - e.base.size(), e.base.size(), e.base) != 0) continue;
                Lookup stem(words, req, history);
                stem.length = -1;
                if (!Access::prefix(key.substr(0, key.size() - e.base.size()), stem.length,
                                    stem.input, stem.folded)) continue;
                auto hits = stem.roots();
                if (hits.empty()) continue;
                Choices forms;
                const bool ov = !hits.front().phraseGloss.empty();
                for (const auto& c : hits) {
                    if (ov && c.phraseGloss.empty()) continue;
                    if (!c.verbHost.empty())
                        suffixes(forms, c, e.base, req.output, length, true);
                    if (!ov) break;
                }
                if (forms.empty()) continue;
                // Weak stems must not displace attested whole words on
                // an unmarked boundary. Explicit "-" still forces a split.
                auto whole = std::find_if(out.begin(), out.end(), [](const Choice& c) {
                    return c.source == "dictionary";
                });
                bool preferWhole = whole != out.end() &&
                    Access::info(words, whole->lexemeIds).frequency >=
                    Access::info(words, hits.front().lexemeIds).frequency;
                out.insert(preferWhole ? out.end() : out.begin(), forms.begin(), forms.end());
                break;
            }
        }
        if (canSuffix && toned && !out.front().verbHost.empty()) {
            Choices forms;
            suffixes(forms, out.front(), "", req.output, length);
            out.insert(out.end(), forms.begin(), forms.end());
        }
        if (out.empty() && boundary == key.npos) {
            // Preserve lexical segmentation of continuous input. Single-word
            // prefixes cannot claim or discard the rest of the Rime segment.
            std::vector<Candidate> pieces;
            // Do not turn arbitrary untoned input into a sequence of short
            // interjections. Use explicit tone or word boundaries as evidence.
            if (length >= 3 && (!tone(folded).empty() || folded.find(' ') != folded.npos ||
                                folded.find_first_not_of("abcdefghijklmnopqrstuvwxyz") != folded.npos)) {
                pieces = words.lookup(input, req.mode, Orthography::Ye);
                if (req.mode == Mode::Pinyin && std::none_of(pieces.begin(), pieces.end(), [&](const auto& c) {
                        return c.consumed == length && !c.lexemeIds.empty();
                    })) pieces = words.spellingOnSpace(input, Orthography::Ye);
            }
            for (auto& c : pieces) {
                if (c.consumed != length || c.kind == CandidateKind::Chinese || c.syllableOnly) continue;
                if (req.mode == Mode::Pinyin && style == Orthography::Diacritic && !c.lexemeIds.empty())
                    c = Access::compose(words, c.lexemeIds, req.mode, style, c.consumed);
                auto choice = enrich(std::move(c), "sequence", "segmentation");
                if (!choice.text.empty()) out.push_back(std::move(choice));
            }
            if (out.empty() && input.size() <= 6) {
                append(out, Access::shortPrefix(words, folded, req.mode, style, length),
                       "completion", "literal-prefix/frequency");
            }
        }
        return out;
    }
};
} // namespace

Session::Session(const Lexicon& words) : words_(words) {}
void Session::reset(std::string history) { history_ = context(history); }
void Session::commit(const Choice& c, bool learn) {
    if (learn && !c.lexemeIds.empty()) {
        const auto key = keyOf(c);
        if (counts_.size() < 4096 || counts_.count(key)) {
            int& count = counts_[key];
            if (count < 65535) ++count;
        }
    }
    if (c.lexemeIds.empty()) history_.clear();
    else history_ = context(history_.empty() ? c.lexemeIds : history_ + " " + c.lexemeIds);
}

bool Session::addPhrase(std::string key, std::string text) {
    if (key.empty() || key.size() > 128 || text.empty()) return false;
    std::string raw, folded;
    int units = -1;
    if (!Access::prefix(text, units, raw, folded)) return false;
    units = -1;
    if (!Access::prefix(key, units, raw, folded)) return false;
    auto& values = phrases_[folded];
    if (std::find(values.begin(), values.end(), text) == values.end()) values.push_back(std::move(text));
    return true;
}

void Session::setIpa(const std::string& tsv) {
    ipa_.clear();
    std::istringstream rows(tsv);
    std::string row;
    while (std::getline(rows, row)) {
        if (row.size() < 4 || row[0] < '1' || row[0] > '3' || row[1] != '\t') continue;
        auto tab = row.find('\t', 2);
        if (tab == row.npos) continue;
        auto form = row.substr(2, tab - 2);
        form.erase(std::remove(form.begin(), form.end(), ' '), form.end());
        ipa_.push_back({row[0] - '0', form, row.substr(tab + 1), rules::normalizedIpa(form)});
    }
}

std::vector<Choice> Session::query(const Request& r) const {
    Lookup q(words_, r, history_);
    if (r.mode < Mode::Pinyin || r.mode > Mode::Handwriting ||
        r.output < Output::Ye || r.output > Output::DirectIpa ||
        !Access::prefix(r.input, q.length, q.input, q.folded)) return {};
    Choices out;
    if (r.intent == Intent::IpaPrefix) {
        if (q.length > 64 || q.input.empty() || r.dialects < 1 || r.dialects > 3) return {};
        const auto prefix = rules::normalizedIpa(q.input);
        for (const auto& row : ipa_) {
            if (!(row.mask & r.dialects)) continue;
            int match = rules::ipaMatch(prefix, row.normalized, row.mask);
            if (match < 0) continue;
            Choice c{};
            c.rank = match;
            c.text = row.text;
            c.meaning = c.shortMeaning = row.gloss;
            c.dialect = dialect(row.mask);
            c.end = c.consumed = q.length;
            c.source = "ipa";
            c.history = history_;
            c.rankReason = match == 0 ? "exact" : match == 1 ? "prefix" : "optional-nasal";
            out.push_back(std::move(c));
        }
        std::stable_sort(out.begin(), out.end(), [](const auto& a, const auto& b) { return a.rank < b.rank; });
    } else if (r.output == Output::DirectIpa) {
        Choice c{};
        std::vector<rules::DirectOption> menu;
        c.text = rules::directIpa(q.input, &menu);
        if (c.text.empty()) return {};
        c.kind = CandidateKind::Literal;
        c.end = c.consumed = q.length;
        c.source = "keyboard";
        c.history = history_;
        c.rankReason = "literal";
        out.push_back(std::move(c));
        for (auto& option : menu) {
            if (option.text != out.front().text) {
                Choice alternative = out.front();
                alternative.text = std::move(option.text);
                alternative.rankReason = "shortcut";
                out.push_back(std::move(alternative));
            }
            out.back().meaning = out.back().shortMeaning = option.label;
        }
    } else switch (r.intent) {
        case Intent::Mixed:
            if (q.input.empty() || q.input.size() > 512) return {};
            out = q.mixed();
            break;
        case Intent::Lookup:
            q.append(out, words_.lookup(q.input, r.mode, q.style), "lookup", "legacy");
            break;
        case Intent::Reverse: out = q.reverse(); break;
        case Intent::Handwritten:
            q.append(out, words_.handwrittenWords(q.input, r.mode, q.style, r.includeExtensions),
                     "handwriting", "written-prefix");
            break;
        case Intent::NextGlyph:
            q.append(out, words_.nextHandwrittenGlyphs(q.input), "handwriting", "next-glyph");
            break;
        case Intent::Next:
            q.append(out, words_.nextWords(history_, r.mode, q.style), "prediction", "context");
            break;
        case Intent::Completion:
            q.append(out, words_.spellingCompletions(q.input, history_, r.mode, q.style),
                     "completion", "context/frequency");
            break;
        case Intent::Syllable:
            q.append(out, words_.nextSyllables(q.input, r.mode, q.style), "syllable", "context");
            break;
        default: return {};
    }

    if (r.intent == Intent::Mixed && r.output != Output::DirectIpa) {
        auto personal = phrases_.find(q.folded);
        if (personal != phrases_.end()) {
            for (const auto& text : personal->second) {
                Choice c{};
                c.text = text;
                c.history = history_;
                c.source = c.rankReason = "personal";
                c.kind = CandidateKind::Literal;
                c.end = c.consumed = q.length;
                out.push_back(std::move(c));
            }
        }
        std::unordered_map<std::string, int> senses;
        for (auto& c : out) {
            if (c.source == "personal") c.rank = -1;
            else if (c.composed) c.rank = 6; // Even an unrelated exact homophone precedes a guess.
            else if (c.rankReason == "ov") c.rank = 0;
            else if (Access::rare(c.text, {index::common, std::size(index::common) - 1})) { c.rank = 5; c.rankReason = "rare-han"; }
            // A loan tag describes origin, not spelling confidence. Keep
            // dictionary spellings in their exact/optional tone order.
            else if (c.loan && (r.mode != Mode::Pinyin || c.source != "dictionary")) {
                c.rank = 4;
                c.rankReason = "loan";
            }
            else if (c.source == "reverse" && senses[c.shortMeaning]++) {
                c.rank = 3;
                c.rankReason = "repeated-sense";
            } else c.rank = 2;
            if (r.learn) {
                auto found = counts_.find(keyOf(c));
                if (found != counts_.end()) {
                    c.rank = -1 - found->second;
                    c.rankReason = "learned";
                }
            }
        }
        std::stable_sort(out.begin(), out.end(), [](const auto& a, const auto& b) { return a.rank < b.rank; });
        // Keep every sense selectable, but show one of each spelling first.
        // Identity and history always travel on the selected Choice.
        std::unordered_set<std::string> forms;
        Choices repeated;
        size_t write = 0;
        for (size_t i = 0; i < out.size(); ++i) {
            if (forms.insert(out[i].text).second) {
                if (i != write) out[write] = std::move(out[i]);
                ++write;
            } else {
                out[i].rankReason = "alternate-sense";
                repeated.push_back(std::move(out[i]));
            }
        }
        out.resize(write);
        out.insert(out.end(), std::make_move_iterator(repeated.begin()), std::make_move_iterator(repeated.end()));
        // A repeated attested form still precedes an unlearned guess.
        if (std::any_of(out.begin(), out.end(), [](const auto& c) { return c.composed; }))
            std::stable_partition(out.begin(), out.end(), [](const auto& c) { return !c.composed || c.rank < 0; });
    }
    for (size_t i = 0; i < out.size(); ++i) out[i].rank = static_cast<int>(i);
    return out;
}
} // namespace tujia

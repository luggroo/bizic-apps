#include "tujia_core.h"
#include "edit.hpp"
#include "lexicon.hpp"
#include "strokes.hpp"

#include <cstdlib>
#include <cstring>
#include <limits>
#include <memory>
#include <utility>

struct TJIWords { tujia::Lexicon model; };
struct TJIPen { tujia::Strokes model; };
struct TJIChoices { std::vector<tujia::Candidate> items; };

TJIWords *tji_words_open(const uint8_t *data, size_t length) {
    return tji_words_open_with_ngrams(data, length, nullptr, 0);
}
TJIWords *tji_words_open_with_ngrams(const uint8_t *data, size_t length, const uint8_t *grams, size_t size) {
    return tji_words_open_full(data, length, grams, size, nullptr, 0);
}
TJIWords *tji_words_open_full(const uint8_t *data, size_t length, const uint8_t *grams, size_t size,
                              const uint8_t *sounds, size_t soundSize) {
    return tji_words_open_with_senses(data, length, grams, size, sounds, soundSize, nullptr, 0);
}
TJIWords *tji_words_open_with_senses(const uint8_t *data, size_t length, const uint8_t *grams, size_t size,
                                     const uint8_t *sounds, size_t soundSize, const uint8_t *senses, size_t senseSize) {
    return tji_words_open_with_readings(data, length, grams, size, sounds, soundSize, senses, senseSize, nullptr, 0);
}
TJIWords *tji_words_open_with_readings(const uint8_t *data, size_t length, const uint8_t *grams, size_t size,
                                       const uint8_t *sounds, size_t soundSize, const uint8_t *senses, size_t senseSize,
                                       const uint8_t *readings, size_t readingsSize) {
    return tji_words_open_with_glosses(data, length, grams, size, sounds, soundSize, senses, senseSize,
                                       readings, readingsSize, nullptr, 0);
}
TJIWords *tji_words_open_with_glosses(const uint8_t *data, size_t length, const uint8_t *grams, size_t size,
                                      const uint8_t *sounds, size_t soundSize, const uint8_t *senses, size_t senseSize,
                                      const uint8_t *readings, size_t readingsSize, const uint8_t *glosses, size_t glossSize) {
    if (!data || !length || (size && !grams) || (soundSize && !sounds) || (senseSize && !senses) ||
        (readingsSize && !readings) || (glossSize && !glosses)) return nullptr;
    try { return new TJIWords{tujia::Lexicon(std::string(reinterpret_cast<const char*>(data), length),
                                             size ? std::string(reinterpret_cast<const char*>(grams), size) : "",
                                             soundSize ? std::string(reinterpret_cast<const char*>(sounds), soundSize) : "",
                                             senseSize ? std::string(reinterpret_cast<const char*>(senses), senseSize) : "",
                                             readingsSize ? std::string(reinterpret_cast<const char*>(readings), readingsSize) : "",
                                             glossSize ? std::string(reinterpret_cast<const char*>(glosses), glossSize) : "")}; }
    catch (...) { return nullptr; }
}

TJIChoices *tji_reverse_chinese(const TJIWords *words, const char *input, int32_t mode,
                                int32_t orthography, const char *history, int32_t handwritten) {
    return tji_reverse_chinese_with_input(words, input, mode, orthography, history, handwritten, 0);
}

TJIChoices *tji_reverse_chinese_with_input(const TJIWords *words, const char *input, int32_t mode,
                                          int32_t orthography, const char *history, int32_t handwritten,
                                          uint32_t chinese_input) {
    if (!words || !input || !history || mode < TJI_PINYIN || mode > TJI_HANDWRITING ||
        orthography < TJI_YE || orthography > TJI_DIACRITIC) return nullptr;
    try { return new TJIChoices{words->model.reverseChinese(input, static_cast<tujia::Mode>(mode),
                                                            static_cast<tujia::Orthography>(orthography), history,
                                                            handwritten != 0, chinese_input)}; }
    catch (...) { return nullptr; }
}
void tji_words_close(TJIWords *words) { delete words; }

TJIChoices *tji_lookup(const TJIWords *words, const char *input, int32_t mode) {
    return tji_lookup_with_orthography(words, input, mode, TJI_YE);
}
TJIChoices *tji_lookup_with_orthography(const TJIWords *words, const char *input,
                                        int32_t mode, int32_t orthography) {
    if (!words || !input || mode < TJI_PINYIN || mode > TJI_HANDWRITING ||
        orthography < TJI_YE || orthography > TJI_DIACRITIC) return nullptr;
    try { return new TJIChoices{words->model.lookup(input, static_cast<tujia::Mode>(mode),
                                                    static_cast<tujia::Orthography>(orthography))}; }
    catch (...) { return nullptr; }
}

TJIChoices *tji_handwriting_suggestions(const TJIWords *words, const char *glyphs, int32_t mode, int32_t style) {
    if (!words || !glyphs) return nullptr;
    try { return new TJIChoices{words->model.handwritingSuggestions(glyphs, static_cast<tujia::Mode>(mode), static_cast<tujia::Orthography>(style))}; }
    catch (...) { return nullptr; }
}
TJIChoices *tji_handwritten_words(const TJIWords *words, const char *before, int32_t mode, int32_t style) {
    if (!words || !before) return nullptr;
    try { return new TJIChoices{words->model.handwrittenWords(before, static_cast<tujia::Mode>(mode), static_cast<tujia::Orthography>(style))}; }
    catch (...) { return nullptr; }
}
TJIChoices *tji_next_handwritten_glyphs(const TJIWords *words, const char *before) {
    if (!words || !before) return nullptr;
    try { return new TJIChoices{words->model.nextHandwrittenGlyphs(before)}; }
    catch (...) { return nullptr; }
}
int32_t tji_handwriting_context_length(const TJIWords *words) {
    return words ? words->model.handwritingContextLength() : 0;
}
int32_t tji_matches_spelling_prefix(const char *input, const char *ye, const char *marked) {
    if (!input || !ye || !marked) return 0;
    try { return tujia::matchesSpellingPrefix(input, ye, marked); }
    catch (...) { return 0; }
}
TJIChoices *tji_spelling_completions(const TJIWords *words, const char *prefix, const char *ids, int32_t mode, int32_t style) {
    if (!words || !prefix || !ids) return nullptr;
    try { return new TJIChoices{words->model.spellingCompletions(prefix, ids, static_cast<tujia::Mode>(mode),
                                                                 static_cast<tujia::Orthography>(style))}; }
    catch (...) { return nullptr; }
}
TJIChoices *tji_next_words(const TJIWords *words, const char *ids, int32_t mode, int32_t style) {
    if (!words || !ids) return nullptr;
    try { return new TJIChoices{words->model.nextWords(ids, static_cast<tujia::Mode>(mode), static_cast<tujia::Orthography>(style))}; }
    catch (...) { return nullptr; }
}
TJIChoices *tji_next_syllables(const TJIWords *words, const char *context, int32_t style) {
    return tji_next_syllables_for_mode(words, context, TJI_PINYIN, style);
}
TJIChoices *tji_next_syllables_for_mode(const TJIWords *words, const char *context, int32_t mode, int32_t style) {
    if (!words || !context) return nullptr;
    try { return new TJIChoices{words->model.nextSyllables(context, static_cast<tujia::Mode>(mode), static_cast<tujia::Orthography>(style))}; }
    catch (...) { return nullptr; }
}
int32_t tji_score_handwriting_prefix(const TJIWords *words, const char *glyphs) {
    if (!words || !glyphs) return 0;
    try { return words->model.scoreHandwritingPrefix(glyphs); } catch (...) { return 0; }
}

TJIPen *tji_pen_open(const uint8_t *data, size_t length) {
    if (!data || !length) return nullptr;
    try { return new TJIPen{tujia::Strokes(std::string(reinterpret_cast<const char*>(data), length))}; }
    catch (...) { return nullptr; }
}
void tji_pen_close(TJIPen *pen) { delete pen; }
size_t tji_glyph_count(const TJIPen *pen) { return pen ? static_cast<size_t>(pen->model.size()) : 0; }

static TJIChoices *recognizeImpl(const TJIPen *pen, const float *xy, size_t point_count,
                                 const size_t *ends, size_t count, int32_t limit, bool strongOnly) {
    if (!pen || (point_count && !xy) || (count && !ends) ||
        point_count > std::numeric_limits<size_t>::max() / 2) return nullptr;
    try {
        std::vector<std::vector<float>> strokes;
        size_t start = 0;
        for (size_t i = 0; i < count; ++i) {
            if (ends[i] <= start || ends[i] > point_count) return nullptr;
            strokes.emplace_back(xy + start * 2, xy + ends[i] * 2);
            start = ends[i];
        }
        if (start != point_count) return nullptr;
        auto result = std::make_unique<TJIChoices>();
        bool strong = false;
        auto found = pen->model.recognize(strokes, limit, strongOnly ? &strong : nullptr);
        if (!strongOnly || strong)
            for (auto& glyph : found) result->items.push_back({std::move(glyph), {}, 0});
        return result.release();
    } catch (...) { return nullptr; }
}

TJIChoices *tji_recognize(const TJIPen *pen, const float *xy, size_t point_count,
                         const size_t *ends, size_t count, int32_t limit) {
    return recognizeImpl(pen, xy, point_count, ends, count, limit, false);
}
TJIChoices *tji_recognize_strong(const TJIPen *pen, const float *xy, size_t point_count,
                                const size_t *ends, size_t count) {
    return recognizeImpl(pen, xy, point_count, ends, count, 1, true);
}

size_t tji_choices_count(const TJIChoices *r) { return r ? r->items.size() : 0; }
const char *tji_choice_text(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].text.c_str() : nullptr;
}
const char *tji_choice_meaning(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].meaning.c_str() : nullptr;
}
const char *tji_choice_short_meaning(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].shortMeaning.c_str() : nullptr;
}
const char *tji_choice_lexeme_ids(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].lexemeIds.c_str() : nullptr;
}
const char *tji_choice_han_sense_id(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].hanSenseId.c_str() : nullptr;
}
const char *tji_choice_last_syllable(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].lastSyllable.c_str() : nullptr;
}
int32_t tji_choice_plain_han_loan(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() && r->items[i].plainHanLoan;
}
int32_t tji_choice_is_syllable(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() && r->items[i].syllableOnly;
}
int32_t tji_choice_kind(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? static_cast<int32_t>(r->items[i].kind) : -1;
}
int32_t tji_choice_consumed_utf16(const TJIChoices *r, size_t i) {
    return r && i < r->items.size() ? r->items[i].consumed : 0;
}
const int32_t *tji_choice_joined_han_ranges(const TJIChoices *r, size_t i, size_t *count) {
    if (!count) return nullptr;
    *count = 0;
    if (!r || i >= r->items.size()) return nullptr;
    const auto& ranges = r->items[i].joinedHanRanges;
    *count = ranges.size();
    return ranges.empty() ? nullptr : ranges.data();
}
void tji_choices_close(TJIChoices *choices) { delete choices; }

static char *copyText(const std::string& in) {
    char *out = static_cast<char*>(std::malloc(in.size() + 1));
    if (out) std::memcpy(out, in.c_str(), in.size() + 1);
    return out;
}
char *tji_suffix_after_choice(const char *draft, int32_t consumed) {
    if (!draft) return nullptr;
    try { return copyText(tujia::suffixAfterChoice(draft, consumed)); }
    catch (...) { return nullptr; }
}
char *tji_space_word(const char *text, uint16_t before, uint16_t after) {
    if (!text) return nullptr;
    try { return copyText(tujia::spaceWord(text, before, after)); }
    catch (...) { return nullptr; }
}
void tji_text_free(char *value) { std::free(value); }

#ifdef BIZIC_SESSION_BRIDGE
#include "tujia_session.h"
#include "session.hpp"

struct TJISession {
    tujia::Session model;
    std::vector<tujia::Choice> menu;
    std::string json;
    bool learn = false;
};

// One UTF-8 snapshot for Swift Decodable and JS. Keep native choices for
// commit, even when two rendered forms or glosses are identical.
static void appendJson(std::string& out, const std::string& value) {
    constexpr char hex[] = "0123456789abcdef";
    out += '"';
    for (unsigned char c : value) {
        if (c < 32) {
            out += "\\u00";
            out += hex[c >> 4];
            out += hex[c & 15];
        } else {
            if (c == '"' || c == '\\') out += '\\';
            out += static_cast<char>(c);
        }
    }
    out += '"';
}
static void appendJson(std::string& out, int value) { out += std::to_string(value); }
static void appendJson(std::string& out, bool value) { out += value ? "true" : "false"; }
template<typename T>
static void appendJson(std::string& out, const std::vector<T>& list) {
    out += '[';
    for (size_t i = 0; i < list.size(); ++i) {
        if (i) out += ',';
        appendJson(out, list[i]);
    }
    out += ']';
}
static void encodeChoices(TJISession& session) {
    auto& out = session.json;
    out = "[";
    for (const auto& c : session.menu) {
        if (out.size() > 1) out += ',';
        out += "{\"kind\":";
        appendJson(out, static_cast<int>(c.kind));
#define FIELD(name) out += ",\"" #name "\":"; appendJson(out, c.name)
        FIELD(text); FIELD(meaning); FIELD(shortMeaning); FIELD(consumed);
        FIELD(joinedHanRanges); FIELD(syllableOnly); FIELD(lexemeIds);
        FIELD(lastSyllable); FIELD(plainHanLoan); FIELD(hanSenseId);
        FIELD(handPrefixLength); FIELD(exactHandCompletion); FIELD(chineseReverse);
        FIELD(history); FIELD(source); FIELD(pos); FIELD(dialect); FIELD(rankReason);
        FIELD(phraseGloss); FIELD(verbHost); FIELD(chain); FIELD(allowedTones); FIELD(fixedTone);
        FIELD(nextEndings); FIELD(start); FIELD(end); FIELD(rank); FIELD(composed); FIELD(loan);
#undef FIELD
        out += '}';
    }
    out += ']';
}

TJISession *tji_session_open(const TJIWords *words, const char *ipa) {
    if (!words) return nullptr;
    try {
        std::unique_ptr<TJISession> s(new TJISession{tujia::Session(words->model), {}, {}});
        if (ipa && *ipa) s->model.setIpa(ipa);
        return s.release();
    } catch (...) { return nullptr; }
}
void tji_session_close(TJISession *s) { delete s; }
const char *tji_session_query(TJISession *s, const char *input, int32_t mode,
                              int32_t output, int32_t intent, uint32_t chineseInput,
                              int32_t handwritten, int32_t caret, int32_t dialects,
                              int32_t extensions, int32_t learn) {
    if (!s) return nullptr;
    s->menu.clear();
    if (!input || mode < TJI_PINYIN || mode > TJI_HANDWRITING ||
        output < 0 || output > static_cast<int>(tujia::Output::DirectIpa) ||
        intent < 0 || intent > static_cast<int>(tujia::Intent::NextGlyph) ||
        dialects < 1 || dialects > 3 || caret < -1) return nullptr;
    try {
        s->learn = learn != 0;
        s->menu = s->model.query({input, static_cast<tujia::Mode>(mode),
            static_cast<tujia::Output>(output), static_cast<tujia::Intent>(intent),
            chineseInput, handwritten != 0, caret, dialects, extensions != 0, s->learn});
        encodeChoices(*s);
        return s->json.c_str();
    } catch (...) { s->menu.clear(); return nullptr; }
}
int32_t tji_session_commit(TJISession *s, size_t index) {
    if (!s || index >= s->menu.size()) return 0;
    try { s->model.commit(s->menu[index], s->learn); s->menu.clear(); return 1; }
    catch (...) { return 0; }
}
const char *tji_session_history(const TJISession *s) {
    return s ? s->model.history().c_str() : nullptr;
}
int32_t tji_session_reset(TJISession *s, const char *history) {
    if (!s || !history) return 0;
    try { s->menu.clear(); s->model.reset(history); return 1; }
    catch (...) { return 0; }
}
int32_t tji_session_add_phrase(TJISession *s, const char *key, const char *text) {
    if (!s || !key || !text) return 0;
    try { s->menu.clear(); return s->model.addPhrase(key, text); }
    catch (...) { return 0; }
}
#endif

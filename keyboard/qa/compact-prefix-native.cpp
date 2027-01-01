// One-off QA probe only. The standard Lexicon branch is built with the same
// NDK/libc++ and optimisation for both variants; the other branch exercises the
// exact APK's exported C API (no C++ ABI across shared-library boundaries).
#include "lexicon.hpp"
#ifdef BIZIC_PACKED
#include "mapped_index.hpp"
#endif
#ifdef QA_APK_BINARY
#include "tujia_core.h"
#include <dlfcn.h>
#endif
#include <algorithm>
#include <chrono>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <map>
#include <memory>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

using namespace tujia;
using Clock = std::chrono::steady_clock;
using Ns = std::chrono::nanoseconds;

std::string file(const std::string& name) {
    std::ifstream f(name, std::ios::binary);
    if (!f) throw std::runtime_error("Could not read " + name);
    return std::string(std::istreambuf_iterator<char>(f), {});
}

std::string hex(const std::string& s) {
    constexpr char digits[] = "0123456789abcdef";
    std::string out;
    out.reserve(s.size() * 2);
    for (unsigned char c : s) {
        out.push_back(digits[c >> 4]);
        out.push_back(digits[c & 15]);
    }
    return out;
}

std::string unhex(const std::string& text) {
    if (text.size() % 2) throw std::runtime_error("Odd hexadecimal input");
    const auto value = [](char c) -> unsigned {
        if (c >= '0' && c <= '9') return c - '0';
        if (c >= 'a' && c <= 'f') return c - 'a' + 10;
        throw std::runtime_error("Invalid hexadecimal digit");
    };
    std::string out;
    for (size_t i = 0; i < text.size(); i += 2)
        out.push_back(static_cast<char>((value(text[i]) << 4) | value(text[i + 1])));
    return out;
}

struct Request {
    std::string op, input, history;
    Mode mode;
    Orthography style;
    uint32_t flags;
};

std::vector<Request> readRequests(const std::string& path) {
    std::ifstream f(path);
    if (!f) throw std::runtime_error("Could not read requests");
    std::vector<Request> requests;
    std::string row;
    while (std::getline(f, row)) {
        std::vector<std::string> fields;
        size_t start = 0;
        for (size_t i = 0; i <= row.size(); ++i) {
            if (i == row.size() || row[i] == '\t') {
                fields.push_back(row.substr(start, i - start));
                start = i + 1;
            }
        }
        if (fields.size() != 6) throw std::runtime_error("Malformed request");
        requests.push_back({fields[0], unhex(fields[5]), unhex(fields[4]),
                            static_cast<Mode>(std::stoi(fields[1])),
                            static_cast<Orthography>(std::stoi(fields[2])),
                            static_cast<uint32_t>(std::stoul(fields[3]))});
    }
    if (requests.empty()) throw std::runtime_error("No requests");
    return requests;
}

struct Data {
    std::string words, ngrams, bigrams, senses, readings, glosses;
    explicit Data(std::string path) {
        if (path.back() != '/') path += '/';
        // Identical to LexiconStore, which concatenates the two TSV assets.
        words = file(path + "words.tsv") + file(path + "northern-words.tsv");
        ngrams = file(path + "ngrams.tsv");
        bigrams = file(path + "syllable_bigrams.tsv");
        senses = file(path + "syllable_senses.tsv");
        readings = file(path + "handwriting-readings.tsv");
        glosses = file(path + "gloss-pinyin.tsv");
    }
};

struct Result {
    std::vector<Candidate> candidates;
    bool nullResult = false;
};

#ifdef QA_APK_BINARY
struct Library {
    void* handle;
    explicit Library(const char* path) : handle(dlopen(path, RTLD_NOW | RTLD_LOCAL)) {
        if (!handle) {
            auto reason = dlerror();
            throw std::runtime_error(reason ? reason : "dlopen failed");
        }
    }
    ~Library() { dlclose(handle); }
    template <class T> T symbol(const char* name) {
        auto ptr = dlsym(handle, name);
        if (!ptr) throw std::runtime_error(std::string("APK C API symbol absent: ") + name);
        return reinterpret_cast<T>(ptr);
    }
};

#define APK_FN(name) decltype(&name) name##_ = lib.symbol<decltype(&name)>(#name)

struct Model {
    Library lib;
    APK_FN(tji_words_open_with_glosses);
    APK_FN(tji_words_close);
    APK_FN(tji_lookup_with_orthography);
    APK_FN(tji_spelling_completions);
    APK_FN(tji_reverse_chinese_with_input);
    APK_FN(tji_handwriting_suggestions);
    APK_FN(tji_handwritten_words);
    APK_FN(tji_next_handwritten_glyphs);
    APK_FN(tji_next_words);
    APK_FN(tji_next_syllables_for_mode);
    APK_FN(tji_choices_count);
    APK_FN(tji_choice_text);
    APK_FN(tji_choice_meaning);
    APK_FN(tji_choice_short_meaning);
    APK_FN(tji_choice_lexeme_ids);
    APK_FN(tji_choice_han_sense_id);
    APK_FN(tji_choice_last_syllable);
    APK_FN(tji_choice_plain_han_loan);
    APK_FN(tji_choice_is_syllable);
    APK_FN(tji_choice_kind);
    APK_FN(tji_choice_consumed_utf16);
    APK_FN(tji_choice_joined_han_ranges);
    APK_FN(tji_choices_close);
    TJIWords* words = nullptr;

    Model(const Data& d, const char* path) : lib(path) {
        auto bytes = [](const std::string& s) {return reinterpret_cast<const uint8_t*>(s.data());};
        words = tji_words_open_with_glosses_(bytes(d.words), d.words.size(), bytes(d.ngrams), d.ngrams.size(),
            bytes(d.bigrams), d.bigrams.size(), bytes(d.senses), d.senses.size(), bytes(d.readings), d.readings.size(),
            bytes(d.glosses), d.glosses.size());
        if (!words) throw std::runtime_error("APK C API could not load exact assets");
    }
    ~Model() { tji_words_close_(words); }

    Result query(const Request& r) {
        const auto a = r.input.c_str(), h = r.history.c_str();
        const int m = static_cast<int>(r.mode), s = static_cast<int>(r.style);
        TJIChoices* raw = nullptr;
        if (r.op == "complete") raw = tji_spelling_completions_(words, a, h, m, s);
        else if (r.op == "lookup") raw = tji_lookup_with_orthography_(words, a, m, s);
        else if (r.op == "reverse" || r.op == "reverse-hand") raw =
            tji_reverse_chinese_with_input_(words, a, m, s, h, r.op == "reverse-hand", r.flags);
        else if (r.op == "hand-suggest") raw = tji_handwriting_suggestions_(words, a, m, s);
        else if (r.op == "hand-words") raw = tji_handwritten_words_(words, a, m, s);
        else if (r.op == "next-glyph") raw = tji_next_handwritten_glyphs_(words, a);
        else if (r.op == "next-words") raw = tji_next_words_(words, h, m, s);
        else if (r.op == "next-syllables") raw = tji_next_syllables_for_mode_(words, a, m, s);
        else throw std::runtime_error("Unsupported C API operation: " + r.op);
        if (!raw) return {{}, true};
        std::unique_ptr<TJIChoices, decltype(tji_choices_close_)> owner(raw, tji_choices_close_);
        Result result;
        auto str = [](const char* value) -> std::string {
            if (!value) throw std::runtime_error("Unexpected null C API text");
            return value;
        };
        size_t count = tji_choices_count_(raw);
        result.candidates.reserve(count);
        for (size_t i = 0; i < count; ++i) {
            Candidate c{};
            c.text = str(tji_choice_text_(raw, i));
            c.meaning = str(tji_choice_meaning_(raw, i));
            c.shortMeaning = str(tji_choice_short_meaning_(raw, i));
            c.lexemeIds = str(tji_choice_lexeme_ids_(raw, i));
            c.hanSenseId = str(tji_choice_han_sense_id_(raw, i));
            c.lastSyllable = str(tji_choice_last_syllable_(raw, i));
            c.plainHanLoan = tji_choice_plain_han_loan_(raw, i);
            c.syllableOnly = tji_choice_is_syllable_(raw, i);
            c.kind = static_cast<CandidateKind>(tji_choice_kind_(raw, i));
            c.consumed = tji_choice_consumed_utf16_(raw, i);
            size_t ranges = 0;
            const auto offsets = tji_choice_joined_han_ranges_(raw, i, &ranges);
            if (ranges && !offsets) throw std::runtime_error("Unexpected null joined ranges");
            if (ranges) c.joinedHanRanges.assign(offsets, offsets + ranges);
            // The C API does not expose handPrefixLength, exactHandCompletion,
            // or chineseReverse. The standalone full-field trace covers these.
            result.candidates.push_back(std::move(c));
        }
        return result;
    }
};
#undef APK_FN
#else
struct Model {
    Lexicon lex;
#ifdef BIZIC_PACKED
    explicit Model(const char* path) : lex(mapIndex(path)) {}
#else
    Model(const Data& d, const char*) : lex(d.words, d.ngrams, d.bigrams, d.senses, d.readings, d.glosses) {}
#endif
    Result query(const Request& r) {
        const auto& a = r.input; const auto& h = r.history;
        const auto m = r.mode; const auto s = r.style;
        if (r.op == "complete") return {lex.spellingCompletions(a, h, m, s)};
        if (r.op == "lookup") return {lex.lookup(a, m, s)};
        if (r.op == "reverse" || r.op == "reverse-hand")
            return {lex.reverseChinese(a, m, s, h, r.op == "reverse-hand", r.flags)};
        if (r.op == "onspace") return {lex.spellingOnSpace(a, s)};
        if (r.op == "hand-suggest") return {lex.handwritingSuggestions(a, m, s)};
        if (r.op == "hand-words") return {lex.handwrittenWords(a, m, s, false)};
        if (r.op == "hand-words-ext") return {lex.handwrittenWords(a, m, s, true)};
        if (r.op == "hand-readings") return {lex.handwritingReadings(a, s, h)};
        if (r.op == "next-glyph") return {lex.nextHandwrittenGlyphs(a)};
        if (r.op == "next-words") return {lex.nextWords(h, m, s)};
        if (r.op == "next-syllables") return {lex.nextSyllables(a, m, s)};
        throw std::runtime_error("Unknown operation: " + r.op);
    }
};
#endif

bool supported(const Request& r) {
#ifdef QA_APK_BINARY
    // NUL is a legal byte in the C++ string boundary but C API strings
    // terminate at NUL. Full-field standalone trace still tests these.
    return r.input.find('\0') == std::string::npos && r.history.find('\0') == std::string::npos &&
        r.op != "onspace" && r.op != "hand-words-ext" && r.op != "hand-readings";
#else
    return true;
#endif
}

void dump(std::ostream& f, size_t index, const Request& r, const Result& result) {
    f << "Q\t" << index << '\t' << r.op << '\t' << static_cast<int>(r.mode) << '\t'
      << static_cast<int>(r.style) << '\t' << r.flags << '\t' << hex(r.history) << '\t'
      << hex(r.input) << '\t' << result.nullResult << '\t' << result.candidates.size() << '\n';
    for (size_t ordinal = 0; ordinal < result.candidates.size(); ++ordinal) {
        const auto& c = result.candidates[ordinal];
        f << "C\t" << index << '\t' << ordinal << '\t' << hex(c.text) << '\t' << hex(c.meaning)
          << '\t' << hex(c.shortMeaning) << '\t' << c.consumed << '\t' << static_cast<int>(c.kind)
          << '\t' << c.syllableOnly << '\t' << hex(c.lexemeIds) << '\t' << hex(c.lastSyllable)
          << '\t' << c.plainHanLoan << '\t' << hex(c.hanSenseId) << '\t';
#ifndef QA_APK_BINARY
        f << c.handPrefixLength << '\t' << c.exactHandCompletion << '\t' << c.chineseReverse << '\t';
#endif
        f << c.joinedHanRanges.size();
        for (auto value : c.joinedHanRanges) f << ',' << value;
        f << '\n';
    }
}

// Trace serialization and filesystem writes are outside the timed query
// interval. Timing is a separate TSV so trace byte equality is strict.
long long elapsed(Clock::time_point start, Clock::time_point end) {
    return std::chrono::duration_cast<Ns>(end - start).count();
}

int main(int argc, char** argv) {
    try {
        if (argc != 5 && argc != 6) throw std::runtime_error("assets requests trace metrics [apk-so]");
#ifdef QA_APK_BINARY
        if (argc != 6) throw std::runtime_error("APK path required");
#else
        if (argc != 5) throw std::runtime_error("Unexpected APK argument");
#endif
        const auto requests = readRequests(argv[2]);
        const auto initStart = Clock::now();
        std::unique_ptr<Model> model;
        {
#ifdef BIZIC_PACKED
            model = std::make_unique<Model>(argv[1]);
#else
            Data data(argv[1]);
            model = std::make_unique<Model>(data, argc == 6 ? argv[5] : nullptr);
#endif
        }
        const auto initEnd = Clock::now();
        std::ofstream trace(argv[3], std::ios::binary), metrics(argv[4], std::ios::binary);
        if (!trace || !metrics) throw std::runtime_error("Could not create outputs");
        metrics << "init_ns\t" << elapsed(initStart, initEnd) << '\n';
        size_t queryCount = 0, candidateCount = 0;
        std::map<std::string, std::vector<long long>> timings;
        for (size_t i = 0; i < requests.size(); ++i) {
            if (!supported(requests[i])) continue;
            const auto start = Clock::now();
            auto result = model->query(requests[i]);
            const auto end = Clock::now();
            timings[requests[i].op].push_back(elapsed(start, end));
            ++queryCount;
            candidateCount += result.candidates.size();
            dump(trace, i, requests[i], result);
        }
        if (!trace) throw std::runtime_error("Could not finish trace");
        metrics << "queries\t" << queryCount << "\ncandidates\t" << candidateCount << '\n';
        // Raw nanoseconds per request allow exact percentile recomputation.
        for (auto& row : timings) {
            metrics << "timing_ns\t" << row.first;
            for (auto ns : row.second) metrics << '\t' << ns;
            metrics << '\n';
        }
        if (!metrics) throw std::runtime_error("Could not finish timings");
        std::cout << "Queries=" << queryCount << " Candidate records=" << candidateCount << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "QA native probe failed: " << error.what() << '\n';
        return 1;
    }
}

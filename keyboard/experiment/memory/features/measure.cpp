// Linux/glibc, one process per sample. The pinned source is instrumented only
// in a temporary checkout. No profiler metadata or allocation tags in blocks.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <malloc.h>
#include <new>
#include <string_view>

namespace {
size_t live = 0, peak = 0, blocks = 0;
size_t current() { return live; }

std::string_view variant;
bool omit(std::string_view name) {
    if (variant == "prefix") return name == "optional_prefix" || name == "literal_prefix" || name == "marked_prefix";
    if (variant == "desktop_subset") return name == "hand" || name == "gloss_prefix" ||
        name == "optional_prefix" || name == "marked_prefix" || name == "han_lookup";
    return variant == name;
}
}

void* operator new(std::size_t n) {
    void* p = std::malloc(n ? n : 1);
    if (!p) throw std::bad_alloc();
    live += malloc_usable_size(p);
    ++blocks;
    if (live > peak) peak = live;
    return p;
}
void operator delete(void* p) noexcept {
    if (!p) return;
    live -= malloc_usable_size(p);
    --blocks;
    std::free(p);
}
void operator delete(void* p, size_t) noexcept { ::operator delete(p); }
void* operator new[](size_t size) { return ::operator new(size); }
void operator delete[](void* p) noexcept { ::operator delete(p); }
void operator delete[](void* p, size_t) noexcept { ::operator delete(p); }

#include "lexicon.cpp" // Inspect the actual Impl while the temporary copy is alive.
#include "session.hpp"
#include "replay_driver.hpp"

namespace {
long kb(const char* file, const char* name) {
    FILE* fp = std::fopen(file, "r");
    if (!fp) std::abort();
    char line[256];
    long value = -1;
    while (std::fgets(line, sizeof(line), fp)) {
        if (!std::strncmp(line, name, std::strlen(name))) {
            value = std::strtol(line + std::strlen(name), nullptr, 10);
            break;
        }
    }
    std::fclose(fp);
    if (value < 0) std::abort();
    return value;
}

void sample(const char* name) {
    std::printf("sample\t%s\t%ld\t%ld\t%zu\t%zu\n", name,
        kb("/proc/self/smaps_rollup", "Rss:"), kb("/proc/self/status", "VmHWM:"), current(), peak);
}

// Measure live C++ blocks by owner at teardown. The empty containers have
// no allocations in this build. Check the sum against all constructor allocations.
template<class T> void drain(T& container) {
    T empty;
    container.swap(empty);
}
template<class F> void release(const char* owner, F fn) {
    const auto bytes = current(), count = blocks;
    fn();
    std::printf("owner\t%s\t%zu\t%zu\n", owner, bytes - current(), count - blocks);
}
void teardown(tujia::Lexicon::Impl& db) {
#define MEMBER(name) release(#name, [&]{ drain(db.name); })
#define OPTIONAL(name) MEMBER(name.forms); MEMBER(name.exact); MEMBER(name.prefixes)
#define COLUMN(rows, name) release(#rows "." #name, [&]{ for (auto& r : db.rows) drain(r.name); })
    MEMBER(handwriting.readings);
    MEMBER(handwriting.starts);
    COLUMN(handwriting.words, canonical);
    COLUMN(handwriting.words, variants);
    COLUMN(handwriting.words, aliases);
    COLUMN(handwriting.words, units);
    MEMBER(handwriting.words);
    OPTIONAL(markedNasalWords);
    OPTIONAL(markedNasalSyllables);
    OPTIONAL(yeTones);
    OPTIONAL(nasalWords);
    OPTIONAL(nasalShortKeys);
    OPTIONAL(nasalSyllables);
    OPTIONAL(nasalChinese);
    MEMBER(spellings);
    MEMBER(shortKeys);
    MEMBER(hanWords);
    MEMBER(aliases);
    MEMBER(spellingPrefixes);
    MEMBER(markedWords);
    MEMBER(markedPrefixes);
    MEMBER(markedSyllables);
    MEMBER(syllables);
    MEMBER(variantInitials);
    MEMBER(chineseKeys);
    MEMBER(handExtensions);
    MEMBER(verbIds);
    MEMBER(partsOfSpeech);
    COLUMN(chinesePronunciations.readings, syllables);
    MEMBER(chinesePronunciations.readings);
    MEMBER(chinesePronunciations.exact);
    MEMBER(chinesePronunciations.byId_);
    MEMBER(chinesePronunciations.choices_);
    MEMBER(chinesePronunciations.starts_);
    MEMBER(glossEntries);
    MEMBER(glossPrefixes);
    MEMBER(lexicalIds);
    MEMBER(predictionFrequency);
    MEMBER(ngrams);
    MEMBER(chineseWritten);
    MEMBER(chineseWords);
    MEMBER(syllableSenses);
    MEMBER(standardHan);
    MEMBER(syllableArcs);
    MEMBER(accents);
    MEMBER(contextForms);
    COLUMN(entries, id);
    COLUMN(entries, word);
    COLUMN(entries, meaning);
    COLUMN(entries, han);
    COLUMN(entries, shortMeaning);
    COLUMN(entries, diacritic);
    COLUMN(entries, variants);
    COLUMN(entries, units);
    COLUMN(entries, joinedRanges);
    COLUMN(entries, writtenForms);
    COLUMN(entries, lastSyllable);
    MEMBER(entries);
#undef MEMBER
#undef OPTIONAL
#undef COLUMN
}
} // namespace

// Additional heap while holding a result menu, not a new process per call.
void query(tujia::Session& session, const char* name, const tujia::Request& request) {
    auto before = current();
    peak = before;
    auto choices = session.query(request);
    std::printf("menu\t%s\t%zu\t%zu\t%zu\n", name, choices.size(), current()-before, peak-before);
}

int main(int argc, char** argv) {
    if (argc == 4) {
        variant = argv[3];
        return replayMain(3, argv);
    }
    if (argc != 3) return 2;
    using namespace tujia;
    variant = argv[2];
    auto read = [&](const char* file) {
        std::ifstream f(std::string(argv[1]) + "/" + file + ".tsv");
        if (!f) throw std::runtime_error(file);
        return std::string(std::istreambuf_iterator<char>(f), {});
    };
    // Keep the static punctuation character set outside the constructor
    // observation. The first segmentation query initializes it otherwise.
    if (!punctuation(U'.')) std::abort();
    sample("base");
    const auto start = current();
    auto dict = std::make_unique<Lexicon>(
        read("words") + read("northern-words"), read("ngrams"),
        read("syllable_bigrams"), read("syllable_senses"),
        !std::strcmp(argv[2], "regional_hand") ? read("handwriting-readings") : "",
        read("gloss-pinyin"));
    sample("loaded");
    const auto loaded = current();
    {
        Session session(*dict);
        auto menu = session.query({"n"});
        sample("first");
        if (variant == "full" && menu.empty()) return 3;
    }
    sample("released");
    if (loaded != current()) std::abort();
    if (variant == "full") {
        Session session(*dict);
        query(session, "exact", {"ngaf"});
        query(session, "tone", {"bifzika"});
        query(session, "nasal", {"manxmangx"});
        query(session, "suffix", {"gaf-bo-la"});
        query(session, "chain", {"ngafyergaf"});
        query(session, "ov", {"chirou"});
        query(session, "full_completion", {"banri", Mode::Han, Output::Ye, Intent::Completion});
        query(session, "direct_ipa", {"nga24", Mode::Pinyin, Output::DirectIpa});
        query(session, "dictionary_ipa", {"gaf", Mode::Pinyin, Output::Ipa});
        query(session, "hand", {"波立", Mode::Han, Output::Ye, Intent::Handwritten});
        query(session, "reverse", {"chi", Mode::Pinyin, Output::Marked, Intent::Reverse});
        query(session, "fuzzy", {"cihuan", Mode::Pinyin, Output::Marked, Intent::Reverse, ChineseFHu | ChineseChC});
        query(session, "southwestern", {"qihuan", Mode::Pinyin, Output::Marked, Intent::Reverse,
                                        ChineseSouthwestern | ChineseNoMandarin});
        session.reset("w1585 w2548");
        query(session, "prediction", {"", Mode::Han, Output::Ye, Intent::Next});
        query(session, "syllable", {"kar", Mode::Han, Output::Ye, Intent::Syllable});
        sample("queries");
        peak = current();
        session.setIpa(read("ipa-completions"));
        sample("ipa_index");
        query(session, "ipa_prefix", {"ma²", Mode::Pinyin, Output::Ipa, Intent::IpaPrefix});
        peak = current();
        // 1,000 distinct dictionary entries; explicit commits rather than
        // learning from lookup, plus one generated key per personal phrase.
        const auto& entries = dict->impl_->entries;
        for (size_t i=0; i<1000; ++i) {
            Choice c{};
            c.lexemeIds = entries.at(i).id;
            c.text = entries.at(i).diacritic;
            session.commit(c, true);
        }
        sample("learning_1000");
        peak = current();
        for (size_t i=0; i<1000; ++i)
            if (!session.addPhrase("test"+std::to_string(i), entries.at(i).diacritic)) std::abort();
        sample("personal_1000");
    }
    if (loaded != current()) std::abort();
    teardown(*dict->impl_);
    release("impl+verbPatterns", [&]{ dict.reset(); });
    if (start != current()) std::abort();
}

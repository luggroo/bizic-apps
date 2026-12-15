// Linux/glibc probe. The lexicon and sample rows outlive all observations.
// Each run constructs only the feature under test after the baseline sample.
#include "session.hpp"
#include "strokes.hpp"
#include <algorithm>
#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <malloc.h>
#include <memory>
#include <stdexcept>
#include <vector>

using namespace tujia;
namespace {
std::string read(const char* file) {
    std::ifstream in(file);
    if (!in) throw std::runtime_error(file);
    return {std::istreambuf_iterator<char>(in), {}};
}

long kib(const char* path, const char* format) {
    auto* file = std::fopen(path, "r");
    if (!file) throw std::runtime_error(path);
    long value = -1;
    char line[256];
    while (std::fgets(line, sizeof(line), file))
        if (std::sscanf(line, format, &value) == 1) break;
    std::fclose(file);
    if (value < 0) throw std::runtime_error(format);
    return value;
}

void mark(const char* stage, size_t count = 0) {
    auto stats = mallinfo2();
    auto rss = kib("/proc/self/smaps_rollup", "Rss: %ld");
    auto peak = kib("/proc/self/status", "VmHWM: %ld");
    std::printf("%s\t%ld\t%ld\t%zu\t%zu\n", stage, rss, peak, stats.uordblks + stats.hblkhd, count);
}

void strokes(const char* path) {
    const std::vector<std::vector<float>> ten{{15,40,45,39,85,39}, {48,8,46,90}};
    mark("startup");
    mark("baseline");
    auto model = std::make_unique<Strokes>(read(path));
    assert(model->size() == 3565);
    mark("loaded", model->size());
    for (int i=0; i<10; ++i) {
        auto menu = model->recognize(ten, 12);
        assert(menu.size() == 12 && menu.front() == "十");
        if (i == 0) mark("first", menu.size());
    }
    mark("ten");
    model.reset();
    mark("released");
}

struct Row { std::string id, key, text; };

void measure(const Lexicon& words, const std::string& mode, const char* path) {
    std::vector<Row> samples;
    const bool ipa = mode.compare(0, 4, "ipa-") == 0;
    if (!ipa) {
        std::ifstream rows(path);
        Row row;
        while (rows >> row.id >> row.key >> row.text) samples.push_back(row);
        if (samples.size() != 5000) throw std::runtime_error("sample size");
    }
    mark("startup");
    mark("baseline");
    auto session = std::make_unique<Session>(words);
    mark("empty", sizeof(Session));
    if (ipa) {
        session->setIpa(read(path));
        mark("loaded");
        Request request{"a", Mode::Pinyin, Output::Ipa, Intent::IpaPrefix};
        {
            auto menu = session->query(request);
            assert(!menu.empty());
            mark("first", menu.size());
        }
        for (int i=0; i<9; ++i) {
            auto menu = session->query(request);
            assert(!menu.empty());
        }
        mark("ten");
    } else {
        size_t n = 0;
        for (const auto& row : samples) {
            if (mode == "personal") {
                if (!session->addPhrase(row.key, row.text)) throw std::runtime_error(row.key);
            } else {
                Choice item{};
                item.lexemeIds = row.id;
                item.text = row.text;
                session->commit(item, mode == "learning");
            }
            ++n;
            if (n == 1 || n == 32 || n == 100 || n == 1000 || n == 4096 || n == 5000)
                mark("items", n);
        }
        if (mode == "personal") {
            auto menu = session->query({samples.front().key});
            assert(!menu.empty() && menu.front().text == samples.front().text);
        } else {
            assert(std::count(session->history().begin(), session->history().end(), ' ') == 31);
        }
        session->reset();
        mark("reset");
    }
    session.reset();
    mark("released");
}
} // namespace

int main(int argc, char** argv) {
    if (argc != 3) return 2;
    if (std::string(argv[1]) == "strokes") {
        strokes(argv[2]);
        return 0;
    }
    // These operations do not look up the main dictionary. Keep a single valid
    // entry to avoid attributing the full read-only indexes to a new session.
    std::ifstream asset("shared/bundle/Assets/words.tsv");
    std::string header, first;
    std::getline(asset, header);
    std::getline(asset, first);
    Lexicon words(header + "\n" + first + "\n");
    measure(words, argv[1], argv[2]);
}

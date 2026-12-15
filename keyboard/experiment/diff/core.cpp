#include "replay.hpp"
#include "lexicon.hpp"
#ifdef BIZIC_PACKED
#include "mapped_index.hpp"
#endif
#include <algorithm>
#include <fstream>
#include <iterator>
#include <stdexcept>

using namespace tujia;

#ifdef LEGACY
// Compare the pinned Lexicon, not UI suggestions or ov_preview.py's synthetic
// entries. Insert Chinese matches after the first complete lexical result as
// in TujiaIme.typingMatches; no extra Java grouping, learning or reranking.
static std::vector<Candidate> query(const Lexicon& dict, const std::string& input,
                                    const std::string& schema) {
    if (schema == "bizic_ipa" || schema == "bizic_phone") return {};
    auto style = schema == "bizic_ye" ? Orthography::Ye : Orthography::Diacritic;
    auto hits = dict.lookup(input, Mode::Pinyin, style);
    auto reverse = dict.reverseChinese(input, Mode::Pinyin, style, "", false);
    auto first = std::find_if(hits.begin(), hits.end(), [&](const Candidate& c) {
        return c.kind == CandidateKind::Tujia && !c.syllableOnly && c.consumed == int(input.size());
    });
    hits.insert(first == hits.end() ? hits.begin() : first + 1, reverse.begin(), reverse.end());
    return hits;
}
#else
#include "../../rime/native/label.hpp"

static std::vector<Choice> query(const Lexicon& dict, const std::string& input,
                                 const std::string& schema) {
    Request request;
    request.input = input;
    if (schema == "bizic_ye") request.output = Output::Ye;
    if (schema == "bizic_phone") request.output = Output::Ipa;
    if (schema == "bizic_ipa") request.output = Output::DirectIpa;
    return Session(dict).query(request);
}
#endif

#include "metadata.hpp"

int main(int argc, char** argv) {
    const bool all = argc == 4 && std::string(argv[3]) == "--all";
    if (argc != 3 && !all) return 2;
    auto start = Clock::now();
#ifdef BIZIC_PACKED
    Lexicon dict(mapIndex((std::string(argv[1]) + "/bizic.idx").c_str()));
#else
    auto read = [&](const std::string& name) {
        std::ifstream f(std::string(argv[1]) + "/" + name + ".tsv");
        if (!f) throw std::runtime_error(name);
        return std::string(std::istreambuf_iterator<char>(f), {});
    };
    Lexicon dict(read("words") + read("northern-words"), read("ngrams"),
                 read("syllable_bigrams"), read("syllable_senses"), {}, read("gloss-pinyin"));
#endif
    std::cerr << "ready_us " << micros(start) << '\n';
    std::string schema, keys;
    bool cold = true;
    while (std::cin >> schema >> keys) {
        Replay replay;
        std::string input;
        for (char k : keys) {
            auto keyStart = Clock::now();
            if (schema != "bizic_ipa" && k >= '1' && k <= '6') {
                if (size_t(k - '1') < replay.menu.size()) replay.commit = replay.menu[k-'1'].first;
                replay.menu.clear();
                input.clear();
            } else {
                if (k == '<') {
                    if (!input.empty()) input.pop_back();
                } else {
                    input += k;
                }
                auto hits = query(dict, input, schema);
                replay.menu.clear();
                for (const auto& c : hits) {
                    if (!all && replay.menu.size() == 6) break;
#ifdef LEGACY
                    auto label = c.shortMeaning;
#else
                    auto label = bizic::label(c);
#endif
                    replay.menu.emplace_back(c.text, label);
                }
            }
            replay.latency.push_back(micros(keyStart));
            if (cold) {
                std::cerr << "first_us " << micros(start) << '\n';
                cold = false;
            }
        }
        if (!input.empty()) replay.commit = replay.menu.empty() ? input : replay.menu.front().first;
        replay.write(schema, keys);
    }
    peakMemory();
    std::ofstream snapshot(argv[2]);
    snapshot.exceptions(std::ios::failbit | std::ios::badbit);
    metadata(dict, snapshot);
}

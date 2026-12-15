#include "mapped_index.hpp"
#include "packed_index.hpp"
#include <cassert>
#include <fstream>
#include <thread>

using namespace tujia;
#include "portable/replay_driver.hpp"

static void expectFailure(Lexicon::Image bytes) {
    try {
        Lexicon bad(std::move(bytes));
        assert(false);
    } catch (const std::invalid_argument&) {}
}

int main(int argc, char** argv) {
    assert(argc == 2);
    auto image = mapIndex((std::string(argv[1]) + "/bizic.idx").c_str());
    for (size_t n : {size_t(0), size_t(1), image.size / 2, image.size - 1})
        expectFailure({image.data, n});
    std::string bytes(image.data.get(), image.size);
    auto changed = [&](size_t pos) {
        bytes[pos] ^= 1;
        expectFailure({std::shared_ptr<const char>(image.data, bytes.data()), bytes.size()});
        bytes[pos] ^= 1;
    };
    changed(packed::magic.size() - 1);
    changed(image.size / 2);
    changed(image.size - 1);
    // Malformed offsets and overflowing varints must fail even outside the
    // outer checksum guard. Exercise 32-bit postings above the 16-bit limit.
    packed::Index original, index;
    original["test"] = {0, 65535, 65536};
    packed::Writer payload;
    original.save(payload);
    packed::Reader r{payload.data};
    index.load(r, 65537);
    assert(index.width == 4 && index.lookup("test") == original.at("test"));
    r.finish();
    for (auto input : {std::string(10, char(255)), std::string(1, char(128))}) {
        try { packed::Reader{input}.number(); assert(false); } catch (const std::invalid_argument&) {}
    }
    auto offsets = payload.data;
    offsets.at(6) = char(255);
    try {
        packed::Reader bad{offsets};
        index.load(bad, 65537);
        assert(false);
    } catch (const std::invalid_argument&) {}
    const Lexicon dict(std::move(image));
    auto query = [&] {
        for (int i = 0; i < 12; ++i) {
            assert(!dict.handwrittenWords("波立", Mode::Han, Orthography::Ye, true).empty());
            assert(!dict.lookup("lingchen", Mode::Han).empty());
            assert(!dict.reverseChinese("chi", Mode::Pinyin, Orthography::Ye, "", false).empty());
        }
    };
    std::vector<std::thread> tasks;
    for (int i = 0; i < 6; ++i) tasks.emplace_back(query);
    for (auto& worker : tasks) worker.join();
    return replayMain(argc, argv);
}

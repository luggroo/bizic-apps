// Build on a desktop, never on the IME's input thread.
#include "lexicon.hpp"
#include "preview_fields.hpp"
#include <cerrno>
#include <cstdio>
#include <fstream>
#include <system_error>
#include <unistd.h>
#include <iostream>
#include <stdexcept>

int main(int argc, char** argv) try {
    if (argc == 3 && std::string(argv[1]) == "--preview-fields")
        return preview_fields(argv[2]);
    if (argc != 3 && argc != 4) {
        std::cerr << "usage: compile-index TSV_DIRECTORY OUTPUT [handwriting-readings.tsv]\n";
        return 2;
    }
    auto read = [](const std::string& path) {
        std::ifstream in(path, std::ios::binary);
        if (!in) throw std::runtime_error("missing " + path);
        return std::string(std::istreambuf_iterator<char>(in), {});
    };
    auto data = [&](const std::string& name) { return read(std::string(argv[1]) + "/" + name + ".tsv"); };
    tujia::Lexicon words(data("words") + data("northern-words"), data("ngrams"), data("syllable_bigrams"),
                         data("syllable_senses"), argc == 4 ? read(argv[3]) : "", data("gloss-pinyin"));
    auto bytes = words.pack();
    // Do not truncate a file another process could still have mapped.
    std::string temp = std::string(argv[2]) + ".XXXXXX";
    int fd = mkstemp(temp.data());
    if (fd < 0) throw std::system_error(errno, std::generic_category(), "mkstemp");
    auto fail = [&](const char* operation) {
        int error = errno;
        if (fd >= 0) close(fd);
        unlink(temp.c_str());
        throw std::system_error(error, std::generic_category(), operation);
    };
    for (size_t done = 0; done < bytes.size();) {
        auto n = write(fd, bytes.data() + done, bytes.size() - done);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) fail("write");
        done += static_cast<size_t>(n);
    }
    if (fsync(fd)) fail("fsync");
    int result = close(fd);
    fd = -1;
    if (result) fail("close");
    if (rename(temp.c_str(), argv[2])) fail("rename");
    std::cout << bytes.size() << " bytes compiled\n";
} catch (const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 1;
}

#pragma once

// POSIX adapter for the optional packed lexicon. The C++ reader itself is
// independent of filesystem APIs. Never modify a mapped file in place.
#include "lexicon.hpp"
#include <fcntl.h>
#include <stdexcept>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

namespace tujia {

inline Lexicon::Image mapIndex(const char* path) {
    const int fd = open(path, O_RDONLY | O_CLOEXEC);
    if (fd < 0) throw std::runtime_error("cannot open Bizic index");
    struct stat st{};
    if (fstat(fd, &st) || !S_ISREG(st.st_mode) || st.st_size <= 0 || uint64_t(st.st_size) > UINT32_MAX) {
        close(fd);
        throw std::runtime_error("invalid Bizic index file");
    }
    const size_t size = static_cast<size_t>(st.st_size);
    void* base = mmap(nullptr, size, PROT_READ, MAP_PRIVATE, fd, 0);
    close(fd);
    if (base == MAP_FAILED) throw std::runtime_error("cannot map Bizic index");
    return {std::shared_ptr<const char>(static_cast<const char*>(base), [base, size](const char*) {
        munmap(base, size);
    }), size};
}
} // namespace tujia

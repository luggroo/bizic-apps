// Host-only batch adapter. Reuses the same packed-reader lookup as Android.
// Requests: one UTF-8 lexical ID per line. Responses: 0 for a missing ID;
// otherwise 1, then four little-endian uint32 lengths and their UTF-8 bytes.
#pragma once

#include "mapped_index.hpp"
#include <iostream>
#include <limits>
#include <stdexcept>

inline int preview_fields(const char* image) {
    tujia::Lexicon dictionary(tujia::mapIndex(image));
    for (std::string id; std::getline(std::cin, id);) {
        const auto fields = dictionary.previewFields(id);
        std::cout.put(fields ? '\1' : '\0');
        if (!fields) continue;
        for (const auto& text : *fields) {
            if (text.size() > std::numeric_limits<uint32_t>::max())
                throw std::runtime_error("invalid preview field size");
            const uint32_t n = static_cast<uint32_t>(text.size());
            for (unsigned i = 0; i < 4; ++i)
                std::cout.put(static_cast<char>((n >> (8 * i)) & 255));
            std::cout.write(text.data(), text.size());
        }
    }
    if (!std::cin.eof() || !std::cout) throw std::runtime_error("preview lookup I/O failure");
    return 0;
}

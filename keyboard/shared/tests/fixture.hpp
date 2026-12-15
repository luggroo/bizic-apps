#pragma once
#include "lexicon.hpp"

#ifdef BIZIC_PACKED
#include <utility>
// Run the existing dictionary fixtures against a round-tripped image,
// including small vocabularies and the regional handwriting table.
class TestLexicon final : public tujia::Lexicon {
    static Image freeze(std::string bytes) {
        auto p = std::make_shared<const std::string>(std::move(bytes));
        return {std::shared_ptr<const char>(p, p->data()), p->size()};
    }
public:
    template<class... Args> explicit TestLexicon(Args&&... args)
        : Lexicon(freeze(Lexicon(std::forward<Args>(args)...).pack())) {}
};
#else
using TestLexicon = tujia::Lexicon;
#endif

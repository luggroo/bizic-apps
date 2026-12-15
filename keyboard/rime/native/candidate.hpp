#pragma once

#include <rime/candidate.h>
#include "label.hpp"

namespace bizic {

// Stored on the item, never in Rime's public comment or a map keyed by text.
class Candidate final : public rime::Candidate {
public:
    Candidate(size_t offset, tujia::Choice value)
        : rime::Candidate("bizic", offset + value.start, offset + value.end),
          choice(std::move(value)) {}

    const std::string& text() const override { return choice.text; }
    std::string comment() const override {
        auto note = label(choice);
        return note.empty() ? note : " " + note;
    }

    const tujia::Choice choice;
};

} // namespace bizic

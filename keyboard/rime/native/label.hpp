#pragma once
#include "session.hpp"

namespace bizic {
inline std::string label(const tujia::Choice& c) {
    auto note = c.phraseGloss.empty() ? c.shortMeaning : c.phraseGloss;
    if (c.composed) note += "‹组›";
    if (!c.phraseGloss.empty() && c.source == "suffix") note += " · " + c.shortMeaning;
    if (c.source == "completion") note = "↗ " + note;
    return note;
}
} // namespace bizic

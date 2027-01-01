// Included inside namespace tujia after Lexicon::Impl. Freeze the existing
// builder's results; all the language rules and ranking stay in lexicon.cpp.
namespace {
using packed::Reader;
using packed::Writer;
using packed::invalid;

// Lexical records reference the same text bytes for repeated glosses,
// accent forms, headwords and registered IDs.
struct StringPool {
    Writer bytes;
    std::unordered_map<std::string_view, size_t> offset;
    void ref(Writer& w, std::string_view value) {
        auto item = offset.emplace(value, bytes.data.size());
        if (item.second) bytes.block(value);
        w.number(item.first->second);
    }
};

std::string pooled(Reader& r, std::string_view pool) {
    return Reader{pool.substr(r.id(pool.size()))}.text();
}

template<class Map, class Encode>
void saveMap(Writer& w, const Map& map, Encode encode) {
    w.number(map.size());
    for (auto item : packed::ordered(map)) encode(w, item->first, item->second);
}

void saveIds(Writer& w, const WordIds& ids) {
    w.number(ids.size());
    for (auto id : ids) w.number(id);
}
WordIds loadIds(Reader& r, size_t limit) {
    WordIds ids;
    for (size_t n = r.count(); n; --n) ids.push_back(r.id(limit));
    return ids;
}
void saveInitials(Writer& w, const std::unordered_map<char32_t, WordIds>& map) {
    saveMap(w, map, [](Writer& w, auto key, const auto& ids) { w.number(key); saveIds(w, ids); });
}
void loadInitials(Reader& r, std::unordered_map<char32_t, WordIds>& map, size_t limit) {
    for (size_t n = r.count(); n; --n) {
        auto cp = r.bounded(0x10ffff);
        map.emplace(cp, loadIds(r, limit));
    }
}

void saveVariants(Writer& w, const OptionalIndex& idx) {
    w.rows(idx.forms, [](Writer& row, const auto& f) {
        row.number(f.id);
        row.symbols(f.pattern);
    });
    idx.exact.save(w);
#ifdef BIZIC_INDEX_BUILDER
    // Materialize one prefix family at a time in original form order.
    WordIndex prefixes;
    for (auto key : idx.completions) {
        const auto& pattern = idx.forms[key].pattern;
        for (size_t end = 1; end < pattern.size(); ++end) {
            auto& ids = prefixes[idx.bucketKey(std::u32string_view(pattern).substr(0, end))];
            if (ids.empty() || ids.back() != key) ids.push_back(key);
        }
    }
    prefixes.save(w);
#else
    idx.prefixes.save(w);
#endif
}
void loadVariants(Reader& r, OptionalIndex& idx, size_t count) {
    idx.encoded.read(r);
    idx.idLimit = count;
    idx.exact.load(r, idx.encoded.size());
    idx.prefixes.load(r, idx.encoded.size());
}

void saveEntry(Writer& w, const Entry& entry, StringPool& pool) {
    w.number(entry.frequency);
    for (const auto* text : {&entry.id, &entry.word, &entry.meaning, &entry.han,
                             &entry.shortMeaning, &entry.diacritic, &entry.lastSyllable})
        pool.ref(w, *text);
    w.number(entry.hanSenseGroup);
    w.number(entry.hanLength);
    w.byte(entry.plainHanLoan);
    w.number(entry.joinedRanges.size());
    for (auto pos : entry.joinedRanges) w.number(pos);
    for (const auto* series : {&entry.units, &entry.variants}) {
        w.number(series->size());
        for (const auto& unit : *series) w.symbols(unit);
    }
    w.number(entry.writtenForms.size());
    for (const auto& form : entry.writtenForms) pool.ref(w, form);
}

struct PackedChinese {
    static void save(Writer& w, const ChinesePronunciations& c, StringPool& pool) {
        c.exact.save(w);
        c.starts_.save(w);
        w.number(c.maxFirst_);
        w.number(c.byId_.size());
        for (auto syllable : c.byId_) {
            w.number(syllable->size());
            for (auto& option : *syllable) { w.block(option.text); w.number(option.rules); }
        }
        w.number(c.readings.size());
        for (auto& reading : c.readings) {
            pool.ref(w, *reading.gloss);
            w.number(reading.frequency);
            saveIds(w, reading.syllables);
        }
    }
    static void load(Reader& r, ChinesePronunciations& c, std::string_view pool) {
        c.exact.load(r, 0);
        c.starts_.load(r, 0);
        c.maxFirst_ = r.bounded(UINT32_MAX);
        c.packedSyllables.resize(r.count());
        for (auto& options : c.packedSyllables) {
            for (auto i = r.count(); i; --i) {
                auto text = r.text();
                options.push_back({std::move(text), packed::narrow(r.bounded(UINT32_MAX))});
            }
            c.byId_.push_back(&options);
        }
        auto count = r.count();
        c.readings.reserve(count);
        c.packedGlosses.reserve(count);
        c.starts_.limit = c.exact.limit = count;
        for (size_t i = 0; i < count; ++i) {
            c.packedGlosses.push_back(pooled(r, pool));
            auto freq = r.number();
            c.readings.push_back({&c.packedGlosses.back(), loadIds(r, c.byId_.size()), freq});
        }
    }
};
} // namespace

struct PackedHand {
    static void save(Writer& w, const HandwordIndex& h) {
        w.number(h.longest);
        saveMap(w, h.readings, [](Writer& w, auto cp, const auto& rows) {
            w.number(cp);
            for (auto& s : rows) w.symbols(s);
        });
        saveInitials(w, h.starts);
        w.rows(h.words, [](Writer& row, const auto& item) { row.number(item.id); });
    }
    static void load(Reader& r, HandwordIndex& h, const EntryTable& entries) {
        h.longest = r.bounded(UINT32_MAX);
        for (auto n = r.count(); n; --n) {
            auto& groups = h.readings[r.bounded(0x10ffff)];
            for (auto& s : groups) s = r.symbols();
        }
        // Validate the indices against the actual count following the list.
        size_t highest = 0;
        const auto rows = r.count();
        h.packedStarts.reserve(rows);
        h.packedStartData = r.data;
        for (auto n = rows; n; --n) {
            const char32_t cp = r.bounded(0x10ffff);
            if (!h.packedStarts.empty() && h.packedStarts.back().cp >= cp) invalid();
            const auto count = r.count();
            const auto begin = r.data.size();
            for (size_t k = 0; k < count; ++k) highest = std::max(highest, r.id(entries.size()) + 1);
            h.packedStarts.push_back({cp, packed::narrow(h.packedStartData.size() - begin),
                packed::narrow(begin - r.data.size())});
        }
        h.packedStartData.remove_suffix(r.data.size());
        h.words.load(r, [&entries](Reader row, size_t) {
            auto id = row.id(entries.size());
            row.finish();
            auto view = entries[id];
            auto e = view.hanForms();
            HandwordIndex::Word word{id, view.frequency, dictionaryScalars(view.han),
                                     std::move(e.units), std::move(e.variants), {}};
            if (word.canonical.empty()) invalid();
            if (word.units.empty()) for (auto cp : word.canonical) word.units.emplace_back(1, cp);
            for (size_t i = 1; i < e.writtenForms.size(); ++i)
                word.aliases.push_back(dictionaryScalars(e.writtenForms[i]));
            return word;
        });
        if (highest > h.words.size()) invalid();
    }
};

std::string Lexicon::Impl::pack() const {
    if (image.data) throw std::logic_error("compile an index from source tables only");
    Writer w;
    StringPool pool;
    for (size_t v : {maxKey, maxSyllable, maxChinese, maxWritten, maxGlossLength, maxToneBytes})
        w.number(v);
    w.rows(entries, [&](Writer& row, const Entry& e) { saveEntry(row, e, pool); });
    w.rows(chineseWords, [](Writer& row, const ChineseWord& word) {
        row.block(word.text);
        row.number(word.frequency);
    });
    for (auto map : {&spellings, &markedWords, &shortKeys, &hanWords, &aliases, &syllables,
                     &markedSyllables, &handExtensions, &chineseKeys}) map->save(w);
    spellingPrefixes.save(w, true);
    markedPrefixes.save(w, true);
    for (auto index : {&nasalWords, &markedNasalWords, &yeTones, &nasalShortKeys, &nasalSyllables,
                       &markedNasalSyllables, &nasalChinese}) saveVariants(w, *index);
    saveInitials(w, variantInitials);
    PackedHand::save(w, handwriting);
    chineseWritten.save(w);
    glossPrefixes.save(w);
    w.rows(packed::ordered(lexicalIds.source), [&](Writer& row, auto p) {
        pool.ref(row, p->first);
        row.number(p->second);
    });
    saveMap(w, standardHan, [&](Writer& w, const auto& key, auto id) { pool.ref(w, key); w.number(id); });
    for (auto map : {&partsOfSpeech, &accents, &contextForms})
        saveMap(w, *map, [&](Writer& w, const auto& key, const auto& v) { pool.ref(w, key); pool.ref(w, v); });
    std::vector<std::string_view> verbs(verbIds.begin(), verbIds.end());
    std::sort(verbs.begin(), verbs.end());
    w.number(verbs.size());
    for (auto v : verbs) pool.ref(w, v);
    w.rows(packed::ordered(glossEntries.source), [&](Writer& row, auto p) {
        pool.ref(row, p->first);
        saveIds(row, p->second);
    });
    PackedChinese::save(w, chinesePronunciations, pool);
    w.byte(rankedPredictions);
    for (auto f : predictionFrequency) w.number(f);
    saveMap(w, ngrams, [&](Writer& w, const auto& context, const auto& arcs) {
        pool.ref(w, context);
        w.number(arcs.size());
        for (auto& arc : arcs) { w.number(arc.id); w.number(arc.count); }
    });
    saveMap(w, syllableArcs, [&](Writer& w, const auto& context, const auto& arcs) {
        pool.ref(w, context);
        w.number(arcs.size());
        for (auto& arc : arcs) { pool.ref(w, arc.next); w.number(arc.rank); }
    });
    saveMap(w, syllableSenses, [&](Writer& w, const auto& key, const auto& sense) {
        pool.ref(w, key);
        for (auto field : {&sense.gloss, &sense.lexemeId, &sense.han}) pool.ref(w, *field);
        w.byte(sense.plainHanLoan);
        w.number(sense.joinedRanges.size());
        for (auto pos : sense.joinedRanges) w.number(pos);
    });
    Writer result;
    result.data.reserve(packed::magic.size() + pool.bytes.data.size() + w.data.size() + 16);
    result.data.append(packed::magic);
    result.block(pool.bytes.data);
    result.block(w.data);
    result.fixed(packed::checksum(result.data));
    return std::move(result.data);
}

Lexicon::Impl::Impl(Image source) : image(std::move(source)) {
    if (!image.data || image.size < packed::magic.size() + 4 || image.size > UINT32_MAX) invalid();
    const std::string_view bytes(image.data.get(), image.size);
    auto body = bytes.substr(0, bytes.size() - 4);
    Reader header{body};
    if (header.take(packed::magic.size()) != packed::magic ||
        Reader{bytes.substr(body.size())}.fixed() != packed::checksum(body)) invalid();
    auto pool = header.block();
    Reader r{header.block()};
    header.finish();
    for (auto p : {&maxKey, &maxSyllable, &maxChinese, &maxWritten, &maxGlossLength, &maxToneBytes})
        *p = r.bounded(UINT32_MAX);
    entries.rows.read(r);
    entries.pool = pool;
    chineseWords.rows.read(r);
    for (auto map : {&spellings, &markedWords, &shortKeys, &hanWords, &aliases, &syllables,
                     &markedSyllables, &handExtensions}) map->load(r, entries.size());
    chineseKeys.load(r, chineseWords.size());
    spellingPrefixes.load(r, entries.size(), &spellings);
    markedPrefixes.load(r, entries.size(), &markedWords);
    for (auto index : {&nasalWords, &markedNasalWords, &yeTones, &nasalShortKeys, &nasalSyllables,
                       &markedNasalSyllables}) loadVariants(r, *index, entries.size());
    loadVariants(r, nasalChinese, chineseWords.size());
    loadInitials(r, variantInitials, entries.size());
    PackedHand::load(r, handwriting, entries);
    chineseWritten.rows.read(r);
    glossPrefixes.rows.read(r);
    lexicalIds.load(r, pool, entries.size());
    for (auto n = r.count(); n; --n) {
        auto key = pooled(r, pool);
        standardHan.emplace(std::move(key), r.id(entries.size()));
    }
    for (auto map : {&partsOfSpeech, &accents, &contextForms}) {
        for (auto n = r.count(); n; --n) {
            auto key = pooled(r, pool);
            map->emplace(std::move(key), pooled(r, pool));
        }
    }
    for (auto n = r.count(); n; --n) verbIds.emplace(pooled(r, pool));
    glossEntries.load(r, pool, entries.size());
    PackedChinese::load(r, chinesePronunciations, pool);
    rankedPredictions = r.byte();
    if (rankedPredictions) {
        predictionFrequency.resize(entries.size());
        for (auto& f : predictionFrequency) f = r.number();
    }
    for (auto n = r.count(); n; --n) {
        auto& arcs = ngrams[pooled(r, pool)];
        for (auto i = r.count(); i; --i) arcs.push_back({r.id(entries.size()), r.number()});
    }
    for (auto n = r.count(); n; --n) {
        auto& arcs = syllableArcs[pooled(r, pool)];
        for (auto i = r.count(); i; --i) arcs.push_back({pooled(r, pool), r.number()});
    }
    for (auto n = r.count(); n; --n) {
        auto& sense = syllableSenses[pooled(r, pool)];
        sense.gloss = pooled(r, pool);
        sense.lexemeId = pooled(r, pool);
        sense.han = pooled(r, pool);
        sense.plainHanLoan = r.byte();
        for (auto i = r.count(); i; --i) sense.joinedRanges.push_back(r.bounded(INT_MAX));
    }
    r.finish();
}

Lexicon::Lexicon(Image image) : impl_(new Impl(std::move(image))) {}
std::string Lexicon::pack() const { return impl_->pack(); }

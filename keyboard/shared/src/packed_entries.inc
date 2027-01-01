// Included after Entry in lexicon.cpp. Return lightweight views into the
// shared spelling/gloss pool. Reading all entries over a long session must
// not silently repopulate a second dictionary on the heap.
struct StoredText : std::string_view {
    StoredText(std::string_view s = {}) : std::string_view(s) {}
    operator std::string() const { return std::string(data(), size()); }
};

struct EntryView {
    StoredText id, word, meaning, han, shortMeaning, diacritic, lastSyllable;
    uint64_t frequency;
    size_t hanSenseGroup;
    int hanLength;
    bool plainHanLoan;
    std::vector<int> joinedRanges;

    explicit EntryView(const Entry& e)
        : id(e.id), word(e.word), meaning(e.meaning), han(e.han), shortMeaning(e.shortMeaning),
          diacritic(e.diacritic), lastSyllable(e.lastSyllable), frequency(e.frequency),
          hanSenseGroup(e.hanSenseGroup), hanLength(e.hanLength), plainHanLoan(e.plainHanLoan),
          joinedRanges(e.joinedRanges), source(&e) {}

    EntryView(packed::Reader r, size_t count, std::string_view bytes) : pool(bytes) {
        frequency = r.number();
        for (auto* field : {&id, &word, &meaning, &han, &shortMeaning, &diacritic, &lastSyllable})
            *field = packed::Reader{pool.substr(r.id(pool.size()))}.block();
        hanSenseGroup = r.id(count);
        hanLength = r.bounded(INT_MAX);
        plainHanLoan = r.byte();
        for (auto n = r.count(); n; --n) joinedRanges.push_back(r.bounded(hanLength));
        if (joinedRanges.size() % 2) packed::invalid();
        extra = r;
    }
    StoredText output(Mode mode, Orthography style) const {
        return mode == Mode::Han ? han : style == Orthography::Diacritic ? diacritic : word;
    }

    // Han spelling variants are not needed while typing Latin letters.
    Entry hanForms() const {
        if (source) return *source;
        auto r = extra;
        Entry e{};
        for (auto* series : {&e.units, &e.variants}) {
            for (auto n = r.count(); n; --n) {
                auto unit = r.symbols();
                if (unit.empty()) packed::invalid();
                series->push_back(std::move(unit));
            }
        }
        for (auto n = r.count(); n; --n)
            e.writtenForms.push_back(packed::Reader{pool.substr(r.id(pool.size()))}.text());
        r.finish();
        return e;
    }
    bool extends(const Query& q) const {
        return source ? source->extends(q) : hanForms().extends(q);
    }
    bool matchesVariants(const Query& q, size_t begin, size_t end) const {
        return source ? source->matchesVariants(q, begin, end) : hanForms().matchesVariants(q, begin, end);
    }
private:
    const Entry* source = nullptr;
    std::string_view pool;
    packed::Reader extra{};
};

struct EntryTable : std::vector<Entry> {
    packed::Rows rows;
    std::string_view pool;
    using std::vector<Entry>::operator[];
    size_t size() const { return rows.size() ? rows.size() : std::vector<Entry>::size(); }
    // Sorting a crowded reverse lookup needs only the first varint.
    std::string_view idAt(size_t id) const {
        if(!rows.size())return std::vector<Entry>::at(id).id;
        auto r=rows.row(id); r.number();
        return packed::Reader{pool.substr(r.id(pool.size()))}.block();
    }
    uint64_t frequencyAt(size_t id) const {
        if (rows.size()) return rows.row(id).number();
        return std::vector<Entry>::at(id).frequency;
    }
    EntryView operator[](size_t id) const {
        if (!rows.size()) return EntryView(std::vector<Entry>::at(id));
        return EntryView(rows.row(id), rows.size(), pool);
    }
};

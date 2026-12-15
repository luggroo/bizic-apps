"""Attribute bytes read and net C++ allocations at each mapped decode step."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SRC = HERE.parents[1] / "shared/src"


def instrument(out):
    # Only instrument a disposable copy. Reuse the single-threaded glibc
    # counter from the feature ablation, without changing the runtime.
    for path in SRC.iterdir():
        if path.is_file():
            shutil.copyfile(path, out / path.name)
    hand = out / "handwords.hpp"
    hand.write_text(hand.read_text().replace("private:", "public:"))
    file = out / "lexicon_packed.inc"
    head, sep, tail = file.read_text().partition("Lexicon::Impl::Impl(Image source)")
    assert sep
    def replace(a, b):
        nonlocal tail
        assert tail.count(a) == 1, a
        tail = tail.replace(a, b)

    replace("    header.finish();", r'''    header.finish();
    size_t left = r.data.size(), previous = current();
    std::printf("frame\t%zu\t0\nstrings\t%zu\t0\n", image.size - left - pool.size(), pool.size());
    auto mark = [&](const char* name) {
        std::printf("%s\t%zu\t%zu\n", name, left - r.data.size(), current() - previous);
        left = r.data.size();
        previous = current();
    };''')
    for start, names, call in [
        ("for (auto map : {&spellings", "spellings markedWords shortKeys hanWords aliases syllables markedSyllables handExtensions",
         "map->load(r, entries.size());"),
        ("for (auto index : {&nasalWords", "nasalWords markedNasalWords yeTones nasalShortKeys nasalSyllables markedNasalSyllables",
         "loadVariants(r, *index, entries.size());"),
    ]:
        code = tail[tail.index(start):tail.index(call) + len(call)]
        replacement = []
        for name in names.split():
            stmt = call.replace("map->", name + ".").replace("*index", name)
            replacement.append(f'{stmt} mark("{name}");')
        replace(code, "\n    ".join(replacement))
    for before, label in [
        ("chineseWords.load", "entries"), ("spellings.load", "chineseWords"),
        ("spellingPrefixes.load", "chineseKeys"), ("markedPrefixes.load", "spellingPrefixes"),
        ("loadVariants(r, nasalWords", "markedPrefixes"), ("loadInitials(r, variant", "nasalChinese"),
        ("PackedHand::load", "variantInitials"), ("chineseWritten.rows", "handwriting"),
        ("glossPrefixes.rows", "chineseWritten"), ("lexicalIds.load", "glossPrefixes"),
        ("for (auto map : {&partsOfSpeech", "ids_standardHan"),
        ("for (auto n = r.count(); n; --n) verbIds", "pos_accents_context"), ("glossEntries.load", "verbs"),
        ("PackedChinese::load", "glossKeys"), ("rankedPredictions =", "pronunciations"),
        ("r.finish();", "predictions"),
    ]:
        replace("    " + before, f'    mark("{label}");\n    ' + before)
    # Force every lazy row exactly once and report its heap separately.
    replace("    r.finish();", r'''    r.finish();
    auto warm = [](const auto& rows, const char* label) {
        size_t base = current();
        for (size_t i = 0; i < rows.size(); ++i) (void)rows[i];
        std::fprintf(stderr, "%s: %zu rows, +%zu bytes\n", label, rows.size(), current() - base);
        std::printf("%s\t0\t%zu\n", label, current() - base);
    };
    warm(chineseWords, "allChinese");
    warm(handwriting.words, "allHand");''')
    file.write_text(head + sep + tail)
    counter = (HERE / "features/measure.cpp").read_text().split('#include "lexicon.cpp"')[0]
    (out / "probe.cpp").write_text(counter + (out / "lexicon.cpp").read_text() + r'''
#include "mapped_index.hpp"
int main(int argc, char** argv) {
    if (argc != 2) return 1;
    auto source = tujia::mapIndex(argv[1]);
    size_t start = current();
    tujia::Lexicon dict(std::move(source));
    std::printf("total\t0\t%zu\n", current() - start);
}
''')


def main(path):
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        instrument(work)
        subprocess.run([os.getenv("CXX", "g++"), "-std=c++17", "-O2", "-DBIZIC_EXPERIMENT=1",
                        "-DBIZIC_PACKED=1", "probe.cpp", "-o", "sections"], cwd=work, check=True)
        rows = subprocess.check_output([work / "sections", path], text=True).splitlines()
        parsed = [line.split("\t") for line in rows]
        assert sum(int(r[1]) for r in parsed) == path.stat().st_size
        other = int(parsed[-1][2]) - sum(int(r[2]) for r in parsed[:-1])
        assert other >= 0
        print("section\tmapped_bytes\tconstructor_heap_bytes\toptional_cache_bytes")
        for label, file, heap in parsed[:-1]:
            lazy = label.startswith("all")
            print(label, file, 0 if lazy else heap, heap if lazy else 0, sep="\t")
        print("other", 0, other, 0, sep="\t")


if __name__ == "__main__":
    main(Path(sys.argv[1]))

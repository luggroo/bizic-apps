"""Check every OV spelling, sense, derived suffix and ordered pair of source IDs."""

import sys
from collections import defaultdict
from pathlib import Path

folder = Path(sys.argv[1])
expected = defaultdict(set)
composed = {}
proof = {}
whole = set()
for row in (folder / "ov.tsv").read_text().splitlines():
    key, gloss, word, source, ids, evidence = row.split("\t")
    assert evidence, row
    if source == "composed":
        assert len(ids.split()) == 2 and gloss not in composed, row
        composed[gloss] = ids
        proof[gloss] = evidence
    else:
        assert source in {"dictionary", "alias"} and len(ids.split()) == 1, row
        whole.add(gloss)
    expected[key].add((word, gloss))

assert whole.isdisjoint(composed)
assert not {"喝肉", "穿水", "吃书", "吃人", "听鞋", "种竹笋", "做牛", "看见衣服"} & composed.keys()
assert composed["买米"] == "w2706 w1754"
assert composed["卖米"] == "w2706 w1411"
assert composed["洗苹果"] == "w1737 w2373"
assert composed["洗裤子"] == "w1167 w2615"
assert "parallel:dictionary:w2074" in proof["洗裙子"]
assert proof["煎鸡蛋"].startswith("grammar:")
assert proof["背柴"].startswith("corpus:")
assert proof["种棉花"].startswith("corpus:")

# Rime's public candidate API exposes only text and comment. Check both
# source IDs in the packaged shards as well as testing the real Lua suffixes.
native = sys.argv[2:] == ["--native"]
if not native:
    indexed = {}
    for shard in (folder.parent / "Desktop/lua").glob("bizic_idx_*.lua"):
        for line in shard.read_text(encoding="utf8").splitlines():
            if "‹组›" not in line:
                continue
            exact, extra = line.split("#")
            assert "‹组›" not in extra
            key, *hits = exact.split("\t")
            for hit in hits:
                _, accent, _, note, _, ids = hit.split("|")
                if note.endswith("‹组›"):
                    label = note.removesuffix("‹组›")
                    assert label not in indexed and (accent, label) in expected[key], hit
                    indexed[label] = ids
    assert indexed == composed

engines = ("native",) if native else ("core", "rime")
for engine in engines:
    first = 0
    tested = set()
    suffixed = set()
    for row in (folder / engine).read_text().splitlines():
        code, *fields = row.split("\t")
        key = code.split()[-1]
        suffix = key not in expected
        if suffix:
            key = key.removesuffix("le" if engine == "core" else "-lie")
        candidates = []
        for field in fields:
            if "|" not in field:
                continue
            word, gloss, *ids = field.split("|")
            gloss = gloss.strip()
            if suffix:
                if not word.endswith("-lie"):
                    continue
                word = word.removesuffix("-lie")
                gloss = gloss.removesuffix("了" if engine == "core" else " · 了")
            label = gloss.removesuffix("‹组›")
            if label in composed:
                if engine == "core":
                    assert ids == [composed[label]], (label, ids)
                else:
                    assert gloss.endswith("‹组›"), field
            candidates.append((word, label))
        wanted = expected[key]
        if suffix:
            wanted = {(w, g) for w, g in wanted if g in composed}
            suffixed.add(key)
        else:
            first += bool(candidates) and candidates[0] in wanted
            tested.add(key)
            if engine != "core":
                # All exact hits, including unrelated homophones, precede guesses.
                flags = [g in composed for _, g in candidates]
                assert flags == sorted(flags), row
        missing = wanted.difference(candidates)
        assert not missing, (engine, code, missing, candidates)
    assert tested == set(expected)
    assert suffixed == set((folder / "composed").read_text().splitlines())
    print(engine, len(tested), "covered,", first, "ranked first,", len(suffixed), "suffix keys")

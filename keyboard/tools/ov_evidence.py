"""Read northern lexical senses and aligned OV witnesses at build time."""

import gzip
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "keyboard/shared/bundle/Assets"


def mandarin_readings():
    han = defaultdict(dict)
    table = ROOT / "keyboard/tools/data/mandarin.tsv"
    for line in table.read_text(encoding="utf8").splitlines():
        pinyin, gloss, weight = line.split("\t")
        han[gloss][pinyin] = int(weight)
    for line in (ASSETS / "gloss-pinyin.tsv").read_text(encoding="utf8").splitlines()[1:]:
        gloss, pinyin = line.split("\t")
        han[gloss].setdefault(re.sub("[^a-z]", "", pinyin.lower()), 0)
    return han


def senses(text):
    # Keep qualifiers out of the index, including lists inside parentheses.
    text = re.sub(r"（[^）]*）|\([^)]*\)", "", text)
    return {g.strip() for g in re.split("[；;，、,/／]", text) if g.strip()}


def lexical_sources(records):
    with gzip.open(ROOT / "site/dictionary.json.gz", "rt", encoding="utf8") as fp:
        return northern_senses(records, json.load(fp)["words"])


def northern_senses(records, words):
    """Match primary witnesses by ID, not a merged entry's union of POS tags."""
    # The same northern word list supplies both slots. Other northern sources
    # remain available for whole expressions in the keyboard's reviewed table.
    return {
        w["id"]: (w["pos"], senses(w["zh"]), w["en"])
        for w in words
        if w["id"] in records and w["dialect"] == "北部"
        and w["source"] == "brassett-2004" and w["pos"] in {"vt.", "n.", "n+vt."}
    }


def grammar_pairs(markdown):
    north = markdown.split("# 南部土家语", 1)[0]
    lines = north.splitlines()
    for i, line in enumerate(lines):
        if not line.startswith("| 逐词 |") or i < 3 or not lines[i - 3].startswith("| 拼音 |"):
            continue
        forms, glosses = [
            [s.strip(" []，,。.") for s in row.strip("|").split("|")[1:]]
            for row in (lines[i - 3], line)
        ]
        if len(forms) != len(glosses):
            continue
        for j in range(len(forms) - 1):
            k = j + 1
            # N + numeral + classifier is one object (e.g. 鸡蛋 两 量词 煎).
            if (k + 2 < len(forms) and glosses[k + 1] == "量词"
                    and re.fullmatch("[一二两三四五六七八九十百千万]+", glosses[k])):
                k += 2
            yield forms[j], forms[k], glosses[j], glosses[k], f"grammar:{i + 1}"


def corpus_pairs(corpus):
    for example in corpus:
        if example.get("dialect") != "北部" or not any(
            "龙山" in point for point in example.get("locations", [])
        ):
            continue
        for spelling in example.get("spellings", []):
            # Require adjacent independent words. Do not join across punctuation
            # or extract a verb stem from inside a longer word.
            tokens = spelling.get("ye", "").lower().split()
            for a, b in zip(tokens, tokens[1:]):
                yield (a.lstrip("“‘（("), b.rstrip("，。！？,.!?；;”’）)"),
                       example["title"], example["id"])


def witnesses(records, lexicon, nouns, verbs):
    """Index attested neighbours, never search the noun × verb space."""
    def by_form(entries):
        index = defaultdict(list)
        for rid, gloss in entries:
            index[records[rid][1]].append((rid, gloss))
        return index

    objects, predicates = by_form(nouns), by_form(verbs)
    found = defaultdict(set)

    def match(o, v, source, *, glosses=None, translation=None):
        for oi, og in objects.get(o, ()):
            for vi, vg in predicates.get(v, ()):
                if (og, vg) == glosses or (translation and vg + og in translation):
                    found[oi, vi, og, vg].add(source)

    for rid, (pos, meanings, _) in lexicon.items():
        forms = records[rid][1].split()
        if pos == "n+vt." and len(forms) == 2:
            match(*forms, f"dictionary:{rid}", translation=meanings)
    markdown = (ROOT / "docs/reference-grammar.md").read_text(encoding="utf8")
    for o, v, og, vg, ref in grammar_pairs(markdown):
        match(o, v, ref, glosses=(og, vg))
    with gzip.open(ROOT / "site/data.json.gz", "rt", encoding="utf8") as fp:
        for o, v, title, rid in corpus_pairs(json.load(fp)["corpus"]):
            match(o, v, f"corpus:{rid}", translation=title)
    return found

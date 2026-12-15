#!/usr/bin/env python3
"""Prepare Mandarin input keys with syllable boundaries for dictionary glosses."""
import argparse
import re
import sys
import tempfile
from pathlib import Path

from ime_dictionary_index import keyboard_rows
from import_mandarin import PINYIN, PYPINYIN, ROOT, checked


ASSETS = ROOT / "shared/bundle/Assets"
HAN_GLOSS = re.compile(r"[〇\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0002ee5f"
                       r"\U0002f800-\U0002fa1f\U00030000-\U0003347f]+")


def glosses(meaning):
    # Match the lexical gloss boundaries in shared/src/lexicon.cpp.
    part = []
    depth = 0
    for char in meaning:
        if char in "（(":
            depth += 1
        elif depth and char in "）)":
            depth -= 1
        elif not depth:
            if char in "、，,；;／/":
                yield "".join(part).strip()
                part.clear()
            else:
                part.append(char)
    if not depth:
        yield "".join(part).strip()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("pypinyin", type=Path, help="pypinyin-0.55.0 wheel")
    cli.add_argument("--out", type=Path, default=ASSETS / "gloss-pinyin.tsv")
    args = cli.parse_args()
    chinese, equivalents = set(), set()
    for row, _ in keyboard_rows(ASSETS / "words.tsv", ASSETS / "northern-words.tsv"):
        if row["kind"] == "zh":
            chinese.add(row["recommended"])
        elif row["kind"] in {"tujia", "phonetic", "phrase"} and not row["word"].startswith("-"):
            equivalents.update(gloss for gloss in glosses(row["meaning"]) if HAN_GLOSS.fullmatch(gloss))

    with tempfile.TemporaryDirectory() as temp, checked(args.pypinyin, PYPINYIN) as wheel:
        wheel.extractall(temp)
        sys.path.insert(0, temp)
        from pypinyin import lazy_pinyin

        with args.out.open("w", encoding="utf-8", newline="\n") as stream:
            stream.write("han\tpinyin\n")
            for gloss in sorted(equivalents):
                if len(gloss) == 1 and gloss in chinese:
                    continue
                syllables = lazy_pinyin(gloss)
                if len(syllables) == len(gloss) and all(PINYIN.fullmatch(s) for s in syllables):
                    stream.write(f"{gloss}\t" + "'".join(syllables) + "\n")


if __name__ == "__main__":
    main()

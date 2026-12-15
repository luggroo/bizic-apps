"""Compile input-only OV suggestions. The source dictionary is never modified."""

import re
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

from ov_evidence import lexical_sources, mandarin_readings, senses, witnesses


@dataclass(frozen=True)
class Phrase:
    code: str
    label: str
    ids: tuple
    source: str
    evidence: tuple
    # An independently recorded expression retains its own ID. It can also
    # have a matching decomposition for suffixes, without changing its spelling.
    components: tuple = ()


def read_frames(path):
    classes, preferred, frames, attested = {}, {}, {}, {}
    for line in path.read_text(encoding="utf8").splitlines():
        if not line or line.startswith("#"):
            continue
        kind, key, value, *args = line.split()
        if kind == "noun":
            classes[key] = (re.compile(value), re.compile(args[0] if args else ".*"))
        elif kind == "prefer":
            preferred[key] = value
        elif kind == "attested":
            attested[key] = value.split(",")
        elif kind == "verb":
            frames[key, value] = args[0].split(",")
        else:
            raise ValueError(line)
    for group in [*attested.values(), *frames.values()]:
        unknown = set(group) - classes.keys()
        if unknown:
            raise ValueError(f"Unknown noun classes: {sorted(unknown)}")
    return classes, preferred, frames, attested


def noun_sense(row, primary, english, classes, preferred, readings):
    # Use one head gloss per witness. Allow a reviewed short gloss such as
    # 红薯 for 甘薯 only when it is explicitly linked to this sense.
    for g in dict.fromkeys([row[9], *sorted(primary & senses(row[3]))]):
        if g not in readings or (g not in primary and preferred.get(g) != row[0]):
            continue
        for category, (zh, en) in classes.items():
            if zh.fullmatch(g) and en.fullmatch(english):
                return category, g
    return None


def decompose(records, rid, objects, verb):
    # Match this entry's actual noun, even if free examples prefer a synonym.
    for noun in objects:
        if all(records[rid][col].replace(" ", "") == records[noun][col] + records[verb][col]
               for col in (1, 11)):
            return noun, verb
    return ()


def compile_phrases(records, hosts, frames=None, *, readings=None):
    path = frames or Path(__file__).parent / "data/ov-frames.tsv"
    classes, preferred, productive, attested = read_frames(path)
    readings = mandarin_readings() if readings is None else readings
    lexicon = lexical_sources(records)
    gloss_ids = defaultdict(list)
    by_class = defaultdict(dict)
    nouns, verbs = [], []
    wanted = set(attested) | {g for _, g in productive}
    for order, (rid, row) in enumerate(records.items()):
        if row[8] != "tujia" or row[1].startswith("-") or not row[1] or not row[11]:
            continue
        glosses = senses(row[3]) | senses(row[9])
        for g in glosses:
            gloss_ids[g].append(rid)
        if rid not in lexicon:
            continue
        pos, primary, english = lexicon[rid]
        if pos == "vt." and rid in hosts:
            for g in sorted(primary & glosses & wanted):
                if g in readings:
                    verbs.append((rid, g))
        elif pos == "n.":
            sense = noun_sense(row, primary, english, classes, preferred, readings)
            if sense:
                category, g = sense
                nouns.append((rid, g))
                choices = by_class[category].setdefault(g, {})
                choices[rid] = (preferred.get(g) == rid, int(row[7] or 0), -order)

    for g, i in preferred.items():
        if (i, g) not in nouns:
            raise ValueError(f"Check noun sense {i} {g}")
    for v, vg in productive:
        if (v, vg) not in verbs:
            raise ValueError(f"Check northern transitive sense and verb host {v} {vg}")
    evidence = witnesses(records, lexicon, nouns, verbs)
    best = {}

    def offer(o, v, og, vg, category):
        label = vg + og
        refs = tuple(sorted(evidence.get((o, v, og, vg), ())))
        score = (len(refs), by_class[category][og][o])
        if label not in best or score > best[label][0]:
            best[label] = (score, o, v, og, vg, category, refs)

    # Choose one noun per meaning before extending any frame. An observed
    # pair can outrank that default, but cannot create another productive frame.
    for (v, vg), categories in productive.items():
        for category in categories:
            if not by_class[category]:
                raise ValueError(f"Empty noun class: {category}")
            for og, choices in by_class[category].items():
                offer(max(choices, key=choices.get), v, og, vg, category)
    parallels = defaultdict(set)
    for (o, v, og, vg), sources in evidence.items():
        for category in productive.get((v, vg), attested.get(vg, ())):
            if o in by_class[category].get(og, {}):
                offer(o, v, og, vg, category)
                parallels[v, vg, category].update(sources)

    def code(g):
        # 削皮 uses xiāo, not the generic reading xuē.
        return "xiao" if g == "削" else max(readings[g], key=readings[g].get)

    guesses = []
    for label, (_, o, v, og, vg, category, refs) in best.items():
        key = code(vg) + code(og)
        # Resolve each Han sense independently. A whole 卖鱼 cannot hide 买鱼.
        exact = gloss_ids[label]
        origin = "dictionary"
        if not exact and label == "吃东西":
            alias = "han-tujia-85-f8914bb80cee28"
            if alias not in gloss_ids["吃食"]:
                raise ValueError("Check 吃食 alias")
            exact, origin = [alias], "alias"
        if exact:
            for rid in exact:
                pair = decompose(records, rid, by_class[category][og], v)
                yield Phrase(key, label, (rid,), origin, (f"{origin}:{rid}",), pair)
        else:
            # Analogies must never be presented as direct attestations.
            if not refs:
                examples = sorted(parallels[v, vg, category])
                refs = (f"frame:{v}/{category}", *(f"parallel:{r}" for r in examples))
            guesses.append(Phrase(key, label, (o, v), "composed", refs, (o, v)))
    yield from guesses


def render(phrase, records, col):
    return " ".join(records[i][col] for i in phrase.ids)

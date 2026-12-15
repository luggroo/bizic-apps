"""Build the standalone Rime files from the checked-out keyboard snapshot."""

import json
import os
import re
import shutil
import sys
from collections import Counter, defaultdict
from pathlib import Path

from schemas import write_schemas

here = Path(__file__).resolve().parent
root = here.parents[1]
sys.path.insert(0, str(root / "keyboard/tools"))
from check_ipa import check_generated_ipa
from default_ipa import PROFILE, converter_rules
from ov_evidence import mandarin_readings
from ov_phrases import compile_phrases, render
from language_rules import IPA, SUFFIX, direct_menus, endings, shortcuts, trans

assets = root / "keyboard/shared/bundle/Assets"
app = root / "keyboard/app/src/main/assets"
out = Path(os.environ.get("BIZIC_OUT", here / "dist"))
lua = out / "lua"
lua.mkdir(parents=True, exist_ok=True)


def rows(p):
    for s in p.read_text(encoding="utf-8").splitlines():
        yield s.split("\t")


def norm(s):
    return re.sub("[^a-z]", "", s.lower())


def q(s):
    return json.dumps(s, ensure_ascii=False)


hosts = {r[0] for r in rows(app / "verb-hosts.tsv") if r[3] == "1"}
han = mandarin_readings()
records = {}
exact_phrases = set()
index = defaultdict(dict)


def put(code, rec, rank):
    if code and (rec not in index[code] or rank > index[code][rec]):
        index[code][rec] = rank


count = 0
for f in ("words.tsv", "northern-words.tsv"):
    for r in rows(assets / f):
        if r[0] == "stedt-rn-455031" or r[8] != "tujia" or not r[1] or not r[11]:
            continue
        count += 1
        id, y, plain, a = r[0], r[1], r[10], r[11]
        gloss = (r[9] or r[3].split("；")[0])[:22]
        freq = int(r[7] or 0)
        score = (
            min(freq, 110) * 15
            - 150 * (r[14] == "plainHanLoan")
            - 55 * y.startswith("-")
            + 10 * (f == "words.tsv")
        )
        rec = (y, a, gloss, id in hosts, "")
        put(norm(y), rec, score + 3000)
        put(norm(plain), rec, score + 1900)
        records[id] = r
        for n, g in enumerate(dict.fromkeys([gloss] + re.split("[；;，、]", r[3]))):
            h = re.split("[（(]", g)[0].strip()
            if not h:
                continue
            for p, w in han.get(h, {}).items():
                if p and len(h) > 1:
                    exact_phrases.add(p)
                if p:
                    put(
                        p,
                        (y, a, h[:22], id in hosts, ""),
                        score + min(700, w) + (400 if not n else 0),
                    )
# Shared phrase projection. Keep productive guesses out of prefix completions.
projection = list(compile_phrases(records, hosts, readings=han))
# Generate short completions only when there is room, without loading a large trie on iOS.
best = defaultdict(list)
for k, v in index.items():
    top = max(v, key=v.get)
    for i in range(1, min(len(k), 6)):
        best[k[:i]].append((v[top] - len(k) * 20, top))
print("OV by origin", Counter(p.source for p in projection))
for phrase in projection:
    label = phrase.label
    if phrase.source == "composed":
        label += "‹组›"
    # A composed row has two IDs. A whole entry has its own ID first,
    # optionally followed by the matching object and verb for suffixes.
    ids = phrase.ids if phrase.source == "composed" else phrase.ids + phrase.components
    rec = (
        render(phrase, records, 1),
        render(phrase, records, 11),
        label,
        phrase.ids[0] in hosts and not phrase.components,
        " ".join(ids),
    )
    prior = index[phrase.code].get((*rec[:3], phrase.ids[0] in hosts, ""), 0)
    # Keep even an unrelated exact homophone ahead of a guess.
    put(phrase.code, rec, 6000 + prior if phrase.source != "composed" else -1000)
    exact_phrases.add(phrase.code)
# A complete OV input must not be reinterpreted as a suffix on a shorter homophone.
(lua / "bizic_ov.lua").write_text(
    "return {hosts={\n"
    + "".join(
        "[" + q(rid) + "]=true,\n"
        for rid in sorted({p.components[-1] for p in projection if p.components})
        if rid in hosts
    )
    + "},codes={\n"
    + "".join(
        "[" + q(code) + "]=true,\n" for code in sorted({x.code for x in projection})
    )
    + "}}\n"
)
buckets = defaultdict(list)


def line(rec):
    y, a, g, verb, ids = rec
    return "|".join([y, a, trans(y), g.replace("|", "/"), "v" if verb else "n", ids])


for k in sorted(index.keys() | best.keys()):
    hits = sorted(index.get(k, {}), key=index[k].get, reverse=True)
    seen = set()
    exact = []
    extra = []
    for rec in hits:
        if rec[:3] in seen:
            continue
        seen.add(rec[:3])
        exact.append(line(rec))
    if len(exact) < 3 and k not in exact_phrases:
        for _, rec in sorted(best[k], reverse=True):
            if rec[:3] in seen or rec[0].startswith("-"):
                continue
            seen.add(rec[:3])
            extra.append(line(rec))
            if len(extra) + len(exact) >= 3:
                break
    buckets[k[0]].append(k + "\t" + "\t".join(exact) + "#" + "\t".join(extra))
for letter, data in buckets.items():
    raw = "\n" + "\n".join(data) + "\n"
    assert "]===]" not in raw
    (lua / ("bizic_idx_" + letter + ".lua")).write_text(
        "return [===[\n" + raw + "]===]\n"
    )
print(count, "rows", len(index), "keys", len(buckets), "shards")
# Generate data only. Lua retains control of the Rime menu and key events.
def lua_table(obj):
    if isinstance(obj, dict):
        rows = [f"[{q(k)}]={lua_table(v)}" for k, v in obj.items()]
        return "{\n" + ",\n".join(rows) + "\n}"
    if isinstance(obj, (list, tuple)):
        return "{" + ",".join(map(lua_table, obj)) + "}"
    return q(obj)


suffixes = {
    "ipa_separator": PROFILE["suffixSeparator"],
    "rows": [row[:5] for row in endings()],
    "nominal": dict.fromkeys(SUFFIX["nominal"], True),
    "terminal": dict.fromkeys(SUFFIX["terminal"], True),
    "special": {a+"-"+b: [g, sep] for a, b, g, sep in SUFFIX["special"]},
    "separators": SUFFIX["separators"],
    "prefixes": SUFFIX["modalPrefixes"],
}
keys = {"codes": shortcuts(), "vowels": IPA["vowels"], "menus": direct_menus()}
for module, values in (("endings", suffixes), ("codes", keys)):
    (lua / f"bizic_{module}.lua").write_text(
        "return " + lua_table(values) + "\n", encoding="utf-8"
    )
for f in here.glob("bizic*.lua"):
    shutil.copy(f, lua / f.name)
check_generated_ipa(lua, converter_rules())
write_schemas(out)

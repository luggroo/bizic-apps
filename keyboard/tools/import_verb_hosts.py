"""Export documented northern verb hosts and homographs from the dictionary snapshot."""
import gzip
import json
import re
import unicodedata
import sys
from pathlib import Path
from ime_dictionary_index import keyboard_rows

# Inputs come from one bizic-dictionary revision: site/dictionary.json.gz,
# site/lexical-reviews.js and docs/reference-grammar.md, respectively.
def plain(form):
    return "".join(c for c in unicodedata.normalize("NFD", form)
                   if not unicodedata.combining(c) and c.isalpha())


def grammar_pairs(markdown):
    start = markdown.index("| 意义 | 基本式（多为性质动词） | 派生形容词 |")
    table = markdown[start:].split("\n\n", 1)[0]
    basic, derived = set(), set()
    for line in table.splitlines()[2:]:
        meaning, short, long = line.strip("|").split("|")
        for column, forms in ((short, basic), (long, derived)):
            for form in re.findall(r"\*([^*]+)\*", column):
                forms.add((meaning.strip(), plain(form)))
    # The grammar also records the Brassett ci / ciba counterparts of qi / qiba.
    basic.add(("大", "ci"))
    derived.add(("大", "ciba"))
    basic.add(("黑", "langga"))
    derived.add(("黑", "langgadie"))
    basic.add(("青绿", "xinga"))
    derived.add(("青绿", "xingadie"))
    return basic, derived


assets = Path("shared/bundle/Assets")
source = json.loads(gzip.decompress(Path(sys.argv[1]).read_bytes()))
parts = {a["id"]: a.get("pos", "") for w in source["words"] for a in w.get("attestations", [])}
verbs = {"vt.", "vi.", "v.", "动词", "及物动词", "不及物动词"}
reviews = Path(sys.argv[2]).read_text().split("const LEXICAL_REVIEWS=", 1)[1]
reviewed = set(json.JSONDecoder().raw_decode(reviews)[0]["groups"]["property"].split())
basic, derived = grammar_pairs(Path(sys.argv[3]).read_text())
quality = {"adj", "adj.", "a.", "be", "be v.", "形容词", "性质动词", "性质词", "状态动词"}
rows = {}
for row, _ in keyboard_rows(assets/"words.tsv", assets/"northern-words.tsv"):
    if row["kind"] != "tujia" or not row["word"].isalpha():
        continue
    source_id = row["id"].split("@")[0]
    pos = parts.get(source_id, "")
    meanings = {g.strip().removesuffix("的") for g in re.split(r"[、，,；;／/]", row["meaning"])}
    meanings.add(row["shortGloss"].removesuffix("的"))
    identities = {(g, plain(row["diacritic"])) for g in meanings}
    host = pos in verbs
    if identities & derived:
        host = False
    elif identities & basic:
        host = True
    elif pos in quality or source_id in reviewed or source.get("wordAliases", {}).get(source_id) in reviewed:
        # A unit may contain more than one Han glyph for a single syllable.
        units = row["hanUnits"].split("|") if row["hanUnits"] else []
        host = host or 1 <= len(units) <= 2
    rows[row["id"]] = (row["word"], row["diacritic"], host, int(row["frequency"] or 0))
forms = {r[0] for r in rows.values() if r[2]}
for key, (ye, marked, verb, frequency) in sorted(rows.items()):
    if ye in forms:
        print(key, ye, marked, int(verb), frequency, sep="\t")

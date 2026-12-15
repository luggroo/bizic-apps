"""Shared Longshan display settings. Source records and literal IPA input stay verbatim."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "site/ipa-normalize.js"
PROFILE = json.JSONDecoder().raw_decode(
    SOURCE.read_text(encoding="utf8").split("const LONGSHAN_IPA =", 1)[1].lstrip()
)[0]
SUPERSCRIPTS = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")
TONES = {key: tuple(p.translate(SUPERSCRIPTS) for p in values)
         for key, values in PROFILE["tones"].items()}
PITCH = {key: values[0] for key, values in TONES.items()}
OUTPUT = {alias: group[0] for group in TONES.values() for alias in group}
if set(TONES) != set("xfrv") or len(OUTPUT) != sum(map(len, TONES.values())):
    raise ValueError("Longshan tone aliases must identify exactly one tone")
PITCH_PATTERN = re.compile("[⁰¹²³⁴⁵⁶⁷⁸⁹]+")
SYMBOLS = PROFILE["symbols"]
SYMBOL_PATTERN = re.compile("|".join(map(re.escape, sorted(SYMBOLS, key=len, reverse=True))))
BOUNDARY = re.compile(r"(?<=[^\s-])-(?=[^\s-])")


def candidate_ipa(text):
    if SYMBOLS:
        text = SYMBOL_PATTERN.sub(lambda m: SYMBOLS[m[0]], text)
    text = PITCH_PATTERN.sub(lambda m: OUTPUT.get(m[0], m[0]), text)
    return BOUNDARY.sub(lambda _: PROFILE["suffixSeparator"], text)


def converter_rules():
    js = (ROOT / "site/spelling-converter/rules.js").read_text(encoding="utf8")
    profile = json.JSONDecoder().raw_decode(js.split("globalThis.BizicDefaultIPA=", 1)[1])[0]
    if profile != PROFILE:
        raise ValueError("Stale IPA conversion table. Run make default-ipa.")
    return json.loads(js.split("globalThis.BizicSpellingRules = ", 1)[1].rstrip(";\n "))


RANKED = ROOT / "keyboard/tools/data/ipa"
TABLES = ("handwriting-ipa.tsv", "handwriting-tones.tsv", "ipa-completions.tsv")


def render(name):
    """Use pre-display inputs. Never use the previous build as a new source."""
    for line in (RANKED / name).read_text(encoding="utf8").splitlines():
        if not line or line.startswith("#"):
            yield line
            continue
        fields = line.split("\t")
        if name == "ipa-completions.tsv":
            mask, raw, gloss = fields
            value = candidate_ipa(raw)
            if mask == "3" and value != raw:
                # Shared candidates must not change the southern reading.
                yield "\t".join(("1", value, gloss))
                yield "\t".join(("2", raw, gloss))
                continue
            if mask == "1":
                fields[1] = value
        else:
            col = 1 if name == "handwriting-ipa.tsv" else 2
            fields[col] = candidate_ipa(fields[col])
        yield "\t".join(fields)


def table_bytes(name):
    return ("\n".join(render(name)) + "\n").encode("utf8")


def check_keyboard_tables():
    converter_rules()
    for name in TABLES:
        if (ROOT / "keyboard/app/src/main/assets" / name).read_bytes() != table_bytes(name):
            raise ValueError(f"Stale keyboard IPA in {name}. Run make default-ipa.")

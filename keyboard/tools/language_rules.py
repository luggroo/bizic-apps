"""Keyboard projections of the spelling converter and language-rules.json."""

import json
import string
from default_ipa import PROFILE, converter_rules
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = json.loads((ROOT / "keyboard/tools/data/language-rules.json").read_text(encoding="utf-8"))
SUFFIX = DATA["suffixes"]
IPA = DATA["ipa"]


@lru_cache(None)
def syllables():
    rows = converter_rules()
    result = {}
    for ipa, ye, marked, _ in rows:
        # The reader prefers the direct spelling over the modern alias
        # (e.g. yi before i). Keep its default IPA unchanged.
        result.setdefault(ye, (ipa, marked))
    return result


@lru_cache(None)
def trans(ye):
    """Same shortest complete syllable segmentation as the reader and C++."""
    table = syllables()
    pieces = {len(ye): ""}
    for i in reversed(range(len(ye))):
        if ye[i] in " -":
            if i+1 in pieces:
                pieces[i] = (PROFILE["suffixSeparator"] if ye[i] == "-" else " ") + pieces[i+1]
            continue
        for j in range(i+1, min(len(ye), i+max_syllable())+1):
            if j in pieces and ye[i:j] in table:
                pieces[i] = table[ye[i:j]][0] + pieces[j]
                break
    return pieces.get(0, "")


@lru_cache(None)
def max_syllable():
    return max(map(len, syllables()))


def variants(base):
    return SUFFIX["alternates"].get(base, [base+t for t in SUFFIX["tones"]])


def endings():
    for base, gloss, tone, marked in SUFFIX["root"]:
        for i, ye in enumerate([base+tone] if tone else variants(base)):
            yield (base, gloss, ye, "" if i else marked or base, trans(ye),
                   base in SUFFIX["nominal"], False, bool(tone))
    for base, gloss, ye, marked in SUFFIX["modals"]:
        yield base, gloss, ye, marked, trans(ye), False, True, True


def conversions():
    for base in SUFFIX["converted"]:
        for form in [base, *variants(base)]:
            yield form, base
    for chain, forms in SUFFIX["convertedChains"].items():
        for form in forms:
            yield form, chain


def shortcuts():
    digits = list(IPA["digits"])
    entries = {**IPA["codes"], **IPA["shift"],
               **dict(zip(IPA["mobileDigits"], digits, strict=True)),
               **{str(i+1): v for i, v in enumerate(digits)}}
    if not all(k.isascii() and 0 < len(k) <= 3 for k in entries):
        raise ValueError("Rime accepts ASCII shortcuts of one to three keys")
    return dict(sorted(entries.items(), key=lambda entry: -len(entry[0])))


def direct_menus():
    """Ordered IPA alternatives and key hints for both Rime adapters."""
    codes = shortcuts()
    aliases, menus = {}, {}

    def offer(key, symbol):
        for n in range(1, len(key) + 1):
            menus.setdefault(key[:n], {})[symbol] = None

    def register(key):
        symbol = codes.get(key, key)
        aliases.setdefault(symbol, []).append(key)
        offer(key, symbol)
        if key.isupper():
            offer(key.lower(), symbol)

    for key in string.ascii_lowercase:
        register(key)
    for key in sorted(IPA["codes"], key=lambda k: (len(k), k)):
        if not (len(key) == 1 and key in string.ascii_lowercase):
            register(key)
    offer("h", codes["^h"])
    for key in (*IPA["shift"], *IPA["mobileDigits"]):
        register(key)
    for menu in menus.values():
        for symbol in list(menu):
            if symbol in "aeiouy":
                nasal = symbol + "\u0303"
                aliases[nasal] = [key + "~" for key in aliases[symbol]]
                menu[nasal] = None
    return {prefix: [(symbol, "" if aliases[symbol] == [symbol] else " / ".join(aliases[symbol]))
                     for symbol in menu] for prefix, menu in menus.items()}

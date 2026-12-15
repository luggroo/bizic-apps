"""Compare generated, northern Rime IPA against shared defaults, never source IPA."""
import re

from default_ipa import ROOT, PITCH, candidate_ipa


def check_generated_ipa(lua, rules):
    expected = {}
    for phone, ye, _, _ in rules:
        if not phone.endswith(PITCH[ye[-1]]):
            raise ValueError(f"Unexpected Longshan tone in converter: {ye} → {phone}")
        expected.setdefault(ye, phone)

    # Read the actual output, including aliases, OV suggestions and completions.
    forms = set()
    for shard in lua.glob("bizic_idx_*.lua"):
        for row in shard.read_text(encoding="utf8").splitlines():
            if "\t" not in row:
                continue
            key, items = row.split("\t", 1)
            for item in items.replace("#", "\t").split("\t"):
                if not item:
                    continue
                ye, _, ipa, gloss, _, _ = item.split("|")
                if candidate_ipa(ipa) != ipa or (ye in expected and ipa != expected[ye]):
                    raise ValueError(f"Rime IPA differs from converter: {key} {ye} → {ipa}")
                forms.add((ye, ipa, gloss))
    endings = (lua / "bizic_endings.lua").read_text(encoding="utf8")
    # The rows of the generated Lua table have five JSON-quoted fields.
    rows = re.findall(r'\{(?:"[^"]*",){2}"([^"]*)","[^"]*","([^"]*)"\}', endings)
    if not rows or any(candidate_ipa(phone) != phone or expected.get(ye, phone) != phone
                       for ye, phone in rows):
        raise ValueError("Missing or non-default IPA in Rime verb endings")

    android = ROOT / "keyboard/app/src/main/assets/ipa-completions.tsv"
    web = ROOT / "site/keyboard/ipa-completions.tsv"
    if web.read_bytes() != android.read_bytes():
        raise ValueError("Web and Android IPA candidate tables differ")
    north = set()
    for line in android.read_text(encoding="utf8").splitlines():
        if not line or line.startswith("#"):
            continue
        mask, phone, gloss = line.split("\t", 2)
        if mask == "1":
            if candidate_ipa(phone) != phone:
                raise ValueError(f"Non-default pitch or spelling in northern IPA candidate: {phone}")
            north.add((phone, gloss))
    for ye, gloss in (("ngaf", "我"), ("gaf", "吃"), ("duf", "毒"), ("bav", "看")):
        ipa = expected[ye]
        if (ipa, gloss) not in north or (ye, ipa, gloss) not in forms:
            raise ValueError(f"Missing shared IPA example: {ye} {ipa} {gloss}")
    print("IPA defaults agree across Rime, converter and Android/web examples")

"""Build or check default IPA outputs from the one Longshan profile."""
import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "keyboard/tools"))
from default_ipa import PITCH, PROFILE, TABLES, candidate_ipa, converter_rules, table_bytes

APP = ROOT / "keyboard/app/src/main"
SITE = ROOT / "site"


def build(write):
    stale = []

    def output(path, expected):
        if path.exists() and path.read_bytes() == expected.encode("utf8"):
            return
        if write:
            path.write_bytes(expected.encode("utf8"))
        else:
            stale.append(str(path.relative_to(ROOT)))

    def replace(path, pattern, value):
        text = path.read_text(encoding="utf8")
        updated, count = re.subn(pattern, lambda m: m[1] + value + m[2], text)
        if count != 1:
            raise ValueError(f"Expected one IPA example in {path}")
        output(path, updated)

    for tool in ("build-spelling-converter.cjs", "build-entry-pronunciations.cjs"):
        subprocess.run(["node", str(ROOT / "scripts" / tool), *([] if write else ["--check"])], check=True)

    for name in TABLES:
        text = table_bytes(name).decode("utf8")
        output(APP / "assets" / name, text)
        if name == "ipa-completions.tsv":
            output(SITE / "keyboard" / name, text)

    subprocess.run([sys.executable, "-B", str(ROOT / "keyboard/tools/generate_language_rules.py"),
                    *([] if write else ["--check"])], check=True)

    # Static examples shown before any dictionary has loaded. Explicit direct
    # input examples such as nga35 and nga24 deliberately remain literal.
    table = {}
    for ipa, ye, _, _ in converter_rules():
        table.setdefault(ye, ipa)
    example = "".join(table[key] for key in ("bif", "zix", "kar"))
    java = APP / "java/biz/tujia/ime"
    replace(java / "OutputForm.java", r'(IPA\("音标", ")[^"]+(", CandidateEngine)', example)
    icon = candidate_ipa("ɤ") + PITCH["f"]
    replace(java / "ToolbarIcon.java", r'(Mark.TYPE \? "Aa" : ")[^"]+(")', icon)
    replace(SITE / "keyboard/index.html", r'(<button id="ipaMode"[^>]*><span[^>]*>)[^<]+(</span>)', icon)
    rime = ROOT / "keyboard/rime"
    replace(rime / "macos/resources/conclusion.html", r'(<b>ngaf</b> 可得 )[^。]+(。)', table["ngaf"])
    guide = rime / "README.md"
    replace(guide, r'(\|音标词典\|ngaf\|)[^|]+(\|我\|)', table["ngaf"])
    replace(guide, r'(\|音标词典\|bav\|)[^|]+(\|看\|)', table["bav"])
    replace(guide, r'(音标词典按龙山默认值 )\d+( 显示升调)', PROFILE["tones"]["f"][0])
    verb = table["gaf"] + PROFILE["suffixSeparator"] + table["liex"]
    replace(guide, r'(例如 gaf-lie 得 )[^，]+(，chirou-lie)', verb)
    replace(guide, r'(，chirou-lie 得 )[^。]+(。)', table["sir"] + " " + verb)
    for language in ("values", "values-en", "values-zh"):
        replace(APP / "res" / language / "keyboard_setup.xml",
                r'(<item>bízīkǎ\|bifzixkar\|秘兹佧\|)[^<]+(</item>)', example)
    if stale:
        raise SystemExit("Run make default-ipa. Outdated default IPA in " + ", ".join(stale))
    print("Default IPA checked for dictionary, converter, Android, handwriting and browser", PITCH)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    build(parser.parse_args().write)

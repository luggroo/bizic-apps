"""Stage the same verb eligibility annotations as the app and browser."""
from pathlib import Path
import sys
import gzip
import json

KEYBOARD = Path(__file__).resolve().parents[1]


def annotated(glosses, hosts, experimental=False):
    result = glosses + "".join(
        f"@verb\t{row[0]}\n" for line in hosts.splitlines()
        if (row := line.split("\t"))[3] == '1'
    )
    if experimental:
        with gzip.open(KEYBOARD.parent / "site/dictionary.json.gz", "rt", encoding="utf-8") as f:
            source = json.load(f)
        pos = {a["id"]: a["pos"] for w in source["words"]
               for a in w.get("attestations", []) if a.get("pos")}
        for name in ("words.tsv", "northern-words.tsv"):
            path = KEYBOARD / "shared/bundle/Assets" / name
            for line in path.read_text(encoding="utf-8").splitlines():
                key = line.split("\t", 1)[0]
                part = pos.get(key.split("@")[0])
                if part:
                    result += f"@pos/{key}\t{part}\n"
    return result


if __name__ == "__main__":
    glosses = KEYBOARD / 'shared/bundle/Assets/gloss-pinyin.tsv'
    hosts = KEYBOARD / 'app/src/main/assets/verb-hosts.tsv'
    Path(sys.argv[1]).write_text(annotated(glosses.read_text(encoding='utf-8'),
                                           hosts.read_text(encoding='utf-8'), True), encoding='utf-8')

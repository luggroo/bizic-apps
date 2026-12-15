"""Isolated compatibility probe. Write staged TSVs, never update app assets."""

import sys
from pathlib import Path

from ov_phrases import compile_phrases, render


def stage(dst):
    root = Path(__file__).resolve().parents[1]
    assets = root / "shared/bundle/Assets"
    dst.mkdir(parents=True, exist_ok=True)
    words = (
        (assets / "words.tsv").read_text(encoding="utf8").rstrip("\n")
        + "\n"
        + (assets / "northern-words.tsv").read_text(encoding="utf8").rstrip("\n")
        + "\n"
    )
    records = {
        r[0]: r for line in words.splitlines() if (r := line.split("\t"))[8] == "tujia"
    }
    host = (root / "app/src/main/assets/verb-hosts.tsv").read_text(encoding="utf8")
    verbs = {r[0] for line in host.splitlines() if (r := line.split("\t"))[3] == "1"}
    derived = []
    readings = []
    audit = []
    for p in compile_phrases(records, verbs):
        audit.append(
            "\t".join(
                [p.code, p.label, render(p, records, 11), p.source,
                 " ".join(p.ids), " ".join(p.evidence)]
            )
        )
        readings.append(p.label + "\t" + p.code)
        if p.components and p.components[-1] in verbs:
            readings.append("@verb\t" + " ".join(p.ids))
        if p.source == "dictionary":
            continue
        units = "|".join(records[i][12] for i in p.ids)
        fields = [
            # Candidate.lexemeIds uses spaces in Tujia selection order.
            " ".join(p.ids),
            render(p, records, 1),
            "",
            p.label,
            units.replace("|", ""),
            "",
            "",
            "0",
            "phrase",
            p.label,
            render(p, records, 10),
            render(p, records, 11),
            units,
            "",
            "",
        ]
        derived.append("\t".join(fields))
    gloss = (assets / "gloss-pinyin.tsv").read_text(encoding="utf8")
    files = {
        "words.tsv": words + "\n".join(derived),
        "gloss-pinyin.tsv": gloss.rstrip("\n")
        + "\n"
        + "\n".join(dict.fromkeys(readings)),
        "ov.tsv": "\n".join(audit),
    }
    for name, text in files.items():
        with (dst / name).open("x", encoding="utf8") as fp:
            fp.write(text + "\n")


if __name__ == "__main__":
    stage(Path(sys.argv[1]))

"""Compare #116 and working TSV builds with identical input and heap accounting."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import random
import shutil
import subprocess as sp
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
BASE = "0d91b2988f8dca7562a95b90dbeeb46a8d043e6e"
SOURCE = "keyboard/shared/src"
ASSETS = "words northern-words gloss-pinyin ngrams syllable_bigrams syllable_senses".split()


def prefixes(assets):
    rng = random.Random(867)
    keys = set()
    for name in ("words", "northern-words"):
        for line in (assets / f"{name}.tsv").read_text().splitlines():
            row = line.split("\t")
            if row[8] != "tujia":
                continue
            for key in (row[1], row[10], row[11]):
                if " " not in key and len(key) >= 2:
                    keys.add(key[:rng.randrange(1, len(key))])
    samples = list("abcdefghijklmnopqrstuvwxyz") + rng.sample(sorted(keys), 3000)
    samples += ["ga", "banri", "ng", "ngafyerg", "tsh", "zh", "n\u0300ga", "\u0301", "a\u0301",
                "木", "吃", "ts", "dz", "gā", "", "hhu", "huo", "ll", "rji", "gaf-", "bifzika", "yī"]
    return ("\n".join(samples) + "\n").encode()


def build(src, baseline):
    if baseline:
        src.mkdir()
        paths = sp.check_output(["git", "ls-tree", "-r", "--name-only", BASE, SOURCE], cwd=ROOT, text=True)
        for path in paths.splitlines():
            (src / Path(path).name).write_bytes(sp.check_output(["git", "show", f"{BASE}:{path}"], cwd=ROOT))
    else:
        shutil.copytree(ROOT / SOURCE, src)

    # Only temporary copies expose the implementation to the heap probe.
    for name in ("lexicon.hpp", "handwords.hpp", "lexicon.cpp"):
        path = src / name
        code = path.read_text().replace("private:", "public:")
        path.write_text(code.replace("unique_ptr<const Impl>", "unique_ptr<Impl>"))
    probe = (HERE.parent / "features/measure.cpp").read_text()
    if not baseline:
        for key in ("spellingPrefixes", "markedPrefixes"):
            probe = probe.replace(f"MEMBER({key});", f"MEMBER({key}.hot); MEMBER({key}.keys);")
        for key in ("nasalWords", "markedNasalWords", "yeTones"):
            probe = probe.replace(f"OPTIONAL({key});", f"OPTIONAL({key}); MEMBER({key}.cuts);")
    (src / "measure.cpp").write_text(probe.replace('#include "lexicon.cpp"', (src / "lexicon.cpp").read_text()))
    sp.run([os.getenv("CXX", "g++"), "-std=c++17", "-O2", "-DBIZIC_EXPERIMENT=1",
            "-I", HERE, src / "measure.cpp", src / "session.cpp", "-o", src / "probe"], check=True)


def measure(src, assets, inputs):
    cmd = [src / "probe", assets]
    lines = sp.check_output([*cmd, "portable"], text=True).splitlines()
    owners = {}
    for line in lines:
        tag, name, *values = line.split("\t")
        if tag == "owner":
            owners[name] = list(map(int, values))
    groups = {}
    for key in ("spellingPrefixes", "markedPrefixes", "nasalWords", "markedNasalWords", "yeTones"):
        parts = [v[0] for k, v in owners.items() if k in (key, key+".keys", key+".hot", key+".prefixes", key+".cuts")]
        groups[key] = sum(parts)
    menus = sp.check_output([*cmd, "-", "replay"], input=inputs)
    return menus.splitlines(), {
        "prefix_bytes": groups, "prefix_total": sum(groups.values()),
        "heap_bytes": sum(b for b, n in owners.values()), "blocks": sum(n for b, n in owners.values()),
        "menu_sha256": hashlib.sha256(menus).hexdigest(),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("assets", type=Path, help="directory with the six TSVs used for native replay")
    args = parser.parse_args()
    inputs = prefixes(args.assets)
    report = {"baseline": BASE, "input_sha256": hashlib.sha256(inputs).hexdigest(),
              "asset_sha256": {name: hashlib.sha256((args.assets / (name + ".tsv")).read_bytes()).hexdigest()
                               for name in ASSETS}}
    results = []
    with tempfile.TemporaryDirectory() as tmp:
        for variant in ("original", "portable"):
            src = Path(tmp) / variant
            build(src, variant == "original")
            menus, report[variant] = measure(src, args.assets, inputs)
            if len(menus) != 9144:
                raise RuntimeError(f"Expected 9144 menus, got {len(menus)}")
            results.append(menus)
    changed = [i for i, pair in enumerate(zip(*results)) if pair[0] != pair[1]]
    report.update(prefix_inputs=len(inputs.splitlines()), distinct_inputs=len(set(inputs.splitlines())),
                  menus=len(menus), changed=len(changed),
                  nonempty=sum(int(row.split(b"\t", 3)[2]) > 0 for row in menus))
    print(json.dumps(report, indent=2))
    if changed:
        i = changed[0]
        raise SystemExit(f"First differing key and mode: {menus[i][:80]!r}")


if __name__ == "__main__":
    main()

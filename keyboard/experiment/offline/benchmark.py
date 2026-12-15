#!/usr/bin/env python3
"""Compare Android content archives and replay an actual vocabulary change locally."""

import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import time
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "keyboard/tools"))
from content_archive import ARCHIVE, INDEX, offsets
from content_delta import build

# Last refresh before #113's vocabulary edit, then the base of this experiment.
BEFORE = "0c958e3a809f60ab24a394d26b7af7149a43d4fa"
BASE = "f099983b639a8e76c949a78e26cb5890f6dad0cd"


def extract(folder, revision):
    with subprocess.Popen(["git", "archive", revision, "keyboard", "site"],
                          cwd=ROOT, stdout=subprocess.PIPE) as git:
        with tarfile.open(fileobj=git.stdout, mode="r|") as archive:
            archive.extractall(folder, filter="data")
        if git.wait():
            raise RuntimeError(f"Fetch history including {revision} first")


def stage(src, dest, version, flavor):
    args = [sys.executable, "keyboard/tools/build-content-update.py",
            "keyboard/learning-content", dest, str(version), "--apk"]
    if flavor.startswith("keyboard"):
        args.append("--keyboard-only")
    if flavor.endswith("typing"):
        args.append("--typing-only")
    start = time.perf_counter()
    subprocess.run(args, check=True, cwd=src)
    elapsed = time.perf_counter() - start
    content = dest / ARCHIVE
    with ZipFile(content) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)) or offsets(archive) != (dest / INDEX).read_bytes():
            raise ValueError("Duplicate ZIP member or invalid direct access index")
        loose = {p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file()}
        if loose.intersection(names):
            raise ValueError("Duplicated loose data")
        keys = ("words.tsv", "northern-words.tsv", "gloss-pinyin.tsv")
        if not set(keys).issubset(names):
            raise ValueError("Missing dictionary assets")
        if any(Path(p).name in keys for p in loose | (set(names) - set(keys))):
            raise ValueError("Extra copy of dictionary assets")
        lexicon = sum(archive.getinfo(n).compress_size for n in keys)
        print(f"{flavor} {dest.parent.name}: {content.stat().st_size} B, "
              f"index {(dest / INDEX).stat().st_size} B, tables {lexicon} B, build {elapsed:.3f} s",
              flush=True)
    return content


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


FLAVORS = ("keyboard-typing", "keyboard-handwriting", "academy-typing", "academy-handwriting")


def replay(work, rounds):
    for n in range(rounds):
        for flavor in FLAVORS:
            old = work / "prior" / flavor / ARCHIVE
            for label in (("trial", "base") if n % 2 else ("base", "trial")):
                new = work / label / flavor / ARCHIVE
                print(f"replay {n+1} {flavor} {label}", flush=True)
                subprocess.run(["java", "-cp", work / label, "biz.tujia.ime.UpdateBenchmark",
                                old, new, new.with_suffix(".delta")], check=True)


def run(work, rounds):
    historical, baseline = work / "historical", work / "baseline"
    extract(historical, BEFORE)
    extract(baseline, BASE)
    java = Path("app/src/online/java/biz/tujia/ime")
    for label, source in [("base", baseline), ("trial", ROOT)]:
        subprocess.run(["javac", "-d", work / label, HERE / "UpdateBenchmark.java",
                        java / "ContentDelta.java", java / "BundledContent.java",
                        "app/src/main/java/biz/tujia/ime/ContentAssets.java"],
                       check=True, cwd=source / "keyboard")
    for name in ("ContentDelta", "ContentDelta$Source", "BundledContent", "ContentAssets"):
        path = Path("biz/tujia/ime") / (name + ".class")
        if digest(work / "base" / path) != digest(work / "trial" / path):
            raise ValueError(f"Update path changed in {name}")
    for flavor in FLAVORS:
        # Use equal version numbers on both targets to compare bytes despite the experiment commit.
        old = stage(historical, work / "prior" / flavor, 781, flavor)
        first = None
        for label, source in [("base", baseline), ("trial", ROOT)]:
            new = stage(source, work / label / flavor, 786, flavor)
            build(old, new)
            patch = new.with_suffix(".delta")
            hashes = digest(new), digest(patch), digest(new.parent / INDEX)
            if first and first != hashes:
                raise ValueError(f"{flavor}: content, delta or index changed")
            first = hashes
            print(f"ZIP SHA-256 {hashes[0]}", flush=True)
            with ZipFile(new) as target, ZipFile(old) as prev:
                if prev.read("northern-words.tsv") == target.read("northern-words.tsv"):
                    raise ValueError("Benchmark requires a vocabulary edit")
    replay(work, rounds)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rounds", type=int, default=2, help="Independent JVM launches per target")
    options = parser.parse_args()
    if options.rounds < 1:
        parser.error("--rounds must be positive")
    with tempfile.TemporaryDirectory() as tmp:
        run(Path(tmp), options.rounds)

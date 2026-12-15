"""Build from the pinned tree and this checkout. Use a new directory outside Git."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from zipfile import ZipFile

from compare import cases, compare

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RIME = ROOT / "keyboard/rime"
SRC = ROOT / "keyboard/shared/src"
BASE = "f099983b639a8e76c949a78e26cb5890f6dad0cd"
CXX = os.getenv("CXX", "g++")
TARGET = subprocess.check_output([CXX, "-dumpmachine"], text=True).strip()
PLUGIN = Path(os.getenv("RIME_PLUGIN_DIR", f"/usr/lib/{TARGET}/rime-plugins"))
DATA = Path(os.getenv("RIME_DATA_DIR", "/usr/share/rime-data"))
# This four-way comparison always needs TSV for the pinned Lexicon.
# memory/measure.py builds the mapped probe in a separate directory.
ENV = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", BIZIC_PACKED="0",
           LD_LIBRARY_PATH=os.pathsep.join(filter(None, [str(PLUGIN), os.getenv("LD_LIBRARY_PATH")])))


def build(work):
    stats = {}
    def step(name, *args):
        start = time.perf_counter()
        subprocess.run(args, cwd=work, check=True, env=ENV)
        stats[name] = round(time.perf_counter() - start, 3)
        print(name, stats[name], "s", flush=True)

    old = work / "pinned"
    old.mkdir()
    for name in ("lexicon.cpp", "lexicon.hpp", "handwords.hpp"):
        (old / name).write_bytes(subprocess.check_output(
            ["git", "show", f"{BASE}:keyboard/shared/src/{name}"], cwd=ROOT))
    compiler = (CXX, "-std=c++17", "-O2")
    step("legacy", *compiler, "-DLEGACY", "-I", old, HERE / "core.cpp", old / "lexicon.cpp", "-o", "legacy")
    step("package", sys.executable, RIME / "package.py", work)
    with ZipFile(next(work.glob("Bizic-Desktop-*.zip"))) as archive:
        archive.extractall(work / "profile")
    shared = work / "shared"
    shared.mkdir()
    for source in DATA.glob("*.yaml"):
        shutil.copyfile(source, shared / source.name)
    # Start in a neutral schema. Neither probe should load the other plugin.
    default = shared / "default.yaml"
    text = default.read_text()
    start = text.index("schema_list:")
    default.write_text(text[:start] + "schema_list: [{schema: existing}]" + text[text.index("\n\n", start):])
    (shared / "existing.schema.yaml").write_text(
        "schema: {schema_id: existing, name: Existing, version: '1.0'}\nengine: {processors: [ascii_composer]}\n")
    step("plugin", "bash", RIME / "native/build.sh", work, work / "profile")
    step("deploy", "rime_deployer", "--build", "profile", "shared", "profile/build")
    step("session", *compiler, "-DBIZIC_EXPERIMENT=1", "-I", SRC, HERE / "core.cpp", SRC / "lexicon.cpp", SRC / "session.cpp",
         "-o", "session")
    for mode, module in (("lua", PLUGIN / "librime-lua.so"), ("native", work / "librime-bizic.so")):
        step(mode, *compiler, *(["-DNATIVE"] if mode == "native" else []), HERE / "rime.cpp",
             "-Wl,--no-as-needed", "-lrime", module, "-o", mode)
    (work / "build.json").write_text(json.dumps(stats, indent=2))


def probe(work, name, results):
    if name in ("native", "lua"):
        profile = results / (name + "-profile")
        profile.mkdir()
        # Share only the deployed schema files and the mode's read-only
        # data. Sharing user.yaml would carry selection across processes.
        for entry in ("build", "lua" if name == "lua" else "bizic-assets"):
            (profile / entry).symlink_to(work / "profile" / entry)
        return [work / name, work / "shared", profile]
    return [work / name, work / "profile/bizic-assets", results / f"{name}.metadata.tsv"]


def run(work, samples, results):
    tests = cases(samples)
    results.mkdir()
    inputs = "".join(f"{t.schema} {t.key}\n" for t in tests)
    (results / "keys.txt").write_text(inputs)
    for name in ("legacy", "session", "native", "lua"):
        args = probe(work, name, results)
        with (results / f"{name}.tsv").open("w") as out:
            status = subprocess.run(args, cwd=work, env=ENV, input=inputs, text=True,
                                    stdout=out, stderr=subprocess.PIPE)
            print(name, status.stderr, flush=True)
            status.check_returncode()
            (results / f"{name}.log").write_text(status.stderr)
    # Keep full-list inspection out of first-page latency measurements.
    pages = results / "all-pages"
    pages.mkdir()
    ov = "".join(f"{t.schema} {t.key}\n" for t in tests if t.suite == "ov")
    for name in ("session", "native", "lua"):
        args = probe(work, name, pages) + ["--all"]
        with (pages / f"{name}.tsv").open("w") as out:
            status = subprocess.run(args, cwd=work, env=ENV, input=ov, text=True,
                                    stdout=out, stderr=subprocess.PIPE, check=True)
            (pages / f"{name}.log").write_text(status.stderr)
    compare(results, tests)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("--samples", type=int, default=2048, help="number of lexemes, two queries each")
    parser.add_argument("--repeat-to", type=Path, help="reuse a trusted prior build, write traces to a fresh directory")
    args = parser.parse_args()
    folder = args.work.resolve()
    if args.repeat_to:
        run(folder, args.samples, args.repeat_to.resolve())
    else:
        folder.mkdir(parents=True)
        build(folder)
        run(folder, args.samples, folder / "results")

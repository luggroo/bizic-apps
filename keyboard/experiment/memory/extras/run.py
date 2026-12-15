"""Measure handheld-only features and per-session data on a Linux host."""
import argparse
import json
import os
import shutil
import statistics
import subprocess
import tempfile
from pathlib import Path


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]  # keyboard/
ASSETS = ROOT / "app/src/main/assets"
SRC = ROOT / "app/src/main/java/biz/tujia/ime"
HAND = ROOT / "app/src/handwriting/java/biz/tujia/ime"
MODES = ("runtime", "strokes", "current", "heap-no-arena", "direct", "direct-no-arena",
         "mapped", "ipa-north", "ipa-south", "ipa-both")


def run(*cmd, **kw):
    return subprocess.run(cmd, check=True, cwd=ROOT, **kw)


def prepare(work):
    model = work / "model.onnx"
    with model.open("wb") as out:
        for shard in ("0", "1"):
            out.write((ASSETS / "ismantic" / f"mobilenet-v2.onnx.{shard}").read_bytes())
    rows = (ASSETS / "ipa-completions.tsv").read_text().splitlines()
    for name, bit in zip(("north", "south", "both"), (1, 2, 3)):
        selected = [r for r in rows if r and r[0] in "123" and int(r[0]) & bit]
        (work / f"ipa-{name}").write_text("\n".join(selected) + "\n")
        print(name, len(selected), "IPA rows")
    keys = {}
    for file in ("words.tsv", "northern-words.tsv"):
        for line in (ROOT / "shared/bundle/Assets" / file).read_text().splitlines():
            row = line.split("\t")
            if (row[8] == "tujia" and row[1].isascii() and row[1].isalpha() and row[11]
                    and len(row[11].split()) == 1):
                keys.setdefault(row[1], "\t".join((row[0], row[1], row[11])))
    (work / "items").write_text("\n".join(list(keys.values())[:5000]) + "\n")


def build(work, jar, jdk):
    cxx = (os.getenv("CXX", "c++"), "-std=c++17", "-O2", "-fPIC", "-Ishared/src")
    objects = []
    for src in ("lexicon", "session", "edit", "strokes"):
        obj = work / f"{src}.o"
        run(*cxx, "-DBIZIC_EXPERIMENT=1", "-c", f"shared/src/{src}.cpp", "-o", obj)
        objects.append(obj)
    run(*cxx, "-DBIZIC_EXPERIMENT=1", HERE / "session_memory.cpp", *objects, "-o", work / "session")
    # Only the JNI sessionEnabled switch and dispatch differ. Neither host test loads a word database.
    for variant, flags in (("off", ()), ("on", ("-DBIZIC_EXPERIMENT=1",))):
        folder = work / variant
        folder.mkdir()
        run(*cxx, *flags, "-shared", "-I" + str(jdk / "include"), "-I" + str(jdk / "include/linux"),
            "app/src/main/cpp/jni.cpp", *objects, "-o", folder / "libtujia_core.so")
    original = HAND / "IsmanticRecognizer.java"
    # The main pair uses the unmodified Java class and the actual Debug switch.
    # Three controls and a forced buffer-growth test compile to scratch-only classes.
    variants = {
        "growth": ("ByteBuffer.allocateDirect(16 * 1024 * 1024)", "ByteBuffer.allocateDirect(1024 * 1024)"),
        "direct": ("options.setCPUArenaAllocator(false);", ""),
        "heap-no-arena": ("environment.createSession(readDirect(model), options)",
                          "environment.createSession(NativeCore.readAsset(model), options)"),
        "mapped": ("environment.createSession(readDirect(model), options)",
                   "environment.createSession(Extras.mapped(), options)"),
    }
    run(jdk / "bin/javac", "-encoding", "UTF-8", "-cp", jar, "-d", work,
        *[SRC / f"{n}.java" for n in ("NativeCore", "CandidateEngine", "ChineseInputOptions",
                                     "StrokeRecognizer", "IpaKeyboard")],
        HAND / "HandwritingImage.java", original, "tests/IsmanticRecognizerTest.java", HERE / "Extras.java")
    text = original.read_text()
    for key, (before, after) in variants.items():
        if text.count(before) != 1:
            raise ValueError("Check the recognizer before benchmarking " + key)
        source = work / original.name
        source.write_text(text.replace(before, after))
        run(jdk / "bin/javac", "-encoding", "UTF-8", "-cp", f"{work}:{jar}",
            "-d", work / key, source)


def measure(work, jar, jdk, rounds):
    def java(mode, suite=False):
        trial = mode in ("direct", "direct-no-arena", "heap-no-arena", "mapped", "growth")
        native = work / ("on" if trial else "off")
        extra = f"{work / mode}:" if (work / mode).is_dir() else ""
        command = (jdk / "bin/java", "-Xms12m", "-Xmx256m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1",
                   f"-Djava.library.path={native}", f"-Dprobe.mode={mode}", f"-Dprobe.expected={str(trial).lower()}",
                   f"-Dprobe.file={work / 'model.onnx'}", f"-Dprobe.ipa={work / mode}", "-cp", f"{extra}{work}:{jar}")
        args = ("biz.tujia.ime.Extras",)
        if suite:
            args = ("biz.tujia.ime.IsmanticRecognizerTest", work / "model.onnx",
                    ASSETS / "ismantic/characters.txt", "shared/bundle/Assets/handwriting/medians.tsv")
        return run(*command, *args, stdout=subprocess.PIPE, text=True).stdout

    expected = java("current", suite=True)
    for mode in ("direct", "direct-no-arena", "heap-no-arena", "mapped", "growth"):
        if java(mode, suite=True) != expected:
            raise AssertionError(f"different candidate output: {mode}")
    print("Handwriting assertions and printed menus match for all five model paths and forced buffer growth.", flush=True)
    for i in range(rounds):
        for mode in MODES[::1 if i % 2 == 0 else -1]:
            records = {}
            for line in java(mode).splitlines():
                stage, *values = line.split("\t")
                records[stage] = dict(zip(("rss_kib", "peak_kib", "heap_kib", "us", "choices"), map(int, values)))
            yield dict(round=i + 1, host="java", mode=mode, stages=records)
        for mode in ("strokes", "ipa-north", "ipa-south", "ipa-both", "history", "learning", "personal"):
            samples = work / (mode if mode.startswith("ipa-") else "items")
            if mode == "strokes":
                samples = ROOT / "shared/bundle/Assets/handwriting/medians.tsv"
            trace = run(work / "session", mode, samples, text=True, stdout=subprocess.PIPE,
                        env=dict(os.environ, GLIBC_TUNABLES="glibc.malloc.tcache_count=0")).stdout
            records = {}
            for line in trace.splitlines():
                stage, *values = line.split("\t")
                if stage == "items":
                    stage += "-" + values[-1]
                records[stage] = dict(zip(("rss_kib", "peak_kib", "allocated_bytes", "count"), map(int, values)))
            yield dict(round=i + 1, host="cpp", mode=mode, stages=records)


def summarize(rows):
    for host in ("java", "cpp"):
        print(host, "medians: RSS delta MiB / cumulative peak above baseline MiB / heap delta KiB / wall ms")
        for mode in dict.fromkeys(r["mode"] for r in rows if r["host"] == host):
            stages = [r["stages"] for r in rows if r["host"] == host and r["mode"] == mode]
            observed = []
            for stage in stages[0]:
                if stage in ("startup", "baseline"):
                    continue
                observed.append(stage)
                def median(fn):
                    return round(statistics.median(fn(s) for s in stages), 3)
                rss = median(lambda s: (s[stage]["rss_kib"] - s["baseline"]["rss_kib"]) / 1024)
                peak = median(lambda s: (max(max(s[k]["rss_kib"], s[k]["peak_kib"]) for k in observed)
                                         - s["baseline"]["rss_kib"]) / 1024)
                field, scale = ("heap_kib", 1) if host == "java" else ("allocated_bytes", 1024)
                heap = median(lambda s: (s[stage][field] - s["baseline"][field]) / scale)
                ms = median(lambda s: s[stage]["us"] / 1000) if host == "java" else "-"
                print(mode, stage, rss, peak, heap, ms)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("jar", type=Path, help="ONNX Runtime desktop JAR 1.20.0")
    parser.add_argument("output", type=Path, help="new JSONL file for raw observations")
    parser.add_argument("--rounds", type=int, default=5)
    args = parser.parse_args()
    if args.rounds < 1 or args.output.exists():
        parser.error("Use at least one round and a new output path.")
    jar = args.jar.resolve(strict=True)
    jdk = Path(os.environ["JAVA_HOME"]) if "JAVA_HOME" in os.environ else Path(shutil.which("javac")).resolve().parents[1]
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        prepare(work)
        build(work, jar, jdk)
        rows = list(measure(work, jar, jdk, args.rounds))
    with args.output.open("x") as handle:
        for row in rows:
            print(json.dumps(row), file=handle)
    summarize(rows)


if __name__ == "__main__":
    main()

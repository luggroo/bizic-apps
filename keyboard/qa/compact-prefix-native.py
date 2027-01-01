#!/usr/bin/env python3
"""One-off Android NDK + exact APK C API differential QA. Not routine CI."""
import argparse
from collections import Counter, defaultdict
import hashlib
import itertools
import json
import math
import os
from pathlib import Path
import random
import re
import shlex
import statistics
import subprocess
import sys
import unicodedata
import uuid
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "shared/src"
INC = ROOT / "shared/include"
HARNESS = Path(__file__).with_suffix(".cpp")
NAMES = ("words.tsv", "northern-words.tsv", "ngrams.tsv", "syllable_bigrams.tsv",
         "syllable_senses.tsv", "handwriting-readings.tsv", "gloss-pinyin.tsv")
ABI_TARGET = {"x86_64": "x86_64", "arm64-v8a": "aarch64", "armeabi-v7a": "armv7a"}


def digest(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def execute(args, *, timeout=600, capture=False):
    return subprocess.run([str(x) for x in args], check=True, timeout=timeout,
                          text=True, capture_output=capture)


def adb(*args, timeout=360):
    return execute(["adb", *args], timeout=timeout, capture=True).stdout.strip()


def save(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def asset_entry(z, name):
    exact = "assets/" + name
    if exact in z.namelist():
        return exact
    hits = [x for x in z.namelist() if x.startswith("assets/") and x.rsplit("/", 1)[-1] == name]
    if len(hits) != 1:
        raise RuntimeError(f"Expected one APK asset {name}, found {hits}")
    return hits[0]


def extract_both(args, out, readelf):
    assets = out / "assets"
    assets.mkdir(exist_ok=True)
    evidence = {}
    with zipfile.ZipFile(args.control_apk) as control, zipfile.ZipFile(args.candidate_apk) as candidate:
        for name in NAMES:
            a, b = asset_entry(control, name), asset_entry(candidate, name)
            first, second = control.read(a), candidate.read(b)
            if first != second:
                raise RuntimeError(f"Control and candidate asset bytes differ: {name}")
            (assets / name).write_bytes(first)
            evidence[name] = {"control_path": a, "candidate_path": b,
                              "bytes": len(first), "sha256": hashlib.sha256(first).hexdigest()}
        # The A/B should differ by native library implementation, not by
        # any packaged content, Java/Dalvik code or manifest. Ignore signing
        # metadata/ZIP order and allow libtujia_core.so to differ per ABI.
        common_prefixes = ("assets/", "res/", "lib/")
        def invariant_members(z):
            return {x for x in z.namelist() if not x.endswith("/") and
                    ((x.startswith(common_prefixes) and not x.endswith("/libtujia_core.so")) or
                     re.fullmatch(r"classes(?:[0-9]+)?\.dex", x) or
                     x in ("AndroidManifest.xml", "resources.arsc"))}
        common = invariant_members(control)
        other = invariant_members(candidate)
        if common != other:
            raise RuntimeError(f"APK invariant member sets differ: {sorted(common ^ other)}")
        invariant_hashes = {}
        for member in sorted(common):
            first, second = control.read(member), candidate.read(member)
            if first != second:
                raise RuntimeError(f"APK invariant member differs: {member}")
            invariant_hashes[member] = hashlib.sha256(first).hexdigest()
        libraries = {}
        for label, z, apk in (("control", control, args.control_apk), ("candidate", candidate, args.candidate_apk)):
            prefix = f"lib/{args.abi}/"
            available = {x.rsplit("/", 1)[-1]: x for x in z.namelist()
                         if x.startswith(prefix) and x.endswith(".so")}
            lib_root = out / ("libs-" + label)
            lib_root.mkdir(exist_ok=True)
            visiting = ["libtujia_core.so"]
            resolved = {}
            while visiting:
                name = visiting.pop()
                if name in resolved:
                    continue
                if name not in available:
                    raise RuntimeError(f"{label} missing required APK library {name}")
                path = lib_root / name
                path.write_bytes(z.read(available[name]))
                dyn = execute([readelf, "-d", path], capture=True).stdout
                elf_header = execute([readelf, "-h", path], capture=True).stdout
                machine = re.search(r"(?m)^\s*Machine:\s*(.+)$", elf_header)
                if not machine:
                    raise RuntimeError(f"Could not determine ELF machine for {path}")
                dependencies = re.findall(r"Shared library: \[([^\]]+)\]", dyn)
                resolved[name] = {"sha256": digest(path), "needed": dependencies, "apk_path": available[name],
                                  "elf_machine": machine.group(1)}
                visiting.extend(x for x in dependencies if x in available and x not in resolved)
            libraries[label] = {"apk_sha256": digest(apk), "abi": args.abi, "libraries": resolved}
        if libraries["control"]["libraries"]["libtujia_core.so"]["sha256"] == libraries["candidate"]["libraries"]["libtujia_core.so"]["sha256"]:
            raise RuntimeError("Control and candidate libtujia_core.so are byte-identical; possible stale CMake flag")
    save(out / "input-identity.json", {"identical_assets": evidence, "identical_apk_members_sha256": invariant_hashes, "variants": libraries})
    return assets


def bytelen(s):
    return len(s.encode("utf-8"))


def deterministic_sample(values, limit, rng):
    pool = sorted(set(values))
    return pool if len(pool) <= limit else rng.sample(pool, limit)


def prefix_sample(sets, cap, rng):
    universe = set().union(*sets.values())
    # Exercise every one/two-byte hot key AND every three-byte boundary
    # (including multibyte scalars); for longer keys stratify all routes/lengths.
    short = {s for s in universe if bytelen(s) <= 3}
    if len(universe) <= cap:
        return sorted(universe), len(short)
    selected = set(short)
    remaining = max(0, cap - len(short))
    groups = {}
    for route, values in sets.items():
        bins = defaultdict(set)
        for key in values:
            n = bytelen(key)
            if n > 3:
                bins[min(n, 17)].add(key)  # 17 represents 17+ bytes
        for size, group in bins.items():
            groups[(route, size)] = group
    allot = max(1, remaining // max(1, len(groups)))
    for route_size in sorted(groups):
        selected.update(deterministic_sample(groups[route_size] - selected, allot, rng))
    if len(selected) < cap:
        selected.update(deterministic_sample(universe - selected, cap - len(selected), rng))
    return sorted(selected), len(short)


def altered(text):
    # Probe real fuzzy/spelling routes and near misses without changing data.
    for a, b in (("ang", "an"), ("an", "ang"), ("eng", "en"), ("en", "eng"),
                 ("ing", "in"), ("in", "ing"), ("uo", "o"), ("sh", "s"),
                 ("zh", "z"), ("ch", "c"), ("n", "l"), ("l", "n")):
        if a in text:
            yield text.replace(a, b, 1)
    if any(c in text for c in " '-"):
        yield text.replace(" ", "").replace("'", "").replace("-", "")
    normalized = unicodedata.normalize("NFD", text)
    if normalized != text:
        yield normalized
    if len(text) > 2:
        yield text[:-1] + "k"  # near miss; may or may not be a legitimate key
        yield text + "z"
        yield text[:2] + "'" + text[2:]


def make_requests(assets, out, cap):
    rng = random.Random(20261231)
    fields_by_file = {}
    routes = defaultdict(set)
    chinese, glosses, glyphs, full, syllables, ids = set(), set(), set(), set(), set(), set()
    row_kinds = Counter()
    zh_roman = set()
    for name in ("words.tsv", "northern-words.tsv"):
        count = 0
        for line in (assets / name).read_text(encoding="utf-8").splitlines():
            f = line.split("\t")
            if not f or f[0] == "id":
                continue
            if len(f) != 15:
                raise RuntimeError(f"Unexpected TSV column count in {name}: {len(f)}")
            count += 1
            row_kinds[f[8]] += 1
            if f[8] == "zh":
                chinese.add(f[4])
                zh_roman.update(x for x in (f[1], f[2], *f[13].split()) if x)
                continue
            ids.add(f[0])
            if f[8] == "syllable":
                syllables.add(f[1])
            sources = {"ye": [f[1]], "key": [f[2]], "plain": [f[10]],
                       "marked": [f[11]], "alias": f[13].split()}
            for route, forms in sources.items():
                for key in filter(None, forms):
                    full.add(key)
                    routes[route].update(key[:i] for i in range(1, len(key)+1))
            for glyph in (f[4], *f[5].split()):
                if glyph:
                    glyphs.update((glyph, glyph[:1], glyph[-1:], glyph[:2], glyph[-2:]))
        fields_by_file[name] = count
    for row in (assets / "gloss-pinyin.tsv").read_text(encoding="utf-8").splitlines()[1:]:
        f = row.split("\t")
        if len(f) >= 2 and not f[0].startswith("@"):
            glosses.add(f[0])
            zh_roman.add(f[1])
    for row in (assets / "handwriting-readings.tsv").read_text(encoding="utf-8").splitlines()[1:]:
        f = row.split("\t")
        if f and f[0]:
            glyphs.add(f[0])
    contexts = {"", "<s>"}
    for row in (assets / "ngrams.tsv").read_text(encoding="utf-8").splitlines()[1:]:
        f = row.split("\t")
        if f and f[0] and all(part == "<s>" or part in ids for part in f[0].split()):
            contexts.add(f[0])
    context_sample = ["", "<s>"] + [c for c in deterministic_sample(contexts - {"", "<s>"}, 100, rng)]
    prefix_base, short_count = prefix_sample(routes, cap, rng)
    # Always include explicit very short, optional-tone, nasal, mixed-script and
    # composed/decomposed accent cases. Add reproducible context/near-miss probes.
    manual = ["", " ", "a", "x", "ga", "gaf", "gar", "gá", "ga\u0301", "gǎ",
              "ang", "an", "ngan", "mang", "mairou", "gaf-lie", "gaf lie", "gaflie",
              "nga24", "nga35", "shui", "sui", "zhong", "zong", "nü", "nu\u0308", "lǜ",
              "uo", "no", "nuo", "gaf'lie", "–", "-", "'", "’", "架ga", "吃", "𠀀",
              "你\t好", "\u0000", "ga\u0000f", "ga\n", "a"*120]
    manual += list("abcdefghijklmnopqrstuvwxyz")
    edge_pool = {y for x in deterministic_sample(prefix_base, 2500, rng) for y in altered(x)}
    selected_edges = deterministic_sample(edge_pool, 1800, rng)
    prefix_inputs = sorted(set(prefix_base) | set(manual) | set(selected_edges))
    requests = set()

    def add(op, q, mode, style, context="", flags=0):
        if isinstance(q, str):
            q = q.encode("utf-8")
        requests.add((op, mode, style, flags, context.encode("utf-8"), q))

    for i, key in enumerate(prefix_inputs):
        ctx = context_sample[i % len(context_sample)]
        # Han modes also accept a style argument: check both explicitly.
        for mode, style in ((0, 0), (0, 1), (1, 0), (1, 1)):
            add("complete", key, mode, style, ctx)
    for key in deterministic_sample(prefix_inputs, 600, rng):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("complete", key, m, s, "")
            add("complete", key, m, s, context_sample[rng.randrange(len(context_sample))])
    exact = set(manual) | set(deterministic_sample(prefix_inputs, 1200, rng)) | set(deterministic_sample(full, 1100, rng))
    for key in sorted(exact):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("lookup", key, m, s)
        for s in (0, 1):
            add("onspace", key, 0, s)
    for key in (b"\xff", b"\xc0\xaf", b"\xed\xa0\x80"):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("complete", key, m, s)
            add("lookup", key, m, s)
    pinyin = set(deterministic_sample(zh_roman, 700, rng)) | {"nihao", "ni'hao", "shui", "sui", "nü", "lv"}
    pinyin |= set(deterministic_sample({a for q in pinyin for a in altered(q)}, 250, rng))
    written = set(deterministic_sample(chinese | glosses, 700, rng)) | {"吃", "架", "你好", "𠀀"}
    flags = (0, 0xFF, 1 << 9, 1 << 8 | 1 << 9, 1 << 10, 1 << 1, 1 << 6)
    for i, q in enumerate(sorted(pinyin | written)):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("reverse", q, m, s, context_sample[i % len(context_sample)], 0)
            add("reverse", q, m, s, "", flags[i % len(flags)])
    for q in sorted(written):
        for m, s in ((0, 0), (1, 0)):
            add("reverse-hand", q, m, s)
    hand = set(deterministic_sample(glyphs, 700, rng)) | {"架", "吃", "你", "你好", "𠀀", "˻阿巴˼"}
    for q in sorted(hand):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("hand-suggest", q, m, s)
            add("hand-words", q, m, s)
        add("hand-words-ext", q, 1, 0)
        add("next-glyph", q, 1, 0)
        add("lookup", q, 2, 0)
        add("hand-readings", q, 0, 0, "")
    for q in deterministic_sample(syllables, 250, rng):
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("next-syllables", q, m, s)
    for ctx in context_sample:
        for m, s in ((0, 0), (0, 1), (1, 0)):
            add("next-words", "", m, s, ctx)
    ordered = sorted(requests)
    rng.shuffle(ordered)
    dest = out / "requests.tsv"
    with dest.open("w", encoding="ascii") as f:
        for op, mode, style, flag, context, query in ordered:
            f.write(f"{op}\t{mode}\t{style}\t{flag}\t{context.hex()}\t{query.hex()}\n")
    stats = {"dictionary_rows": fields_by_file, "row_kinds": dict(row_kinds),
             "source_prefixes_unique": len(set().union(*routes.values())),
             "source_prefixes_per_route": {key: len(value) for key, value in routes.items()},
             "all_actual_prefixes_le_3_utf8_bytes": short_count,
             "selected_source_prefixes": len(prefix_base),
             "additional_manual_and_near_miss_prefixes": len(set(prefix_inputs) - set(prefix_base)),
             "coverage": "all actual <=3-byte prefixes; exhaustive if within cap; otherwise stratified long prefixes by route and UTF-8 byte length",
             "request_count": len(ordered),
             "apk_c_api_request_count": sum(x[0] not in {"onspace", "hand-words-ext", "hand-readings"}
                 and b"\0" not in x[4] and b"\0" not in x[5] for x in ordered),
             "operations": dict(Counter(x[0] for x in ordered)),
             "request_sha256": digest(dest), "context_count": len(context_sample)}
    save(out / "coverage.json", stats)
    return dest


def parse_metrics(path):
    result = {"timings": {}}
    for line in path.read_text().splitlines():
        parts = line.split("\t")
        if parts[0] == "timing_ns":
            numbers = sorted(int(x) for x in parts[2:])
            def quantile(p):
                return numbers[max(0, math.ceil(p * len(numbers)) - 1)] / 1000
            result["timings"][parts[1]] = {"count": len(numbers), "p50_us": quantile(.50),
                    "p95_us": quantile(.95), "p99_us": quantile(.99), "max_us": numbers[-1] / 1000}
        else:
            result[parts[0]] = int(parts[1])
    result["init_ms"] = result["init_ns"] / 1_000_000
    return result


def first_difference(a, b):
    with a.open("rb") as x, b.open("rb") as y:
        previous_request = None
        for index, (line_a, line_b) in enumerate(itertools.zip_longest(x, y), 1):
            if line_a != line_b:
                decode = lambda line: None if line is None else line[:2000].decode("ascii", "replace")
                return {"line": index, "last_equal_request": decode(previous_request),
                        "control": decode(line_a), "candidate": decode(line_b)}
            if line_a and line_a.startswith(b"Q\t"):
                previous_request = line_a
    return None


def compile_programs(args, out, compiler):
    shared = ["-O2", "-std=c++17", "-static-libstdc++", "-I" + str(SRC), "-I" + str(INC)]
    if args.release:
        shared.append("-DNDEBUG")
    commands = {}
    for label, extra in (("control", []), ("candidate", ["-DBIZIC_ANDROID_COMPACT_PREFIXES=1"]),
                         ("apk-probe", ["-DQA_APK_BINARY=1"])):
        files = [str(HARNESS)] if label == "apk-probe" else [str(SRC / "lexicon.cpp"), str(HARNESS)]
        flags = ["-ldl"] if label == "apk-probe" else []
        cmd = [str(compiler), *shared, *extra, *files, *flags, "-o", str(out / label)]
        execute(cmd, timeout=240)
        commands[label] = {"command": cmd, "sha256": digest(out / label)}
    save(out / "compiler.json", {"version": execute([compiler, "--version"], capture=True).stdout,
                                "commands": commands, "engine_source_sha256": digest(SRC / "lexicon.cpp"),
                                "harness_sha256": digest(HARNESS), "NDK_compile_min_api": args.min_api})


def run_probe(args, out, remote, mode, variant, pair):
    trace_name = f"{mode}-{variant}-{pair}.trace"
    metrics_name = f"{mode}-{variant}-{pair}.timing.tsv"
    trace_remote, metrics_remote = remote + "/" + trace_name, remote + "/" + metrics_name
    program = "apk-probe" if mode == "apk-c-api" else variant
    cmd = [remote + "/" + program, remote + "/assets", remote + "/requests.tsv", trace_remote, metrics_remote]
    if mode == "apk-c-api":
        libdir = remote + "/libs-" + variant
        cmd.append(libdir + "/libtujia_core.so")
        shell_cmd = "LD_LIBRARY_PATH=" + shlex.quote(libdir) + " " + shlex.join(cmd)
    else:
        shell_cmd = shlex.join(cmd)
    output = adb("shell", shell_cmd, timeout=args.run_timeout)
    adb("pull", trace_remote, str(out / trace_name), timeout=240)
    adb("pull", metrics_remote, str(out / metrics_name), timeout=240)
    adb("shell", "rm -f -- " + shlex.quote(trace_remote) + " " + shlex.quote(metrics_remote))
    current = out / trace_name
    row = {"probe": mode, "variant": variant, "pair": pair,
           "trace_sha256": digest(current), "trace_bytes": current.stat().st_size,
           "output": output, **parse_metrics(out / metrics_name)}
    coverage = json.loads((out / "coverage.json").read_text())
    expected = coverage["apk_c_api_request_count" if mode == "apk-c-api" else "request_count"]
    if row["queries"] != expected or row["candidates"] <= 0:
        raise RuntimeError(f"{mode} {variant}: expected {expected} queries and nonzero candidates; "
                           f"got {row['queries']} queries and {row['candidates']} candidates")
    return row, current


def run_all(args, out, remote, result):
    comparisons = []
    for mode in ("full-fields-ndk", "apk-c-api"):
        # Alternating order helps avoid systematic page-cache effects. The API
        # binary probe includes C API result extraction; it is not Java/UI time.
        previous = {}
        for pair in range(1, args.pairs+1):
            order = ("control", "candidate") if pair % 2 else ("candidate", "control")
            paths = {}
            for v in order:
                row, path = run_probe(args, out, remote, mode, v, pair)
                result["runs"].append(row)
                paths[v] = path
                print(mode, pair, v, row["queries"], row["candidates"], row["trace_sha256"], flush=True)
                save(out / "summary.json", result)
            a, b = paths["control"], paths["candidate"]
            record = {"probe": mode, "pair": pair,
                      "exact_trace_equal": digest(a) == digest(b),
                      "first_difference": None}
            if not record["exact_trace_equal"]:
                record["first_difference"] = first_difference(a, b)
            # Also require all repeated fresh-process traces to be deterministic.
            for v, path in paths.items():
                if v not in previous:
                    previous[v] = (digest(path), path)
                elif digest(path) != previous[v][0]:
                    record.setdefault("nondeterministic", []).append({"variant": v,
                        "first_difference": first_difference(previous[v][1], path)})
            comparisons.append(record)
            result["comparisons"] = comparisons
            save(out / "summary.json", result)
            if not record["exact_trace_equal"] or record.get("nondeterministic"):
                raise RuntimeError(f"Candidate trace mismatch: {record}")
            # Keep one full ordered trace for each variant/backend, plus all
            # timing TSVs and hashes. Remove repeat-identical bulk copies only.
            if pair > 1:
                for path in paths.values():
                    path.unlink()

    for mode in ("full-fields-ndk", "apk-c-api"):
        outcomes = {}
        for variant in ("control", "candidate"):
            rows = [x for x in result["runs"] if x["probe"] == mode and x["variant"] == variant]
            outcomes[variant] = {"init_median_ms": statistics.median(x["init_ms"] for x in rows),
                "operations": {op: {key: statistics.median(x["timings"][op][key] for x in rows)
                               for key in ("p50_us", "p95_us", "p99_us", "max_us")}
                    for op in rows[0]["timings"]}}
        result.setdefault("median_of_run_percentiles", {})[mode] = outcomes
    result["passed"] = True
    save(out / "summary.json", result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--control-apk", type=Path, required=True)
    parser.add_argument("--candidate-apk", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--ndk", type=Path, required=True)
    parser.add_argument("--abi", choices=ABI_TARGET, default="x86_64")
    parser.add_argument("--api", type=int, default=35, help="Device API, checked at runtime")
    parser.add_argument("--min-api", type=int, default=24, help="Compile against application's minSdk")
    parser.add_argument("--release", action="store_true", help="Match production NDEBUG for release APKs")
    parser.add_argument("--pairs", type=int, default=3, help="Fresh-process pairs for BOTH probe backends")
    parser.add_argument("--prefix-cap", type=int, default=20000,
                        help="Long prefix sample cap; all <=3 UTF-8-byte actual prefixes always included")
    parser.add_argument("--run-timeout", type=int, default=480)
    args = parser.parse_args()
    if args.pairs < 1 or args.prefix_cap < 1:
        raise ValueError("pairs/cap must be positive")
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    remote = "/data/local/tmp/bizic-compact-" + uuid.uuid4().hex[:12]
    result = {"passed": False, "runs": [], "comparisons": [],
              "notes": ["full-field NDK standalone trace, not JNI/app process",
                        "APK C API trace loads exact extracted native library; three non-exported Candidate fields covered only by full-field trace",
                        "latency includes native result creation, excludes serialization and IME/Java/UI; APK C API additionally measures result copying",
                        "one emulator and alternating fresh-process order; no physical arm64 claim"]}
    try:
        if "1" not in (adb("shell", "getprop", "ro.kernel.qemu"), adb("shell", "getprop", "ro.boot.qemu")):
            raise RuntimeError("Refusing to run on a non-emulator")
        abi = adb("shell", "getprop", "ro.product.cpu.abi")
        api = int(adb("shell", "getprop", "ro.build.version.sdk"))
        if abi != args.abi or api != args.api:
            raise RuntimeError(f"Device is {abi} API{api}, expected {args.abi} API{args.api}")
        result["device"] = {"abi": abi, "api": api, "uname": adb("shell", "uname", "-m"),
                            "fingerprint": adb("shell", "getprop", "ro.build.fingerprint")}
        save(out / "summary.json", result)
        toolchains = list((args.ndk / "toolchains/llvm/prebuilt").glob("*/bin"))
        if len(toolchains) != 1:
            raise RuntimeError(f"Expected one NDK prebuilt toolchain, got {toolchains}")
        binpath = toolchains[0]
        compiler = binpath / f"{ABI_TARGET[args.abi]}-linux-android{args.min_api}-clang++"
        if args.abi == "armeabi-v7a":
            compiler = binpath / f"armv7a-linux-androideabi{args.min_api}-clang++"
        assets = extract_both(args, out, binpath / "llvm-readelf")
        requests = make_requests(assets, out, args.prefix_cap)
        compile_programs(args, out, compiler)
        adb("shell", "mkdir -p " + shlex.quote(remote))
        for name in ("assets", "libs-control", "libs-candidate", "control", "candidate", "apk-probe", requests.name):
            adb("push", str(out / name), remote + "/", timeout=300)
        adb("shell", "chmod 755 " + " ".join(shlex.quote(remote + "/" + x) for x in ("control", "candidate", "apk-probe")))
        run_all(args, out, remote, result)
    except Exception as e:
        result["error"] = repr(e)
        save(out / "summary.json", result)
        raise
    finally:
        try:
            adb("shell", "rm -rf -- " + shlex.quote(remote), timeout=40)
        except Exception as cleanup:
            result["cleanup_error"] = repr(cleanup)
            save(out / "summary.json", result)
        # Assets and libraries are exact APK bytes, reproducible from artifacts;
        # retain hashes, commands, ordered traces, requests and raw timings.
        # Leave local binary/asset files under this evidence tree for upload
        # filtering by the one-off workflow (not converted to another format).
        print("Native exact trace/latency report:", out / "summary.json", flush=True)


if __name__ == "__main__":
    main()

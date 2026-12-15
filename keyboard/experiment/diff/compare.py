"""Score replay traces without deriving lexeme identity from committed text."""
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass
from hashlib import sha256
from itertools import combinations
import json
import math
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
KEYBOARD = HERE.parents[1]
RIME = KEYBOARD / "rime"
sys.path.insert(0, str(KEYBOARD / "tools"))
from ov_phrases import compile_phrases, render


@dataclass
class Case:
    suite: str
    schema: str
    key: str
    # An acceptable target is a (surface, optional exact short gloss) pair.
    targets: list
    ref: str = ""
    notes: tuple = ()


def cases(samples):
    def rows(path):
        for line in path.read_text().splitlines():
            if line and not line.startswith("#"):
                yield line.split("\t")

    pr = json.loads(subprocess.check_output([sys.executable, RIME / "verify.py", "--cases"]))
    checks = [Case("pr115", schema, key, [(text, "")], notes=tuple(notes))
              for schema, key, text, notes in pr]
    baseline = (RIME / "comparison-keys.txt").read_text().splitlines()
    assets = KEYBOARD / "shared/bundle/Assets"
    records = {r[0]: r for name in ("words", "northern-words")
               for r in rows(assets / f"{name}.tsv") if r[8] == "tujia"}
    verbs = {r[0] for r in rows(KEYBOARD / "app/src/main/assets/verb-hosts.tsv") if r[3] == "1"}
    targets = defaultdict(list)
    for p in compile_phrases(records, verbs):
        pair = (render(p, records, 11), p.label)
        if pair not in targets[p.code]:
            targets[p.code].append(pair)
    assert (len(pr), len(targets), len(baseline)) == (99, 480, 60)
    checks += [Case("ov", "bizic", key, pairs) for key, pairs in targets.items()]
    checks += [Case("baseline", "bizic", key, []) for key in baseline]
    checks += [Case("manual", mode, key, [(word, "")], ref)
               for mode, key, word, ref in rows(HERE / "manual.tsv")]
    # Sample eligible attested entries independently of engine results. Require
    # both Ye and plain inputs to be typable by all four ASCII spellers.
    eligible = [rid for rid, r in records.items()
                if r[11] and all(k.isascii() and k.isalpha() and k.islower() for k in (r[1], r[10]))]
    assert 0 < samples <= len(eligible)
    for rid in sorted(eligible, key=lambda x: sha256(x.encode()).digest())[:samples]:
        row = records[rid]
        checks.append(Case("ye", "bizic_ye", row[1], [(row[1], "")], rid))
        checks.append(Case("plain", "bizic", row[10], [(row[11], "")], rid))
    return checks


def read_traces(folder, engine, tests):
    traces, times = [], []
    lines = (folder / f"{engine}.tsv").read_text().splitlines()
    for case, line in zip(tests, lines, strict=True):
        schema, key, commit, latency, *fields = line.split("\t")
        assert (schema, key) == (case.schema, case.key) and len(fields) % 2 == 0
        measurements = [float(v) for v in latency.rstrip(",").split(",")]
        assert len(measurements) == len(key)
        if case.suite in ("ye", "plain", "ov", "baseline"):
            times.extend(measurements)
        menu = [(t, g.strip()) for t, g in zip(fields[::2], fields[1::2])]
        ranks = []
        for text, gloss in case.targets:
            rank = next((i for i, (t, g) in enumerate(menu, 1)
                         if t == text and (not gloss or g.removesuffix("‹组›") == gloss)), 0)
            ranks.append(rank)
        trace = {"commit": commit, "menu": menu}
        if case.targets:
            trace["rank"] = min(filter(bool, ranks), default=0)
            trace["covered"] = all(ranks)
            trace["selected"] = any(commit == t for t, _ in case.targets)
            if case.suite == "pr115":
                before = "\t".join(t + "|" + g for t, g in menu)
                trace["pr_check"] = trace["selected"] and all(s in before for s in case.notes)
            if engine == "legacy" and schema in ("bizic_phone", "bizic_ipa"):
                trace["unsupported"] = True
        traces.append(trace)
    times.sort()
    metrics = {"keys": len(times), **{f"p{p}_us": times[math.ceil(len(times)*p/100)-1]
                                     for p in (50, 95, 99)}}
    for line in (folder / f"{engine}.log").read_text().splitlines():
        key, _, value = line.partition(" ")
        if key in ("ready_us", "first_us", "peak_kib"):
            metrics[key] = float(value)
        else:
            raise RuntimeError((engine, line))
    assert len(metrics) == 7
    return traces, metrics


def classify(a, b):
    if "unsupported" in a or "unsupported" in b:
        return "unsupported"
    if a == b:
        return "same"
    if "rank" in a:
        # Compare the #115 commit and annotation expectation first. Else compare
        # top-1, then coverage of every target on the first page.
        def grade(t):
            return (t.get("pr_check"), t["rank"] == 1, t["covered"], t["selected"])
        if grade(a) < grade(b):
            return "improved"
        if grade(a) > grade(b):
            return "regressed"
    return "unverified"


def compare(folder, tests):
    engines = ("legacy", "session", "lua", "native")
    traces, metrics = {}, {}
    scores = {name: defaultdict(Counter) for name in engines}
    changes = defaultdict(Counter)
    for name in engines:
        traces[name], metrics[name] = read_traces(folder, name, tests)
        for case, trace in zip(tests, traces[name]):
            counts = scores[name][case.suite]
            counts["total"] += 1
            if trace.get("unsupported"):
                counts["unsupported"] += 1
            elif case.targets:
                counts["top1"] += trace["rank"] == 1
                counts["top6"] += trace["rank"] > 0
                counts["covered"] += trace["covered"]
                counts["selected"] += trace["selected"]
                if case.suite == "pr115":
                    counts["pr_check"] += trace["pr_check"]
    # Exact homophones can fill the six visible slots. Require all targets on
    # the actual menus and detect any new displacement beyond the first page.
    ov = [case for case in tests if case.suite == "ov"]
    for name in ("session", "native", "lua"):
        full, _ = read_traces(folder / "all-pages", name, ov)
        visible = [trace for case, trace in zip(tests, traces[name]) if case.suite == "ov"]
        for case, short, long in zip(ov, visible, full, strict=True):
            assert short["menu"] == long["menu"][:6], (name, case.key)
            if not short["covered"]:
                assert len(short["menu"]) == 6 and all("‹组›" not in g for _, g in short["menu"]), (name, case.key)
        scores[name]["ov"]["all_pages"] = sum(t["covered"] for t in full)
    with (folder / "details.jsonl").open("w") as out:
        for i, case in enumerate(tests):
            record = {name: traces[name][i] for name in engines}
            labels = {}
            for a, b in combinations(engines, 2):
                pair = f"{a}-{b}"
                labels[pair] = classify(record[a], record[b])
                changes[pair][labels[pair]] += 1
            print(json.dumps(dict(case=asdict(case), labels=labels, **record), ensure_ascii=False), file=out)
    old, new = [(folder / f"{name}.metadata.tsv").read_text().splitlines() for name in engines[:2]]
    errors = [a.split("\t")[0] for a, b in zip(old, new, strict=True) if a != b]
    metadata = dict(cases=len(old), candidates=sum(int(a.split("\t")[1]) for a in old), differences=errors)
    report = dict(scores=scores, changes=changes, metrics=metrics, metadata=metadata)
    (folder / "summary.json").write_text(json.dumps(report, indent=2) + "\n")
    for k, v in report.items():
        print(k, json.dumps(v))
    # Write the diagnostics before failing so a new discrepancy can be replayed.
    assert metadata["cases"] == 18 and not errors, errors
    for name in ("lua", "session", "native"):
        assert scores[name]["pr115"]["pr_check"] == 99, (name, "pr115")
        assert scores[name]["ov"]["all_pages"] == 480, (name, "all-pages")
        later = {"chitang", "naxie", "zhaoji"}
        if name != "lua":
            later.update(("duxin", "yangyang"))
        missed = {case.key for case, tr in zip(tests, traces[name]) if case.suite == "ov" and not tr["covered"]}
        assert missed <= later, (name, "first-page", missed - later)
    for name in ("session", "native"):
        assert scores[name]["manual"]["selected"] == 18, (name, "manual")
    assert changes["session-native"]["same"] == len(tests), changes["session-native"]

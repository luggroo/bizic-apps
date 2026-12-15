"""Account for the unoptimized #116 C++ heap by owner and by index omission.

Linux/glibc only. All source instrumentation and generated data go into a new
scratch directory. The measured source, gloss generator and assets are pinned
to the same commit so this study remains reproducible after later rewrites.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
from statistics import median
import subprocess as sp
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
BASE = "0d91b2988f8dca7562a95b90dbeeb46a8d043e6e"
# Isolated index omissions. Some contain others, hence their savings do not add.
CASES = ("full regional_hand prefix literal_prefix optional_prefix marked tone nasal "
         "zh_nasal zh reverse fuzzy southwestern hand gloss_prefix han_lookup "
         "pos verbs ngrams sound sense_group desktop_subset").split()
ASSETS = "words northern-words gloss-pinyin ngrams syllable_bigrams syllable_senses".split()


def instrument(src):
    # Access the members during destruction, never in a deployed program.
    for file in ("lexicon.hpp", "handwords.hpp"):
        path = src / file
        text = path.read_text().replace("private:", "public:")
        path.write_text(text.replace("unique_ptr<const Impl>", "unique_ptr<Impl>"))
    source = (src / "lexicon.cpp").read_text().replace("private:", "public:")

    def edit(before, after, count=1):
        nonlocal source
        assert source.count(before) == count, before
        source = source.replace(before, after)

    # Runtime switches in the temporary copy mean all variants use the same
    # C++ binary. Each child builds a fresh lexicon with one omission.
    edit("if (complete) for (size_t end", 'if (complete && !omit("optional_prefix")) for (size_t end')
    edit("for (const auto& keyed : spellings)", 'if (!omit("literal_prefix")) for (const auto& keyed : spellings)')
    edit("for (const auto& keyed : markedWords)", 'if (!omit("marked_prefix")) for (const auto& keyed : markedWords)')
    edit("if (form == f[10] || form == entry.diacritic)",
         'if (!omit("marked") && (form == f[10] || form == entry.diacritic))')
    edit("auto pattern = nasalPattern(normalized.scalars, parts);",
         'if (omit("marked")) marked = false; auto pattern = nasalPattern(normalized.scalars, parts);')
    edit("yeTones.add(", 'if (!omit("tone")) yeTones.add(')
    for name, count in (("nasalWords", 2), ("nasalSyllables", 1), ("nasalShortKeys", 1),
                        ("markedNasalWords", 2), ("markedNasalSyllables", 1), ("nasalChinese", 2)):
        flag = "zh_nasal" if name == "nasalChinese" else "nasal"
        edit(name+".add(", f'if (!omit("{flag}")) {name}.add(', count)
    edit('if (ranked && fields[8] == "zh") {', 'if (ranked && fields[8] == "zh") { if (omit("zh")) continue;')
    edit("for (const auto& gloss : chineseGlosses(entry.meaning))",
         'if (!omit("reverse")) for (const auto& gloss : chineseGlosses(entry.meaning))')
    edit("auto& syllables = readings[id].syllables;", 'if (omit("fuzzy")) return; auto& syllables = readings[id].syllables;')
    edit("southwestern[character].push_back", 'if (!omit("southwestern")) southwestern[character].push_back')
    for target in ("handwriting.add(", "handExtensions[prefix]"):
        edit(target, 'if (!omit("hand")) ' + target)
    edit("glossPrefixes.insert(", 'if (!omit("gloss_prefix")) glossPrefixes.insert(', 2)
    for target, count in (("index(hanWords,", 1), ("index(aliases,", 1), ("addUnique(variantInitials[", 3)):
        edit(target, 'if (!omit("han_lookup")) ' + target, count)
    edit("partsOfSpeech.emplace(", 'if (!omit("pos")) partsOfSpeech.emplace(')
    edit("verbIds.emplace(", 'if (!omit("verbs")) verbIds.emplace(')
    edit("loadNgrams(ngramData);", 'if (!omit("ngrams")) loadNgrams(ngramData);')
    for target in ("loadSyllableBigrams(syllableData);", "loadSyllableSenses(senseData);"):
        edit(target, 'if (!omit("sound")) ' + target)
    edit("if (!entry.meaning.empty()) {\n                Query fullWord;",
         'if (!omit("sense_group") && !entry.meaning.empty()) {\n                Query fullWord;')
    probe = (HERE / "measure.cpp").read_text()
    (src / "measure.cpp").write_text(probe.replace('#include "lexicon.cpp"', source+"\n"))


def stage(directory):
    def copy(path):
        out = directory / path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(sp.check_output(["git", "show", f"{BASE}:{path}"], cwd=ROOT))
    src = directory / "keyboard/shared/src"
    for path in sp.check_output(["git", "ls-tree", "-r", "--name-only", BASE,
                                 "keyboard/shared/src"], cwd=ROOT, text=True).splitlines():
        copy(path)
    for path in ("site/dictionary.json.gz", "keyboard/tools/session_glosses.py",
                 "keyboard/app/src/main/assets/verb-hosts.tsv", "keyboard/app/src/main/assets/ipa-completions.tsv"):
        copy(path)
    for name in ASSETS + ["handwriting-readings"]:
        copy(f"keyboard/shared/bundle/Assets/{name}.tsv")
    data = directory / "keyboard/shared/bundle/Assets"
    sp.run([sys.executable, "-B", directory / "keyboard/tools/session_glosses.py",
            data / "gloss-pinyin.tsv"], check=True)
    (directory / "keyboard/app/src/main/assets/ipa-completions.tsv").rename(data / "ipa-completions.tsv")
    # Use #116's actual replay, including per-key schema handling. Only the
    # driver name, return and optional regional handwriting input change.
    diff = directory / "keyboard/experiment/diff"
    for path in ("keyboard/rime/verify.py", "keyboard/rime/comparison-keys.txt",
                 "keyboard/tools/ov_phrases.py", "keyboard/tools/data/ov-frames.tsv"):
        copy(path)
    for name in ("compare.py", "manual.tsv", "core.cpp", "replay.hpp", "metadata.hpp"):
        copy(f"keyboard/experiment/diff/{name}")
    driver = (diff / "core.cpp").read_text().replace("int main(", "int replayMain(")
    driver = driver.replace('{}, read("gloss-pinyin")',
                            'variant == "regional_hand" ? read("handwriting-readings") : "", read("gloss-pinyin")')
    assert driver.rstrip().endswith('metadata(dict, snapshot);\n}')
    (src / "replay_driver.hpp").write_text(driver.rstrip()[:-1] + '    return 0;\n}\n')
    sys.path.insert(0, str(diff))
    from compare import cases
    tests = cases(2048)
    assert len(tests) == 4364
    (directory / "keys.txt").write_text("".join(f"{t.schema} {t.key}\n" for t in tests))
    instrument(src)
    compiler = os.getenv("CXX", "g++")
    sp.run([compiler, "-std=c++17", "-O2", "-DBIZIC_EXPERIMENT=1",
            "-I", src, "-I", diff, src / "measure.cpp", src / "session.cpp", "-o", directory / "measure"], check=True)
    return data


def run(directory, data, case, index):
    out = sp.check_output([directory / "measure", data, case], text=True)
    (directory / f"{case}.{index}.tsv").write_text(out)
    samples, owners, menus = {}, {}, {}
    for line in out.splitlines():
        kind, name, *fields = line.split("\t")
        target = {"sample": samples, "owner": owners, "menu": menus}[kind]
        target[name] = list(map(int, fields))
    retained = samples["loaded"][2] - samples["base"][2]
    assert sum(b for b, n in owners.values()) == retained
    print(case, index, f"heap {retained/2**20:.2f} MiB", flush=True)
    return samples, owners, menus


def replay(directory, data, case):
    path = directory / (case + ".metadata.tsv")
    with (directory / "keys.txt").open() as keys, (directory / (case + ".log")).open("w") as log:
        out = sp.check_output([directory / "measure", data, path, case], stdin=keys, stderr=log, text=True)
    # Timestamps vary. Keep the actual key, schema, committed text and menu.
    traces = []
    for line in out.splitlines():
        schema, key, commit, _, *menu = line.split("\t")
        traces.append((schema, key, commit, menu))
    notes = path.read_text().splitlines()
    assert len(traces) == 4364 and len(notes) == 18
    (directory / f"{case}.trace").write_text("\n".join("\t".join((s, k, c, *m)) for s,k,c,m in traces))
    print("replayed", case, flush=True)
    return traces, notes


def report(directory, data, rounds, jobs):
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        runs = {(case, i): pool.submit(run, directory, data, case, i)
                for i in range(rounds) for case in (CASES if i % 2 == 0 else reversed(CASES))}
    rows = {}
    for case in CASES:
        samples = [runs[case, i].result()[0] for i in range(rounds)]
        heaps = [s["loaded"][2] - s["base"][2] for s in samples]
        assert min(heaps) == max(heaps), case
        rss = [s["loaded"][0] for s in samples]
        peak = [s["loaded"][1] for s in samples]
        rows[case] = dict(heap_bytes=heaps[0], rss_kib=median(rss), peak_kib=median(peak),
                          rss_runs=rss, peak_runs=peak)
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        variants = dict(zip(CASES, pool.map(lambda case: replay(directory, data, case), CASES)))
    original, notes = variants["full"]
    for case, (records, meta) in variants.items():
        assert all(a[:2] == b[:2] for a,b in zip(original, records))
        rows[case].update(commit_changes=sum(a[2] != b[2] for a,b in zip(original, records)),
                          menu_changes=sum(a[3] != b[3] for a,b in zip(original, records)),
                          metadata_changes=[a.split("\t")[0] for a,b in zip(notes,meta) if a != b])
    samples, owners, menus = runs["full", 0].result()
    summary = dict(commit=BASE, rounds=rounds, jobs=jobs, measurements=rows,
                   full_samples=samples, full_owners=owners, full_menus=menus,
                   sha256={p.name: sha256(p.read_bytes()).hexdigest() for p in sorted(data.glob("*.tsv"))})
    (directory / "summary.json").write_text(json.dumps(summary, indent=2)+"\n")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    cli.add_argument("--rounds", type=int, default=3)
    cli.add_argument("--jobs", type=int, default=1)
    args = cli.parse_args()
    if args.rounds < 1 or args.jobs < 1:
        cli.error("rounds and jobs must be positive")
    work = args.directory.resolve()
    work.mkdir(parents=True)
    report(work, stage(work), args.rounds, args.jobs)

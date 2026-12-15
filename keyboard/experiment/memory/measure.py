"""Linux. Compare two builds against a trusted diff/run.py output at 0d91b29."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "diff"))
import run as diff
from compare import cases, read_traces


def build(work, base, packed):
    work.mkdir(parents=True)
    env = dict(diff.ENV, BIZIC_PACKED=str(int(packed)))
    def call(*cmd):
        subprocess.run(cmd, cwd=work, env=env, check=True)

    start = time.monotonic()
    call("bash", diff.RIME / "native/build.sh", work)
    elapsed = time.monotonic() - start
    call("bash", diff.RIME / "native/test.sh", work)
    flags = ["-DBIZIC_PACKED=1"] if packed else []
    call(diff.CXX, "-O2", "-std=c++17", "-DBIZIC_EXPERIMENT=1", *flags, "-I", diff.SRC,
         diff.HERE / "core.cpp", diff.SRC / "lexicon.cpp", diff.SRC / "session.cpp", "-o", "session")
    deploy(work, base)
    return round(elapsed, 3)


def deploy(work, base):
    (work / "shared").symlink_to(base / "shared")
    (work / "profile").symlink_to(work / "user")
    subprocess.run(["rime_deployer", "--build", "profile", "shared", "profile/build"],
                   cwd=work, env=diff.ENV, check=True)
    subprocess.run([diff.CXX, "-O2", "-std=c++17", "-DNATIVE", diff.HERE / "rime.cpp",
                    "-Wl,--no-as-needed", "-lrime", work / "librime-bizic.so", "-o", "native"],
                   cwd=work, env=diff.ENV, check=True)


def memory(pid):
    values = {}
    for file in ("smaps_rollup", "status"):
        for line in Path(f"/proc/{pid}/{file}").read_text().splitlines():
            name, _, rest = line.partition(":")
            if name in ("Rss", "Pss", "Pss_File", "Private_Dirty", "VmHWM"):
                values[name] = int(rest.split()[0])
    return values


def replay(work, name, output, base, tests, passes):
    output.mkdir(parents=True)
    args = diff.probe(work, name, output)
    trace = output / (name + ".tsv")
    expected = (base / "results" / trace.name).read_text().splitlines()
    def signature(line, reference=False):
        schema, key, commit, latency, *pairs = line.rstrip("\n").split("\t")
        # Only the new builds shorten the source marker. Compare every
        # other byte of the reference comment, including leading spacing.
        if reference and work != base:
            for i in range(1, len(pairs), 2):
                if pairs[i].endswith(" · 组合"):
                    pairs[i] = pairs[i].removesuffix(" · 组合") + "‹组›"
        return schema, key, commit, pairs

    checkpoints = []
    with subprocess.Popen(args, cwd=work, env=diff.ENV, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, stderr=subprocess.PIPE) as proc, trace.open("w") as out:
        try:
            for iteration in range(passes):
                for n, (test, want) in enumerate(zip(tests, expected, strict=True)):
                    proc.stdin.write(f"{test.schema} {test.key}\n")
                    proc.stdin.flush()
                    line = proc.stdout.readline()
                    if not line or signature(line) != signature(want, reference=True):
                        raise RuntimeError((output, iteration, n, want, line or proc.stderr.read()))
                    if not iteration:
                        out.write(line)
                        if n == 0:
                            checkpoints.append(memory(proc.pid))
                checkpoints.append(memory(proc.pid))
        finally:
            proc.stdin.close()
        if proc.wait():
            raise RuntimeError(proc.stderr.read())
        (output / (name + ".log")).write_text(proc.stderr.read())
    if name == "session":
        file = "session.metadata.tsv"
        if (output / file).read_bytes() != (base / "results" / file).read_bytes():
            raise RuntimeError(f"metadata mismatch in {output}")
    _, metrics = read_traces(output, name, tests)
    return dict(metrics, first_and_passes_kib=checkpoints)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("baseline", type=Path)
    cli.add_argument("work", type=Path)
    cli.add_argument("--reuse", action="store_true", help="reuse the built binaries in work")
    cli.add_argument("--output", default="measurements")
    cli.add_argument("--rounds", type=int, default=3)
    cli.add_argument("--passes", type=int, default=3, help="passes in the last round for each engine")
    args = cli.parse_args()
    base = args.baseline.resolve()
    root = args.work.resolve()
    tests = cases(2048)
    if (base / "results/keys.txt").read_text() != "".join(f"{t.schema} {t.key}\n" for t in tests):
        raise ValueError("Run the unmodified reference with default sample count")
    if not args.reuse:
        builds = {v: build(root / v, base, v == "mapped") for v in ("portable", "mapped")}
        (root / "build.json").write_text(json.dumps(builds))
    folder = root / args.output
    folder.mkdir()
    data = []
    jobs = [("base", base, "lua")]
    for mode in ("base", "portable", "mapped"):
        for engine in ("native", "session"):
            jobs.append((mode, base if mode == "base" else root / mode, engine))
    for i in range(1, args.rounds + 1):
        for mode, work, engine in jobs if i % 2 else reversed(jobs):
            item = f"{mode}-{engine}"
            row = replay(work, engine, folder / f"{i}-{item}", base, tests,
                         args.passes if i == args.rounds else 1)
            data.append(dict(engine=item, round=i, **row))
            print(i, item, row, flush=True)
            (folder / "results.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()

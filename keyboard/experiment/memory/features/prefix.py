"""Replay every intermediate prefix of the 60 pinned baseline inputs after run.py."""
from pathlib import Path
import subprocess
import sys


def replay(work, case, inputs):
    assets = work / "keyboard/shared/bundle/Assets"
    cmd = [work / "measure", assets, work / f"{case}.prefix.meta", case]
    result = subprocess.run(cmd, input=inputs, text=True, capture_output=True, check=True)
    records = result.stdout.splitlines()
    assert len(records) == 385
    return [record.split("\t")[4:] for record in records]


def compare(work):
    keys = (work / "keyboard/rime/comparison-keys.txt").read_text().splitlines()
    inputs = "".join(f"bizic {k[:n]}\n" for k in keys for n in range(1, len(k) + 1))
    assert len(keys) == 60 and len(inputs.splitlines()) == 385
    original = replay(work, "full", inputs)
    for case in ("prefix", "desktop_subset", "optional_prefix"):
        menu = replay(work, case, inputs)
        changed = sum(a != b for a, b in zip(original, menu))
        lost = sum(bool(a) and not b for a, b in zip(original, menu))
        print(f"{case}: {changed} changed menus, {lost} became empty")


if __name__ == "__main__":
    compare(Path(sys.argv[1]).resolve())

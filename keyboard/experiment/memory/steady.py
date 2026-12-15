"""Distinguish repeated librime schema loading from a continuous session."""
from pathlib import Path
import json
import subprocess
import sys
import tempfile

from measure import diff, memory


def sample(work, continuous):
    with tempfile.TemporaryDirectory() as tmp:
        command = diff.probe(work, "native", Path(tmp))
        if continuous:
            command.append("--continuous")
        records = []
        with subprocess.Popen(command, cwd=work, env=diff.ENV, stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) as proc:
            try:
                for n in range(1, 13093):
                    proc.stdin.write("bizic mairou\n")
                    proc.stdin.flush()
                    row = proc.stdout.readline().split("\t")
                    assert row[2] == "sǐ pū" and row[5].strip() == "买肉‹组›" and row[7].strip() == "卖肉‹组›"
                    if n in (1, 4364, 8728, 13092):
                        records.append(dict(queries=n, **memory(proc.pid)))
            finally:
                proc.stdin.close()
            if proc.wait():
                raise RuntimeError(proc.stderr.read())
        return records


if __name__ == "__main__":
    root = Path(sys.argv[1]).resolve()
    print(json.dumps({k: sample(root, flag) for k, flag in
                      (("continuous", True), ("reselect", False))}, indent=2))

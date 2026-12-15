"""Linux. Reuse the four trusted probes from run.py. Never reuse a Rime session."""
import argparse
import ctypes
import json
from pathlib import Path
import subprocess
import tempfile
import time

from run import ENV, probe


def first_key(work, engine):
    with tempfile.TemporaryDirectory() as temp:
        args = probe(work, engine, Path(temp))
        with subprocess.Popen(args, cwd=work, env=ENV, text=True, stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE) as proc:
            proc.stdin.write("bizic n\n")
            proc.stdin.flush()
            # Keep stdin open until sampling. Otherwise a fast probe can
            # already be tearing down the dictionary or writing metadata.
            try:
                sample = {}
                for field in ("ready_us", "first_us"):
                    line = proc.stderr.readline()
                    if not line.startswith(field + " "):
                        raise RuntimeError(f"{engine} failed at {field}: {line}")
                    sample[field] = float(line.split()[1])
                # POSIX process CPU time includes loader and helper threads.
                clock = ctypes.c_int()
                if ctypes.CDLL(None).clock_getcpuclockid(proc.pid, ctypes.byref(clock)):
                    raise RuntimeError("Cannot sample process CPU")
                sample["process_cpu_ms"] = time.clock_gettime_ns(clock.value) / 1e6
                status = Path(f"/proc/{proc.pid}/status").read_text()
                sample["peak_kib"] = int(status.split("VmHWM:", 1)[1].split()[0])
            finally:
                proc.stdin.close()
            if proc.wait() != 0:
                raise RuntimeError(proc.stderr.read())
            return sample


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("--rounds", type=int, default=3)
    args = parser.parse_args()
    for i in range(args.rounds):
        for name in ("legacy", "session", "native", "lua"):
            values = first_key(args.work.resolve(), name)
            print(json.dumps({"round": i + 1, "engine": name, **values}), flush=True)

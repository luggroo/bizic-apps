import json
from pathlib import Path

P = Path("r5")


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def save(p, d):
    Path(p).write_text(
        json.dumps(d, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8"
    )

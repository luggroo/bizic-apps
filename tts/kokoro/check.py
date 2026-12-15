"""Offline verification. No download, no user recordings."""

import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)
if not Path("assets.json").is_file():
    sys.exit("Run python prepare.py first. See README.md.")
for file, h in json.loads(Path("assets.json").read_text("utf-8"))["sha256"].items():
    assert hashlib.sha256(Path(file).read_bytes()).hexdigest() == h, file
print("OK · 文件校验")
subprocess.run(["node", "test-frontend.cjs", "--vocab"], check=True)
from general.phrasing import chunks, parse


def read(*texts):
    return parse([dict(ye=y, id="case", r8=True) for y in texts])


a, b, c, d, e, f, g, h, i = read(
    "laiv biev gir",
    "lofbuxcer bievlir",
    "paxgux biev gir",
    "kuaivkuaiv tax lir",
    "avper",
    "hxix sir",
    "garrargarrar",
    "xiev liv xiev liv",
    "biev",
)
assert (
    a["text"] == "lai↘piɛ↘ kɨ↓"
    and a["attachments"] == [1]
    and a["words"][1]["host"] == 0
)
assert b["attachments"] == [] and b["words"][-1]["word"] == "bievlir"
assert c["text"].count("ku→piɛ↘ ") == 1 and c["attachments"] == [2]
assert d["v"][:2] == ["high", "end"] and e["v"][0] == "before-r"
assert f["text"] == "ɣɨ→ sɨ↓"
assert g["groups"] == [{"start": 0, "kind": "word"}] and h["groups"] == [
    {"start": 0, "kind": "split"}
]
assert not i["attachments"]
assert chunks("ngaf，naf.") == [("ngaf", "，"), ("naf", ".")]
assert not read(chunks("laiv | biev")[1][0])[0]["attachments"]
assert read("genvgenv")[0]["v"] == ["high", "end"]
assert read("mivtanxzer")[0]["v"][0] == "high"
assert read("*suxqir ~hxer")[0]["marks"] == [[0, "*"], [2, "~"]]
for row in read("pongrnir", "laiv pongrnir"):
    coda = row["text"].index("ŋ↓n")
    assert row["baseDelta"] == [[coda, -2], [coda + 1, -2]]
try:
    read("ng9")
except ValueError:
    pass
else:
    raise AssertionError("unknown tone")
print("OK · 词界、前附着、调形、四音节、重音、无效输入")
from general.phrasing import refine_duration


def changes(y):
    r = read(y)[0]
    rec = dict(text=r["text"], change=[], durations=[4] * (len(r["text"]) + 2))
    return r, dict(refine_duration(r, rec, []))


assert changes("genv genv")[1] == {} and changes("genvgenv")[1]
assert changes("garrargarrar")[0]["fall_targets"] == [0, 2]
assert changes("gaxlaxgaxlax")[0]["fall_targets"] == []
assert changes("kuaivkuaiv")[1] and not changes("gux")[1]
print("OK · 连写与跨词、调类与介音边界")
if "--audio" in sys.argv:
    import tempfile

    from say import synth

    with tempfile.TemporaryDirectory() as tmp:
        dst = Path(tmp) / "test.wav"
        a = synth("laiv biev gir", dst, extra_ms=0)
        b = synth("laiv biev gir", dst)

        def duration(q):
            t = q["clauses"][0]["syllable_ms"]
            assert t[0][1] == t[1][0]
            return t[1][1] - t[1][0]

        assert abs(duration(b) - duration(a) - 75) < 0.2
        print("OK · 声学推理", a["sha256"], b["sha256"])

"""Local synthesis from a dictionary entry, spelling or IPA."""

import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path

START = Path.cwd()
os.chdir(Path(__file__).resolve().parent)
os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
if not Path("assets.json").is_file():
    raise SystemExit("Run python prepare.py first. See README.md.")
import numpy as np
import soundfile as sf

import studio
from collect import load, save
from general import phrasing
from general.transfer import base, cells, measure, run_one, setup6
from room import mix_r5
from studio import case, render


def baseline(r, d):
    k = r["id"]
    text = r["text"]
    studio.W = mix_r5.W = d
    change = r.get("baseDelta", [])
    if "ɣ" in text:
        a = render(case(k + "-native", text, 0.75, change=change))
        b = render(case(k + "-air", text, 0.75, "ʁtxt", change=change))
        q = mix_r5.run(a, b, 0.35, k)
    else:
        q = render(case(k, text, 0.75, change=change))
    y = sf.read(d / (k + ".wav"))[0]
    ranges = np.array(cells(text, np.array(q["durations"]))) - q["offset"] / 24000
    obs = measure(y, ranges)
    base[k] = q
    return q, obs


def synth(
    text,
    dest,
    mode="r81",
    extra_ms=None,
    gap_ms=140,
    speed=1.0,
    medial="short",
    genv="close",
    notation="ye",
    entry=None,
):
    setup6()
    if extra_ms is None:
        extra_ms = 75 if mode == "r81" else 0
    if mode != "r81" and (medial != "short" or genv != "close"):
        raise ValueError("介音和重复词选项仅支持 r81")
    newer = mode in ["r8", "r81"]
    if (
        not 0.75 <= speed <= 1.35
        or extra_ms not in range(0, 151, 25)
        or not 0 <= gap_ms <= 1000
    ):
        raise ValueError("参数超出范围")
    if not newer and (
        extra_ms or gap_ms != 140 or speed != 1.0 or set(text) & set("*~|＊｜")
    ):
        raise ValueError("额外控制仅适用于 r8 和 r81")
    profile = load(Path("assets.json"))["preset"]
    if profile == "rules":
        if mode in ("ling", "shape"):
            raise ValueError("These R7 controls require the private research profile.")
        profiles = {"ling": dict(rules_only=True)}
    else:
        profiles = {p["mode"]: p for p in load(Path("general/for_new_text.json"))}
    for name in ["r8", "r81"]:
        profiles[name] = dict(profiles["ling"], mode=name)
    entries = phrasing.chunks(text) if newer else [(text, "")]
    rows = phrasing.parse(
        [
            dict(
                input=t,
                notation=notation,
                id="part" + str(i),
                r8=newer,
                r81=mode == "r81",
                medial=medial,
                genv=genv,
                question=bool(set(p) & set("?？")),
                punct=p,
                extra_ms=extra_ms,
                speed=speed,
            )
            for i, (t, p) in enumerate(entries)
        ]
    )
    dest = Path(dest)
    dest.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp)
        buf = []
        offset = 0
        for i, r in enumerate(rows):
            k = r["id"]
            q, obs = baseline(r, d)
            if mode == "r6":
                file = k
                r["result"] = q
            else:
                file, r["result"] = run_one((r, profiles[mode], d), obs)
            z = sf.read(d / (file + ".wav"))[0]
            out = r["result"]
            edges = (
                np.array(cells(r["text"], np.array(out["durations"])))
                - out["offset"] / 24000
            )
            r["pitch_st"] = measure(z, edges)["pitch"]
            if newer and len(rows) > 1:
                active = np.flatnonzero(abs(z) > 0.025 * abs(z).max())
                lo = max(0, active[0] - 720) if i else 0
                hi = min(len(z), active[-1] + 720) if i < len(rows) - 1 else len(z)
                z = z[lo:hi]
                edges -= lo / 24000
                z[:120] *= np.linspace(0, 1, 120)
                z[-120:] *= np.linspace(1, 0, 120)
            r["syllable_ms"] = np.round((edges + offset / 24000) * 1000, 1).tolist()
            buf.append(z)
            offset += len(z)
            if i < len(rows) - 1:
                pause = gap_ms * 24
                buf.append(np.zeros(pause))
                offset += pause
        data = np.concatenate(buf)
        assert np.all(np.isfinite(data)) and 0 < np.max(np.abs(data)) < 1
        sf.write(dest, data, 24000, subtype="PCM_16")
        meta = dict(
            preset=profile,
            input=text,
            notation=notation,
            entry=entry,
            ye="".join(row["ye"] + row["punct"] for row in rows),
            mode=mode,
            extra_ms=extra_ms,
            speed=speed,
            gap_ms=gap_ms,
            seconds=len(data) / 24000,
            sha256=hashlib.sha256(dest.read_bytes()).hexdigest(),
            clauses=rows,
        )
        save(dest.with_suffix(".json"), meta)
        return meta


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="龙山福石 · 云希 · 输入带调文本，或指定词条 ID"
    )
    source = parser.add_mutually_exclusive_group()
    source.add_argument("text", nargs="?", help="默认叶氏拼音，以空格分词")
    source.add_argument("--entry", help="词条 ID 或合并前的旧 ID，需先运行 make data")
    parser.add_argument("--form", help="指定词条的叶氏拼音词形")
    parser.add_argument(
        "--notation", choices=["ye", "ipa", "accent", "brassett"], default="ye"
    )
    parser.add_argument(
        "--mode",
        choices=["r81", "r8", "r6", "ling", "shape"],
        default="r81",
        help="r81 为新版，r8 为旧版，ling 和 shape 为 R7 对照",
    )
    parser.add_argument(
        "--biev-ms",
        type=int,
        choices=list(range(0, 151, 25)),
        default=None,
        help="助词元音延长毫秒数，r81 默认 75，r8 默认 0",
    )
    parser.add_argument(
        "--kuai",
        choices=["short", "medium", "original"],
        default="short",
        help="kuai 介音长度",
    )
    parser.add_argument(
        "--genv",
        choices=["close", "moderate", "original"],
        default="close",
        help="genvgenv 衔接控制",
    )
    parser.add_argument(
        "--gap-ms", type=int, default=140, help="分句间额外静音，0 到 1000 毫秒"
    )
    parser.add_argument(
        "--speed", type=float, default=1.0, help="相对 R8 的语速，0.75 到 1.35"
    )
    parser.add_argument("-o", "--out", type=Path, help="输出 WAV 路径")
    a = parser.parse_args()
    entry = None
    if a.entry is not None:
        if a.notation != "ye":
            parser.error("--entry 使用词典中的叶氏拼音词形")
        cmd = ["node", "entry.cjs", a.entry]
        if a.form is not None:
            cmd.append(a.form)
        result = subprocess.run(cmd, encoding="utf-8", capture_output=True)
        if result.returncode:
            parser.error(result.stderr.strip())
        entry = json.loads(result.stdout)
        a.text = entry["ye"]
    elif a.form is not None:
        parser.error("--form 需要与 --entry 一起使用")
    elif a.text is None:
        if a.notation != "ye":
            parser.error("请提供带调文本")
        a.text = "ngaf"
    suffix = hashlib.sha256(
        json.dumps(
            [a.text, a.notation, entry, a.biev_ms, a.speed, a.gap_ms, a.kuai, a.genv]
        ).encode()
    ).hexdigest()[:10]
    dst = START / a.out if a.out else Path("output") / (suffix + "-" + a.mode + ".wav")
    if dst.suffix.lower() != ".wav":
        parser.error("请使用 .wav 后缀")
    try:
        r = synth(
            a.text,
            dst,
            a.mode,
            a.biev_ms,
            a.gap_ms,
            a.speed,
            a.kuai,
            a.genv,
            notation=a.notation,
            entry=entry,
        )
    except ValueError as e:
        parser.error(str(e))
    print(f"{dst.resolve()}  {r['seconds']:.2f} s")
    for p in r["clauses"]:
        print(p["ye"], "→", p["ipa"], "→", p["text"])

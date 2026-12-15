"""R8. Change prosodic grouping, preserve lexical boundaries and tone labels."""

import json
import re
import subprocess

import numpy as np


def parse(rows):
    p = subprocess.run(
        ["node", "general/new_text.cjs"],
        input=json.dumps(rows).encode(),
        capture_output=True,
    )
    if p.returncode:
        raise ValueError(p.stderr.decode().strip())
    return json.loads(p.stdout)


def chunks(ye):
    # A punctuation boundary overrides clitic attachment. Never fuse across clauses.
    parts = re.findall(r"([^，、,。.!?！？;；·…|｜]+)([，、,。.!?！？;；·…|｜]*)", ye)
    out = [(" ".join(x.split()), punct) for x, punct in parts if x.strip()]
    if not out:
        raise ValueError("请提供带调号的文本")
    return out


def policy(row, ctrl):
    for g in row["groups"]:
        i = g["start"]
        if g["kind"] == "split":
            # Keep separate words. Limit extra slowing in repeated sequences.
            for c in ctrl[i : i + 4]:
                c["scale"] = c["scale"] ** 0.23
                c["pitch"] = (0.38 * np.array(c["pitch"])).tolist()
                c["db"] *= 0.38
        else:
            # Subtle 2+2, no inserted pause inside a word.
            for j, c in enumerate(ctrl[i : i + 4]):
                c["scale"] = c["scale"] ** 0.5 * [0.96, 1.035, 0.96, 1.065][j]
                c["pitch"] = (
                    0.55 * np.array(c["pitch"]) + (0.50 if j < 2 else -0.50)
                ).tolist()
                c["db"] += 0.3 if j < 2 else -0.45
    for i, mark in row["marks"]:
        c = ctrl[i]
        strong = mark == "*"
        c["scale"] *= 1.16 if strong else 0.88
        c["db"] += 2 if strong else -1.8
        c["pitch"] = (np.array(c["pitch"]) + (0.6 if strong else -0.35)).tolist()
    for c in ctrl:
        c["scale"] /= row["speed"]


def lengthen(row, t, delta):
    # Positive extra duration goes to the nucleus only, not the stop or the gap.
    matches = list(re.finditer("[^ →↗↓↘]+[→↗↓↘]", t))
    change = dict(delta)
    for i in row["attachments"]:
        m = matches[i]
        assert m.group() == "piɛ↘" and matches[i - 1].end() == m.start()
        j = m.start() + 2
        change[j] = change.get(j, 0) + row["extra_ms"] // 25
    return [[int(j), int(v)] for j, v in sorted(change.items()) if v]


def v_target(p, context):
    # Track the observed contour's centre. Only replace macroscopic within-tone slope.
    p = np.asarray(p)
    t = np.linspace(-0.5, 0.5, len(p))
    depth = 0.20 if context == "high" else 1.75
    return np.mean(p) - depth * t


def refine_duration(row, rec, delta):
    text = rec["text"]
    parts = list(re.finditer("[^ →↗↓↘]+[→↗↓↘]", text))
    changes = dict(delta)
    old = dict(rec["change"])
    ds = rec["durations"]

    def size(j):
        return int(ds[j + 1]) - old.get(j, 0) + changes.get(j, 0)

    def adjust(j, n):
        changes[j] = changes.get(j, 0) + n

    def shorten(j, limit):
        n = max(0, size(j) - limit)
        adjust(j, -n)
        return n

    repairs = []
    targets = []
    for i, m in enumerate(parts):
        tok = m.group()
        if tok.startswith("kʰuai") and row.get("medial") != "original":
            j = m.start() + 2
            before = size(j)
            limit = (
                min(3, max(2, round(before * 0.56)))
                if row.get("medial") == "medium"
                else max(1, min(2, round(before * 0.36)))
            )
            n = shorten(j, limit)
            if n:
                adjust(j + 1, min(1, n))
            repairs.append(
                dict(syllable=i, kind="short-medial", frames=[before, size(j)])
            )
        if (
            i + 1 < len(parts)
            and parts[i + 1].start() == m.end()
            and tok == parts[i + 1].group()
            and tok == "keŋ↘"
            and row.get("genv") != "original"
        ):
            n = shorten(m.end() - 1, 1)
            moved = 0
            if row.get("genv") != "moderate":
                moved = shorten(m.end() - 2, 2)
                n += shorten(m.end(), 2)
                if n:
                    adjust(m.end() + 1, 1)
            repairs.append(dict(syllable=i, kind="close-repeat", removed=n + moved))
    for group in row["groups"]:
        if group["kind"] != "word":
            continue
        i = group["start"]
        if not all(parts[k].group().endswith("↓") for k in range(i, i + 4)):
            continue
        for k in (i, i + 2):
            targets.append(k)
            if shorten(parts[k].end() - 1, 2):
                adjust(parts[k].end() - 2, 1)
        repairs.append(dict(syllable=i, kind="low-ABAB"))
    row["repairs"] = repairs
    row["fall_targets"] = targets
    return [[int(j), int(v)] for j, v in sorted(changes.items()) if v]

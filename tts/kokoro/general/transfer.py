import hashlib
import re
from pathlib import Path

import numpy as np
import parselmouth as pm
import soundfile as sf
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import fftconvolve

import studio
from general import phrasing
from kok_lab import control, core
from room import mix_r5
from studio import setup
from tone6 import shape

G = Path("general")
base = {}
Q = control.Q


def key(row):
    return row["tracks"][0][0]


def span(y):
    return len(y) / 24000


def setup6():
    setup()
    studio.control.shape = shape.shape


def cells(text, d):
    edge = np.cumsum(d) * 0.025
    matches = list(re.finditer("[^ →↗↓↘]+[→↗↓↘]", text))
    return [
        (
            float(edge[m.start()]),
            float(edge[m.end() if ix < len(matches) - 1 else m.end() - 1]),
        )
        for ix, m in enumerate(matches)
    ]


def pitch24(x, real=False):
    p = pm.Sound(x.astype("float64"), 24000).to_pitch(
        0.005, 96 if real else 70, 355 if real else 405
    )
    return p.xs(), p.selected_array["frequency"]


def contour(t, y, a, b):
    ix = (t >= a) & (t < b) & (y > 0)
    v = 12 * np.log2(y[ix])
    if len(v) < 3:
        return None
    z = median_filter(v, size=5, mode="nearest")
    z = z[abs(z - np.median(z)) < 8]
    if len(z) < 3:
        return None
    return np.interp(Q, np.linspace(0, 1, len(z)), gaussian_filter1d(z, 0.95))


def measure(x, ranges, human=False):
    tx, y = pitch24(x, human)
    vals = []
    energy = []
    counts = []
    for a, b in ranges:
        z = contour(tx, y, a, b)
        vals.append(None if z is None else z.tolist())
        seg = x[max(0, round(a * 24000)) : round(24000 * b)]
        energy.append(round(10 * np.log10(1e-8 + np.mean(seg**2)), 3))
        counts.append(int(np.sum((tx >= a) & (tx < b) & (y > 0))))
    return dict(pitch=vals, db=energy, n=counts)


def feed(r, air=False, edits=None):
    text = r["text"]
    a = core.feed(text, "zm_yunxi", speed=r["rate"])
    if air:
        a["input_ids"][a["input_ids"] == core.vocab["ɣ"]] = 206
    delta = np.zeros_like(a["input_ids"], dtype=np.float32)
    for i, v in r["change"] if edits is None else edits:
        delta[0, i + 1] += v
    a["duration_delta"] = delta
    return a


def analysis(r):
    t = base[key(r)]["text"]
    parts = re.findall("[^ →↗↓↘]+[→↗↓↘]", t)
    ts = ["xfrv"["→↗↓↘".index(u[-1])] for u in parts]
    w = r["words"]
    out = []
    for j, word in enumerate(w):
        size = word["size"]
        pos = word["pos"]
        for b in range(size):
            i = len(out)
            after = w[j + 1]["pos"] if j + 1 < len(w) else "$"
            weak = pos in ["pt", "topic", "case?", "particle?"]
            flags = {
                "lenword": min(size - 1, 2),
                "wbegin": b == 0,
                "wend": b == size - 1,
                "before": ts[i - 1] if i else "^",
                "after": ts[i + 1] if i + 1 < len(ts) else "$",
                "t": ts[i],
                "rel": i / max(1, len(parts) - 1) - 0.5,
                "first": i == 0,
                "last": i == len(parts) - 1,
                "long": (len(parts) - 5) / 4,
                "aspirated": "ʰ" in parts[i],
                "nasal": "ŋ" in parts[i],
                "open": not re.search("[nŋ][→↗↓↘]", parts[i]),
                "cplx": len(parts[i]) >= 4,
                "noun": pos in ["n", "pro"],
                "quantity": pos in ["num", "clf"],
                "pred": pos == "pred",
                "adverb": pos == "adv",
                "weak": weak,
                "preweak": after in ["pt", "topic", "case?", "particle?"]
                and b == size - 1,
                "root": pos == "pred" and b == 0,
                "focus": pos == "pred" and after in ["pt", "$"] and b == 0,
                "repeat": size == 4,
                "secondpair": size == 4 and b >= 2,
                "foot": (i % 2 == 0),
                "pairend": b % 2 == 1 and size == 4,
                "question": r["question"] and i == len(parts) - 1,
                "topic": pos == "topic",
                "case": pos == "case?",
            }
            out.append(flags)
    assert len(out) == len(parts)
    return out


def vector(a, mode):
    if mode == "rate":
        return np.zeros(1)
    row = []
    for x in ["t", "before", "after"]:
        row.extend(
            [
                float(a[x] == v) * ({"t": 1.5, "before": 0.72, "after": 0.72}[x])
                for v in "xfrv^$"
            ]
        )
    row.extend(float(a[x]) for x in "rel first last long aspirated nasal cplx".split())
    if mode == "struct":
        row.extend(
            float(a[x])
            for x in "lenword wbegin wend noun quantity pred adverb weak preweak root focus foot repeat secondpair pairend topic case question".split()
        )
    return np.array(row)


def edits(rec, ctrl):
    t = rec["text"]
    d = np.array(rec["durations"])
    change = np.zeros(len(t), int)
    for j, n in rec["change"]:
        change[j] += n
    rem = 0
    for i, (m, c) in enumerate(zip(re.finditer("[^ →↗↓↘]+[→↗↓↘]", t), ctrl)):
        ix = np.arange(m.start(), m.end() - int(i == len(ctrl) - 1))
        v = d[ix + 1].copy().astype(int)
        diff = (c["scale"] - 1) * v.sum() + rem
        delta = int(round(diff))
        rem = diff - delta
        w = np.array(
            [
                1.0 if t[j] in "auoiɛɨɤ" else 0.46 if t[j] not in "→↗↓↘ŋ" else 0.2
                for j in ix
            ]
        )
        a = v.copy()
        for _ in range(abs(delta)):
            if delta > 0:
                a[np.argmax(w / (1 + a - v))] += 1
            elif a.max() > 1:
                a[np.argmax((a - 1) / (w + 0.85))] -= 1
        change[ix] += a - v
    return [[int(i), int(n)] for i, n in enumerate(change) if n]


def features(a, mode):
    v = vector(a, "context")
    if mode == "ling":
        extra = np.array(
            [
                a[n]
                for n in "lenword wbegin wend noun quantity pred adverb weak preweak root focus repeat secondpair pairend topic case question".split()
            ],
            float,
        )
        v = np.r_[v, extra * 0.85]
    return np.r_[
        v,
        float(a["first"] and a["t"] in "xv"),
        float(a["last"] and a["t"] in "xv"),
        float(a["first"] and a["t"] in "rf"),
        float(a["last"] and a["t"] in "rf"),
    ]


def plan_text(r, model):
    if model.get("rules_only"):
        # Keep the base synthesizer timing. Apply text rules without any speaker regression.
        return [dict(scale=1.0, db=0.0, pitch=[0.0] * len(Q)) for _ in analysis(r)]
    a = analysis(r)
    q = np.stack([features(z, model["mode"]) for z in a]) @ np.array(model["beta"])
    q -= q.mean(0)
    count = len(a)
    # length is estimated separately to avoid accumulating local errors
    factor = model["rate"] if count > 1 else 0
    ans = []
    for i, z in enumerate(a):
        shift = gaussian_filter1d(q[i, 2:], 1.1)
        L = factor + q[i, 0]
        db = 0.42 * q[i, 1]
        ans.append(
            dict(
                scale=float(np.exp(np.clip(L, -0.19, 0.51))),
                db=float(np.clip(db, -1.6, 1.6)),
                pitch=np.clip(shift, -2.6, 2.6).tolist(),
            )
        )
    return ans


def run_one(job, obs):
    r, model, dst = job
    rec = base[key(r)]
    t = rec["text"]
    tag = r["id"] + "-" + model["mode"]
    is8 = model["mode"] in ("r8", "r81")
    ctrl = plan_text(r, dict(model, mode="ling") if is8 else model)
    if is8:
        phrasing.policy(r, ctrl)
    delta = edits(rec, ctrl)
    if is8:
        delta = phrasing.lengthen(r, t, delta)
    if r.get("r81"):
        delta = phrasing.refine_duration(r, rec, delta)
    a = feed(rec, edits=delta)
    f, d, n = core.signal(a)
    g, al = shape.shape(t, f, d, n, amount=0.69, limit=9.0)
    ranges = cells(t, d)
    # Only the reference synthesizer's own output is used, never a reading of the target.
    for k in range(2):
        x, _, dd, _ = core.render(a, g)
        assert np.array_equal(dd, d)
        if k:
            break
        y = measure(x, ranges)
        shift = np.zeros(len(g))
        for i, (c, edge) in enumerate(zip(ctrl, al)):
            if not edge:
                continue
            l, h = edge
            prior = c["pitch"]
            if y["pitch"][i] and obs["pitch"][i] and min(y["n"][i], obs["n"][i]) >= 6:
                diff = np.array(obs["pitch"][i]) - np.array(y["pitch"][i])
                if is8 and r["v"][i]:
                    target = phrasing.v_target(
                        np.array(obs["pitch"][i]) + prior, r["v"][i]
                    )
                    prior = np.clip(
                        gaussian_filter1d(target - np.array(y["pitch"][i]), 0.9),
                        -4.0,
                        4.0,
                    )
                else:
                    prior = (
                        prior + np.clip(gaussian_filter1d(diff, 1.5), -3.0, 3.0) * 0.86
                    )
            shift[l : h + 1] = np.interp(np.linspace(0, 1, h - l + 1), Q, prior)
        g = (
            2
            ** (
                np.clip(
                    12 * np.log2(g)
                    + gaussian_filter1d(shift, 1.25) * np.clip((f - 30) / 40, 0, 1),
                    -9,
                    9,
                )
                / 12
            )
        ).astype("float32")
    # A second residual check addresses flattening and over-falling in the decoded voice.
    check = []
    if is8 and any(r["v"]):
        observed = measure(x, ranges)
        residual = np.zeros(len(g))

        def loss(meas):
            values = []
            for i, target in check:
                if not meas["pitch"][i] or meas["n"][i] < 7:
                    return np.inf
                actual = np.array(meas["pitch"][i])
                values.append(
                    np.mean(abs(actual - actual.mean() - target))
                    + 0.2 * abs(np.mean(actual) - np.mean(observed["pitch"][i]))
                )
            return np.mean(values)

        for i, context in enumerate(r["v"]):
            if (
                not context
                or i >= len(al)
                or not al[i]
                or observed["n"][i] < 7
                or not observed["pitch"][i]
            ):
                continue
            p = np.array(observed["pitch"][i])
            target = phrasing.v_target(p, context) - np.mean(p)
            check.append((i, target))
            l, h = al[i]
            diff = np.clip(gaussian_filter1d(target - (p - p.mean()), 1.1), -1.7, 1.7)
            residual[l : h + 1] = np.interp(np.linspace(0, 1, h - l + 1), Q, diff)
        if check and np.max(abs(residual)) > 0.30:
            update = gaussian_filter1d(residual, 1.1) * np.clip((f - 30) / 40, 0, 1)
            cand = (2 ** (np.clip(12 * np.log2(g) + update, -9, 9) / 12)).astype(
                "float32"
            )
            x2, _, dd, _ = core.render(a, cand)
            assert np.array_equal(dd, d)
            before = loss(observed)
            after = loss(measure(x2, ranges))
            if after < before:
                x = x2
                g = cand
            r["v_feedback"] = {
                "before": float(before),
                "after": float(min(before, after)),
                "accepted": bool(after < before),
            }
    if r.get("r81"):
        x, g = repair(r, x, g, a, f, d, ranges, al)
    if "ɣ" in t:
        air = feed(rec, True, delta)
        if "level_delta" in a:
            air["level_delta"] = a["level_delta"]
        alt, _, dd, _ = core.render(air, g)
        assert np.array_equal(dd, d)
        centers = [int(np.sum(d[: i + 1])) * 600 for i, c in enumerate(t) if c == "ɣ"]
        mask = np.maximum.reduce(
            [
                np.interp(
                    (np.arange(len(x)) - q) / 24,
                    [-72, -44, -8, 24],
                    [0, 1, 1, 0],
                    left=0,
                    right=0,
                )
                for q in centers
            ]
        )
        x = x + (0.5 - 0.5 * np.cos(np.pi * mask)) * (
            alt - x + 0.35 * fftconvolve(x - alt, mix_r5.taps, mode="same")
        )
    env = np.zeros(len(x))
    for (l, h), c in zip(ranges, ctrl):
        env[round(l * 24000) : round(h * 24000)] = c["db"]
    x *= 10 ** (
        np.interp(
            np.arange(len(x)),
            np.arange(0, len(x), 120),
            gaussian_filter1d(env[::120], 3),
        )
        / 20
    )
    z, offset = core.process(x)
    path = dst / (tag + ".wav")
    sf.write(path, z, 24000)
    assert np.isfinite(z).all() and np.max(abs(z)) < 1
    return tag, dict(
        text=t,
        ids=a["input_ids"][0].tolist(),
        alternate_ids=air["input_ids"][0].tolist() if "ɣ" in t else None,
        ctrl=ctrl,
        change=delta,
        durations=d.tolist(),
        offset=offset,
        sec=round(len(z) / 24000, 4),
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
    )


def repair(row, x, g, a, f, d, ranges, al):
    # In a repeated low-tone foot, compare the two realizations of the same syllable.
    targets = row["fall_targets"]
    if not targets:
        return x, g
    obs = measure(x, ranges)
    ready = (
        lambda i: i < len(al)
        and bool(al[i])
        and obs["pitch"][i] is not None
        and obs["n"][i] >= 10
    )
    change = []
    for i in targets[1::2]:
        j = i + 1
        ref = j - 2
        if not ready(ref) or j >= len(al) or not al[j]:
            continue
        if obs["n"][j] >= 0.45 * obs["n"][ref] or obs["db"][ref] - obs["db"][j] < 3:
            continue
        # The decoder's level predictor is not in dB. Limit correction and verify the waveform.
        l, h = al[j]
        mask = np.zeros(len(f))
        mask[max(0, l - 1) : h + 1] = 1
        mask = gaussian_filter1d(mask, 1.4) * np.clip((f - 48) / 40, 0, 1)
        level = min(4.7, max(2.5, 0.7 * (obs["db"][ref] - obs["db"][j])))
        proposal = dict(a, level_delta=np.array(level * mask, "float32")[None, :])
        gain = (g * 2 ** (mask * 2.4 / 12)).astype("float32")
        y, _, dd, _ = core.render(proposal, gain)
        assert np.array_equal(dd, d)
        new = measure(y, ranges)
        if (
            new["n"][j] > obs["n"][j]
            and new["n"][j] >= 10
            and new["db"][j] <= new["db"][ref] + 6
        ):
            change.append(
                dict(index=j, level=float(level), before=obs["n"][j], after=new["n"][j])
            )
            a.update(proposal)
            x, g, obs = y, gain, new
    row["level_repair"] = change
    # Correct the first beat and measured rises on the second beat. Retain successful low falls.
    falling = set(targets)
    for i in targets:
        j = i + 1
        if ready(j) and np.median(obs["pitch"][j][:4]) < np.median(
            obs["pitch"][j][-4:]
        ):
            falling.add(j)
    falling.update(c["index"] for c in change)
    ok = [i for i in sorted(falling) if ready(i)]
    if not ok:
        return x, g
    axis = np.linspace(0.5, -0.5, len(Q))
    anchors = {
        i: np.mean(obs["pitch"][i]) + axis * (2.7 if i in targets else 3.4) for i in ok
    }

    def err(ob):
        if any(not ob["pitch"][i] or ob["n"][i] < 10 for i in ok):
            return np.inf
        return float(
            np.mean([np.mean(abs(np.array(ob["pitch"][i]) - anchors[i])) for i in ok])
        )

    best = err(obs)
    row["r_feedback"] = [best]
    for _ in range(2):
        residual = np.zeros(len(g))
        for i in ok:
            l, h = al[i]
            pp = np.array(obs["pitch"][i])
            diff = np.clip(gaussian_filter1d(anchors[i] - pp, 1), -3.6, 3.6)
            residual[l : h + 1] = np.interp(np.linspace(0, 1, h - l + 1), Q, diff)
        upd = gaussian_filter1d(residual, 0.92) * np.clip((f - 30) / 40, 0, 1)
        cand = (2 ** (np.clip(12 * np.log2(g) + upd, -10, 10) / 12)).astype("float32")
        y, _, dd, _ = core.render(a, cand)
        assert np.array_equal(dd, d)
        new = measure(y, ranges)
        cost = err(new)
        if cost >= best:
            break
        x, g, best, obs = y, cand, cost, new
        row["r_feedback"].append(best)
        if best < 0.24:
            break
    return x, g

import re

import numpy as np
from scipy.ndimage import gaussian_filter1d

from collect import load
from kok_lab.control import Q, arrows, tones


def shape(
    text, f, d, n, amount=0.8, limit=7.0, shift=0.0, scale=1.0, phrase_scale=0.60
):
    # Use predicted energy-like branch to avoid padded tails and false voiced islands.
    levels = load("tone6/tones.json")
    parts = re.findall("[^ →↗↓↘]+[→↗↓↘]", text)
    if not parts or "".join(parts) != text.replace(" ", ""):
        raise ValueError("每个音节都需要一个调号")
    idx = np.arange(len(f))
    boundaries = np.cumsum(d) * 2
    assert len(d) == len(text) + 2
    edges = [int(boundaries[0])]
    for off, ch in enumerate(text):
        if ch in arrows and off + 1 < len(text) and text[off + 1] != " ":
            edges.append(int(boundaries[off + 1]))
        if ch == " ":
            edges.append(int(round((boundaries[off] + boundaries[off + 1]) / 2)))
    edges.append(int(boundaries[-2]))
    lo = max(0, edges[0] - 14)
    hi = min(len(f), int(boundaries[len(text) - 1]) + 16)
    th = np.clip(np.percentile(f[lo:hi], 90) * 0.39, 48.0, 118.0)
    good = (n > -0.4) & (f > th) & (idx >= lo) & (idx < hi)
    valid = np.flatnonzero(good)
    if valid.size < 4:
        return np.ones_like(f), []
    z = 12 * np.log2(np.maximum(f, 1))
    clipped = np.interp(idx, valid, z[valid])
    z0 = gaussian_filter1d(clipped, 1.55)
    mid = np.median(z0[valid])
    phrase = gaussian_filter1d(clipped, 27)
    gain = np.zeros_like(z)
    alignment = []
    for i, part in enumerate(parts):
        start = edges[i] if i else lo
        end = edges[i + 1] if i < len(parts) - 1 else hi
        ok = np.flatnonzero(good & (idx >= start) & (idx < end))
        if len(ok) < 3:
            alignment.append([])
            continue
        t = np.linspace(0, 1, len(ok))
        kt = tones[arrows.index(part[-1])]
        strength = {"f": 0.91, "v": 0.90}.get(kt, amount)
        span = {"f": 0.73, "v": 0.69}.get(kt, phrase_scale)
        contour = np.interp(t, Q, levels[kt])
        if len(parts) > 1:
            keep = mid + 0.72 * (phrase[ok] - mid)
            target = keep + span * scale * contour
        else:
            target = mid + scale * contour
        gain[ok] = np.clip(strength * (target - z0[ok]), -limit, limit) + shift
        alignment.append([int(ok[0]), int(ok[-1])])
    # Smooth across adjacent voiced portions; no gain applied to silent frames.
    w = gaussian_filter1d(good.astype(float), 1.35)
    g = gaussian_filter1d(gain, 1.35) / np.maximum(w, 0.72)
    g *= np.clip((n + 5) / 5, 0, 1) * np.clip((f - 25) / 26, 0, 1)
    return (2 ** (g / 12)).astype("float32"), alignment

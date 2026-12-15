import hashlib

import numpy as np
import soundfile as sf

from collect import P, load
from kok_lab import control, core

W = P / "wav"


def setup():
    core.P = control.P = P
    core.session.cache_clear()
    core.enc.cache_clear()


def case(tag, text, rate=0.75, profile=None, change=(), volume=()):
    return dict(
        tag=tag,
        text=text,
        rate=rate,
        profile=profile,
        change=list(change),
        volume=list(volume),
    )


def render(job):
    text = job["text"]
    profile = job["profile"]
    tag = job["tag"]
    args = core.feed(text, "zm_yunxi", speed=job["rate"])
    if profile:
        ix = load(P / "profiles.json")[profile]["id"]
        args["input_ids"][args["input_ids"] == core.vocab["ɣ"]] = ix
    delta = np.zeros_like(args["input_ids"], dtype=np.float32)
    for i, k in job["change"]:
        delta[0, i + 1] += k
    args["duration_delta"] = delta
    f, d, n = core.signal(args)
    g, alignment = control.shape(text, f, d, n, amount=0.69, limit=9.0)
    assert len(alignment) == sum(c in control.arrows for c in text)
    x, _, dd, _ = core.render(args, g)
    assert np.array_equal(dd, d)
    edge = np.cumsum(d) * 600
    for i, length, db in job["volume"]:
        l, h = edge[i], edge[i + length]
        ix = np.arange(l, h)
        ramp = np.clip(np.minimum(ix - l, h - ix) / 360, 0, 1)
        x[l:h] *= 10 ** (db * ramp / 20)
    z, offset = core.process(x)
    assert np.isfinite(z).all() and np.max(np.abs(z)) < 1
    f = W / (tag + ".wav")
    sf.write(f, z, 24000, subtype="PCM_16")
    return dict(
        **job,
        ids=args["input_ids"][0].tolist(),
        durations=d.tolist(),
        offset=offset,
        duration=round(len(z) / 24000, 4),
        sha256=hashlib.sha256(f.read_bytes()).hexdigest(),
    )

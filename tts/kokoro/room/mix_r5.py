import hashlib

import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, firwin

from collect import P

W = P / "wav"
# Both passes have the same BERT input, durations, F0 control, speed and voice.
taps = firwin(81, 900, fs=24000)


def run(a, b, w, label, boost=1.0):
    assert a["text"] == b["text"] and a["durations"] == b["durations"]
    marks = [
        sum(a["durations"][: i + 1]) * 600 - a["offset"]
        for i, c in enumerate(a["text"])
        if c == "ɣ"
    ]
    assert marks
    x, s = sf.read(W / (a["tag"] + ".wav"))
    y, _ = sf.read(W / (b["tag"] + ".wav"))
    ix = np.arange(len(x))
    y = np.interp(ix + a["offset"] - b["offset"], np.arange(len(y)), y, left=0, right=0)
    low = lambda z: fftconvolve(z, taps, mode="same")
    mask = np.maximum.reduce(
        [
            np.interp(
                (ix - mark) / 24, [-72, -44, -8, 24], [0, 1, 1, 0], left=0, right=0
            )
            for mark in marks
        ]
    )
    mask = 0.5 - 0.5 * np.cos(np.pi * mask)
    hybrid = boost * (y - low(y)) + w * low(x) + (1 - w) * low(y)
    z = x + (hybrid - x) * mask
    assert abs(z).max() < 1
    file = W / (label + ".wav")
    sf.write(file, z, s)
    return dict(
        a,
        tag=label,
        sha256=hashlib.sha256(file.read_bytes()).hexdigest(),
        alternate_ids=b["ids"],
        blend=dict(sources=[a["tag"], b["tag"]], low_fraction=w, high_gain=boost),
    )

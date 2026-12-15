import functools
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
import parselmouth

ort.disable_telemetry_events()
P = Path("r5")
SR = 24000
V = Path("kok_lab/voices")
voices = [f.stem for f in sorted(V.glob("*.bin"))]


def load(f):
    return json.loads(Path(f).read_text(encoding="utf-8"))


def save(f, x):
    Path(f).write_text(
        json.dumps(x, ensure_ascii=False, indent=1, allow_nan=False), encoding="utf-8"
    )


vocab = load("models/tokenizer.json")["model"]["vocab"]


def create(path):
    opt = ort.SessionOptions()
    opt.log_severity_level = 3
    opt.intra_op_num_threads = 1
    opt.inter_op_num_threads = 1
    return ort.InferenceSession(str(path), opt, providers=["CPUExecutionProvider"])


@functools.lru_cache(1)
def session():
    return create(P / "Kokoro-Fushi.onnx")


@functools.cache
def style(v):
    return np.fromfile(V / (v + ".bin"), "float32").reshape(-1, 256)


def style_at(v, n):
    if isinstance(v, str):
        return style(v)[[min(509, n)]]
    return sum(float(w) * style_at(k, n) for k, w in v.items())


def feed(text, voice="zm_yunxi", prosody=None, speed=1.0, indexshift=0):
    idx = max(0, len(text) + indexshift)
    return dict(
        input_ids=np.array([[0] + [vocab[c] for c in text] + [0]], dtype=np.int64),
        voice=style_at(voice, idx)[:, :128].copy(),
        prosody=style_at(prosody or voice, idx)[:, 128:].copy(),
        speed=np.array([speed], np.float32),
        pitch_gain=np.ones((1, 1), "float32"),
    )


def prep(args):
    run = ort.RunOptions()
    run.only_execute_path_to_fetches = True
    f, d = session().run(["pred_f0", "durations"], args, run)
    assert int(d.sum()) * 2 == f.size
    return f[0], d


@functools.lru_cache(1)
def level_session():
    return create(P / "level.onnx")


def render(args, gain=None):
    if gain is not None:
        args = {**args, "pitch_gain": np.array(gain, np.float32).reshape(1, -1)}
    model = level_session() if "level_delta" in args else session()
    x, f, d, c, _ = model.run(None, args)
    assert abs(x.size - 600 * d.sum()) < 1000 and np.isfinite(x).all()
    return x.flatten(), f.flatten(), d, c.flatten()


def pitch(x):
    p = parselmouth.Sound(np.asarray(x, "float64"), SR).to_pitch(
        time_step=0.005, pitch_floor=65, pitch_ceiling=490
    )
    return p.xs(), p.selected_array["frequency"]


def brief(f):
    a = np.array(f)[np.array(f) > 62]
    return [round(float(np.median(v))) if len(v) else 0 for v in np.array_split(a, 5)]


def process(x):
    a = np.flatnonzero(abs(x) > 0.015 * np.max(abs(x)))
    lo = max(0, int(a[0]) - 1920)
    hi = min(len(x), int(a[-1]) + 2160)
    y = np.copy(x[lo:hi])
    y *= min(0.94 / abs(y).max(), 0.090 / np.sqrt(np.mean(y * y)))
    y[:120] *= np.linspace(0, 1, 120)
    y[-120:] *= np.linspace(1, 0, 120)
    return y, lo


@functools.lru_cache(1)
def enc():
    return create(P / "encoder.onnx")


def signal(args):
    f, d, n = enc().run(None, {u.name: args[u.name] for u in enc().get_inputs()})
    assert f.size == 2 * d.sum() == n.size
    return f[0], d, n[0]

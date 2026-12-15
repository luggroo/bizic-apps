"""Rebuild all three R8.1 graphs locally. Inputs are pinned in prepare.py."""

import json
from hashlib import sha256
from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto as T
from onnx import helper as h
from onnx import numpy_helper as nh
from onnx.external_data_helper import set_external_data

H = h
RAW = Path("models/model_quantized.onnx")

F0 = "/encoder/Reshape_output_0"
DUR = "/encoder/Gather_output_0"


def expose(model):
    assert (
        sha256(RAW.read_bytes()).hexdigest()
        == "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478"
    )
    g = model.graph

    def var(k, dt, shape):
        return h.make_tensor_value_info(k, dt, shape)

    splits = next(n for n in g.node if "style" in n.input)
    assert list(splits.output) == ["/decoder/Slice_output_0", "/encoder/Slice_output_0"]
    g.input.remove(next(v for v in g.input if v.name == "style"))
    g.input.extend(
        [
            var("voice", T.FLOAT, [1, 128]),
            var("prosody", T.FLOAT, [1, 128]),
            var("pitch_gain", T.FLOAT, [1, "frames_or_one"]),
        ]
    )
    g.node.insert(
        0,
        h.make_node(
            "Concat", ["voice", "prosody"], ["style"], axis=1, name="Fushi/Styles"
        ),
    )
    pos = next(i for i, n in enumerate(g.node) if F0 in n.output)
    assert g.node[pos].input[0] == "/encoder/Squeeze_output_0"
    for n in g.node:
        for i, x in enumerate(n.input):
            if x == F0:
                n.input[i] = "controlled_f0"
    g.node.insert(
        pos + 1,
        h.make_node(
            "Mul", [F0, "pitch_gain"], ["controlled_f0"], name="Fushi/PitchControl"
        ),
    )
    g.node.append(h.make_node("Identity", [F0], ["pred_f0"], name="Fushi/F0"))
    g.node.append(h.make_node("Identity", [DUR], ["durations"], name="Fushi/Duration"))
    g.node.append(
        h.make_node(
            "Identity",
            ["/encoder/Reshape_1_output_0"],
            ["pred_level"],
            name="Fushi/Level",
        )
    )
    g.output.extend(
        [
            var("pred_f0", T.FLOAT, [1, "frames"]),
            var("durations", T.INT64, ["sequence_length"]),
            var("controlled_f0", T.FLOAT, [1, "frames"]),
            var("pred_level", T.FLOAT, [1, "frames"]),
        ]
    )
    return model


def guard(model):
    g = model.graph
    div = next(n for n in g.node if "speed" in n.input)
    assert div.op_type == "Div" and div.input[1] == "speed"
    pos = next(
        i
        for i, n in enumerate(g.node)
        if n.op_type == "Round" and n.input[0] == div.output[0]
    )
    name = "Fushi/LeadingBoundary/"

    def init(k, v):
        g.initializer.append(H.make_tensor(name + k, T.INT64, [1], [v]))
        return name + k

    zero, one, last = init("zero", 0), init("one", 1), init("last", 2147483647)
    ops = []

    def op(kind, label, args, **attrs):
        dest = name + label
        ops.append(H.make_node(kind, args, [dest], name=dest, **attrs))
        return dest

    # Duration grid is [1, sequence length]. Preserve the existing computation for
    # every phone, including the final boundary. Only column zero is different.
    raw = op("Slice", "unscaled_start", [div.input[0], zero, one, one])
    slow = op("Slice", "scaled_start", [div.output[0], zero, one, one])
    first = op("Min", "guarded_start", [slow, raw])

    # At very slow speeds a residual pitched onset remained on tʰu-. The
    # predictor sweep below supports an 18-frame bound for aspirated onsets.
    # A valid input always has at least BOS, phone, tone, EOS.
    def fp(k, v):
        g.initializer.append(H.make_tensor(name + k, T.FLOAT, [1], [v]))
        return name + k

    marker = op("Gather", "second_symbol", ["input_ids", init("second", 2)], axis=1)
    aspirated = op("Equal", "is_aspirated", [marker, init("aspiration", 162)])
    slowed = op("Less", "is_slow", ["speed", fp("regular", 1.0)])
    use_limit = op("And", "slow_aspirated", [aspirated, slowed])
    limited = op("Min", "bounded_start", [first, fp("max_start", 18.0)])
    first = op("Where", "safe_start", [use_limit, limited, first])
    tail = op("Slice", "phones_and_end", [div.output[0], one, last, one])
    safe = op("Concat", "duration_grid", [first, tail], axis=1)
    g.node[pos].input[0] = safe
    for k, n in enumerate(ops):
        g.node.insert(pos + k, n)
    model.metadata_props.add(
        key="fushi.onset",
        value="r2. No slow-rate expansion of leading boundary before rounding. Aspirated slow onsets use at most 18 boundary frames. No waveform gate.",
    )


def duration(m):
    g = m.graph
    r = next(n for n in g.node if n.name == "/encoder/Round")
    i = next(
        i
        for i, n in enumerate(g.node)
        if n.name == "/encoder/Clip" and n.input[0] == r.output[0]
    )
    g.input.append(
        h.make_tensor_value_info("duration_delta", T.FLOAT, [1, "sequence_length"])
    )
    g.node[i].input[0] = "duration_adjusted"
    g.node.insert(
        i,
        h.make_node(
            "Add",
            [r.output[0], "duration_delta"],
            ["duration_adjusted"],
            name="Fushi/WordDuration",
        ),
    )


def mix(a, b, w):
    return {a: 1 - w, b: w}


def specs():
    d = {}

    def add(k, b, t=None):
        d[k] = {"id": 178 + len(d), "bert": b, "text": t or b}

    for ch in "xhʁʝɰχɡ":
        add("only" + ch, {ch: 1})
    for ch in "xhʁʝ":
        for w in [0.35, 0.55, 0.75]:
            add(ch + str(round(w * 100)), mix("ɣ", ch, w))
    for ch in "xhʁ":
        add(ch + "bert", {ch: 1}, {"ɣ": 1})
        add(ch + "txt", {"ɣ": 1}, {ch: 1})
        add(ch + "soft", mix("ɣ", ch, 0.8), mix("ɣ", ch, 0.35))
        add(ch + "fr", mix("ɣ", ch, 0.35), mix("ɣ", ch, 0.8))
    for ch in "xh":
        for a, b in [("v", "f"), ("z", "s"), ("ɡ", "k")]:
            for w in [0.35, 0.65]:
                add(ch + a + str(round(w * 100)), {ch: 1, a: w, b: -w})
    for c in "xhʁ":
        for w in [0.43, 0.51, 0.59, 0.67, 0.75]:
            add(c + "t" + str(round(100 * w)), {"ɣ": 1}, mix("ɣ", c, w))
    for c in "xzvʒʁ":
        for w in [0.25, 0.45]:
            aux = {"x": 0.60, "ɣ": 0.40}
            if c == "x":
                aux = {"x": 0.65, "v": w, "f": -w, "ɣ": 0.35}
            else:
                aux = {"x": 0.60, "ɣ": 0.40 - w, c: w}
            add(c + "vce" + str(round(100 * w)), {"ɣ": 1}, aux)
    return d


def expand(graph, spec):
    dic = json.loads(Path("models/tokenizer.json").read_text("utf-8"))["model"]["vocab"]
    found = 0
    for t in graph.graph.initializer:
        if t.name not in (
            "encoder.bert.embeddings.word_embeddings.weight_quantized",
            "encoder.text_encoder.embedding.weight_quantized",
        ):
            continue
        mat = nh.to_array(t).copy()
        assert len(mat) == 178
        part = "bert" if ".bert." in t.name else "text"

        def vector(coeff):
            assert abs(sum(coeff.values()) - 1) < 1e-6
            return sum(mat[dic[a]].astype(np.float64) * w for a, w in coeff.items())

        extra = np.stack([vector(row[part]) for row in spec.values()])
        joined = np.vstack([mat, extra.round().clip(-127, 127).astype(np.int8)])
        t.CopyFrom(nh.from_array(joined, name=t.name))
        found += 1
    assert found == 2


def encoder(model):
    g = model.graph
    keys = {"pred_f0", "durations", "pred_level"}
    keep = set()
    for i in reversed(range(len(g.node))):
        node = g.node[i]
        if keys.intersection(node.output):
            keep.add(i)
            keys.update(node.input)

    def take(seq, valid):
        subset = [q for i, q in enumerate(seq) if valid(i, q)]
        del seq[:]
        seq.extend(subset)

    take(g.node, lambda i, n: i in keep)
    take(g.output, lambda i, n: n.name in ("pred_f0", "durations", "pred_level"))
    for seq in (g.initializer, g.value_info, g.input):
        take(seq, lambda i, n: n.name in keys)


def level(m, raw, b):
    g = m.graph
    j = next(
        i for i, n in enumerate(g.node) if n.name == "/decoder/decoder/Unsqueeze_1"
    )
    t = g.node[j].input[0]
    assert t == "/encoder/Reshape_1_output_0"
    g.input.append(h.make_tensor_value_info("level_delta", T.FLOAT, [1, "frames"]))
    g.node[j].input[0] = "local_level"
    g.node.insert(
        j,
        h.make_node(
            "Add", [t, "level_delta"], ["local_level"], name="Fushi/LocalLevel"
        ),
    )
    offset = 0
    cnt = 0
    for ten in g.initializer:
        if len(ten.raw_data) < 4096:
            continue
        pos = b.find(ten.raw_data, offset)
        if pos < 0:
            pos = b.find(ten.raw_data)
        assert pos >= 0
        offset = pos + len(ten.raw_data)
        set_external_data(ten, location=raw.name, offset=pos, length=len(ten.raw_data))
        ten.ClearField("raw_data")
        cnt += 1


def rebuild():
    if not __debug__:
        raise RuntimeError("Use standard Python to enable integrity checks.")
    model = expose(onnx.load(RAW))
    guard(model)
    duration(model)
    spec = specs()
    expand(model, spec)
    Path("r5/profiles.json").write_text(
        json.dumps(spec, ensure_ascii=False), encoding="utf-8"
    )
    raw = Path("r5/Kokoro-Fushi.onnx")
    onnx.checker.check_model(model)
    b = model.SerializeToString()
    raw.write_bytes(b)
    encoder(model)
    for t in model.graph.initializer:
        if len(t.raw_data) < 4096:
            continue
        off = b.find(t.raw_data)
        if off < 0:
            continue
        set_external_data(t, location=raw.name, offset=off, length=len(t.raw_data))
        t.ClearField("raw_data")
    enc = Path("r5/encoder.onnx")
    enc.write_bytes(model.SerializeToString())
    onnx.checker.check_model(str(enc))
    model = onnx.load_model_from_string(b)
    level(model, raw, b)
    dest = Path("r5/level.onnx")
    dest.write_bytes(model.SerializeToString())
    onnx.checker.check_model(str(dest))

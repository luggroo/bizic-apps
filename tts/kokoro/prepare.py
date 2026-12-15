"""Prepare an offline installation using local assets or explicitly requested downloads."""

import argparse
import hashlib
import json
import os
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

from hashes import EXPECTED

BASE = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/"
SOURCE = {
    "onnx/model_quantized.onnx": "models/model_quantized.onnx",
    "tokenizer.json": "models/tokenizer.json",
    "voices/zm_yunxi.bin": "kok_lab/voices/zm_yunxi.bin",
}
PACK_SHA = "a9f6843e132e75bdc6a3982b999f795712509e3ea565533613af8cf9bded1b70"
PARAMS = ("general/pos.json", "tone6/tones.json", "general/for_new_text.json")


def sha(b):
    return hashlib.sha256(b).hexdigest()


def store(file, data):
    path = Path(file)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def config(file, obj):
    store(file, json.dumps(obj, ensure_ascii=False).encode("utf8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_mutually_exclusive_group(required=True)
    sources.add_argument(
        "--assets", type=Path, help="Directory with the three original upstream files"
    )
    sources.add_argument(
        "--download",
        action="store_true",
        help="Fetch the pinned official ONNX export and style",
    )
    sources.add_argument(
        "--offline-pack", type=Path, help="Existing R8.1 ZIP for authorized local use"
    )
    parser.add_argument(
        "--preset-pack",
        type=Path,
        help="Optionally read only the local research parameters from R8.1",
    )
    args = parser.parse_args()
    if args.preset_pack and args.offline_pack:
        parser.error("Use only one local pack")
    source = args.assets.resolve() if args.assets else None
    pack = args.offline_pack or args.preset_pack
    if pack:
        pack = pack.resolve()
        if sha(pack.read_bytes()) != PACK_SHA:
            parser.error("Wrong R8.1 archive or checksum")
    os.chdir(Path(__file__).resolve().parent)
    if Path("assets.json").exists():
        parser.error(
            "This copy is already prepared. Start in a fresh source directory."
        )
    Path("r5").mkdir(exist_ok=True)
    if args.offline_pack:
        with ZipFile(pack) as archive:
            for name in [*EXPECTED, "r5/profiles.json"]:
                if name != "models/model_quantized.onnx":
                    store(name, archive.read(name))
    else:
        for remote, local in SOURCE.items():
            if source:
                data = (source / remote).read_bytes()
            else:
                print("Fetching", remote, flush=True)
                with urlopen(BASE + remote, timeout=180) as resp:
                    data = resp.read()
            if sha(data) != EXPECTED[local]:
                raise ValueError("Wrong input hash for " + remote)
            store(local, data)
        from graphs import rebuild

        rebuild()
    if pack:
        with ZipFile(pack) as archive:
            for name in PARAMS:
                store(name, archive.read(name))
        preset = "r81-private"
    else:
        # Declared, speaker-independent trial targets in semitones; no fitted coefficients.
        import numpy as np

        anchors = {"x": [3, 3], "r": [-2, -6], "f": [-2, -6, 4], "v": [4, 2]}
        config(
            "tone6/tones.json",
            {
                k: np.interp(
                    np.linspace(0, 1, 13), np.linspace(0, 1, len(v)), v
                ).tolist()
                for k, v in anchors.items()
            },
        )
        config("general/pos.json", {})
        preset = "rules"
    files = [n for n in EXPECTED if n != "models/model_quantized.onnx"]
    files += ["r5/profiles.json", *PARAMS[:2]]
    if pack:
        files.append(PARAMS[-1])
    hashes = {name: sha(Path(name).read_bytes()) for name in files}
    for name, h in hashes.items():
        if name in EXPECTED and EXPECTED[name] != h:
            raise ValueError("Wrong rebuilt hash for " + name + " " + h)
    config("assets.json", dict(preset=preset, sha256=hashes))
    print("Ready:", preset)


if __name__ == "__main__":
    main()

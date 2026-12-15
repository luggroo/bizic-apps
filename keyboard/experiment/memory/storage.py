"""Measure one real correction in a disposable copy of the Rime assets."""
import argparse
import hashlib
import json
import mmap
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from time import perf_counter
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
import content_delta


def zip_data(path, files, revision=None):
    with ZipFile(path, "w", ZIP_DEFLATED, compresslevel=9) as z:
        if revision:
            z.writestr("version", str(revision))
        for name, file in sorted(files.items()):
            z.write(file, name)
    return path.stat().st_size


def check_delta(work, label):
    old = work / f"{label}1.zip"
    new = work / f"{label}2.zip"
    start = perf_counter()
    content_delta.build(old, new)
    build_ms = (perf_counter() - start) * 1000
    source = old.read_bytes()
    delta = new.with_suffix(".delta").read_bytes()
    assert struct.unpack_from(">i", delta)[0] == 1
    pos = 4
    result = bytearray()
    start = perf_counter()
    while pos < len(delta):
        at, size = struct.unpack_from(">ii", delta, pos)
        pos += 8
        if at < 0:
            result += delta[pos:pos+size]
            pos += size
        else:
            result += source[at:at+size]
    replay_ms = (perf_counter() - start) * 1000
    assert result == new.read_bytes()
    return dict(zip=new.stat().st_size, delta=len(delta), build_ms=round(build_ms, 2),
                replay_in_memory_ms=round(replay_ms, 2))


def main(args, work):
    assets = work / "assets"
    shutil.copytree(args.base / "profile/bizic-assets", assets)
    table = assets / "northern-words.tsv"
    current = table.read_bytes()
    before = subprocess.check_output(["git", "show", "0c958e3a809f60ab24a394d26b7af7149a43d4fa:"
                                      "keyboard/shared/bundle/Assets/northern-words.tsv"], cwd=HERE)
    assert sum(x != y for x, y in zip(before.splitlines(), current.splitlines(), strict=True)) == 1
    index = work / "bizic.idx"
    data = {}
    for n, payload in enumerate((before, current), 1):
        table.write_bytes(payload)
        start = perf_counter()
        subprocess.run([args.compiler, assets, index], check=True)
        data[f"compile{n}_s"] = round(perf_counter() - start, 3)
        if n == 1:
            with index.open("rb") as fd:
                old = mmap.mmap(fd.fileno(), 0, access=mmap.ACCESS_READ)
            old_hash = hashlib.sha256(old).digest()
        else:
            assert hashlib.sha256(old).digest() == old_hash != hashlib.sha256(index.read_bytes()).digest()
            old.close()
            assert index.read_bytes() == (args.build / "mapped/user/bizic-assets/bizic.idx").read_bytes()
        zip_data(work / f"tsv{n}.zip", {p.name: p for p in assets.iterdir()}, n)
        zip_data(work / f"mapped{n}.zip", {index.name: index}, n)
    data.update({name: check_delta(work, name) for name in ("tsv", "mapped")})
    data.update(packages(args, work))
    print(json.dumps(data, indent=2))


def packages(args, work):
    data = {}
    for name, folder in [("base", args.base), ("portable", args.build / "portable"),
                         ("mapped", args.build / "mapped")]:
        assets = folder / ("profile" if name == "base" else "user") / "bizic-assets"
        files = {"bizic-assets/" + p.name: p for p in assets.iterdir()}
        lib = folder / "librime-bizic.so"
        bundles = dict(files, **{lib.name: lib})
        # Use the same five standalone schema files even for the mixed baseline.
        for schema in (args.build / "portable/user").glob("*.yaml"):
            if schema.name != "user.yaml":
                bundles[schema.name] = schema
        data[name + "_package"] = dict(assets=sum(f.stat().st_size for f in files.values()),
            so=lib.stat().st_size, total=sum(p.stat().st_size for p in bundles.values()),
            zipped=zip_data(work / f"{name}.zip", bundles))
    return data


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("base", "build", "compiler"):
        cli.add_argument(name, type=Path)
    with tempfile.TemporaryDirectory() as tmp:
        main(cli.parse_args(), Path(tmp))

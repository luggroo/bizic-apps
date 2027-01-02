#!/usr/bin/env python3
"""Verify native library coverage and compare each packaged dictionary asset to source."""
import argparse
import hashlib
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from prepare_learning_assets import BRANDING, PUBLICATION_TEXT, android_ime_index, read_android_snapshot
from prepare_keyboard_assets import asset_files
from content_archive import ARCHIVE, package


NETWORK_PERMISSIONS = {
    "android.permission.INTERNET",
    "android.permission.ACCESS_NETWORK_STATE",
    "android.permission.CHANGE_NETWORK_STATE",
    "android.permission.ACCESS_WIFI_STATE",
    "android.permission.CHANGE_WIFI_STATE",
    "android.permission.CHANGE_WIFI_MULTICAST_STATE",
}


def verify_channel_manifest(apk, aapt, online, keyboard_only, typing_only):
    manifest = subprocess.run([str(aapt), "dump", "permissions", str(apk)],
                              check=True, capture_output=True, text=True).stdout
    if not manifest.startswith("package: "):
        raise ValueError("Unable to read the packaged Android permissions")
    expected_id = "biz.tujia.ime"
    if online:
        product = "keyboard" if keyboard_only else "academy"
        input_type = "typing" if typing_only else "handwriting"
        expected_id += f".online.{product}.{input_type}"
    if manifest.splitlines()[0] != "package: " + expected_id:
        raise ValueError(f"Unexpected edition package: {manifest.splitlines()[0]}")
    requested = set(re.findall(r"^uses-permission[^\n]*?name='([^']+)'", manifest, re.M))
    expected = {"android.permission.INTERNET", "android.permission.ACCESS_NETWORK_STATE"} if online else set()
    if requested & NETWORK_PERMISSIONS != expected:
        raise ValueError(f"Incorrect network permissions in {apk.name}: {requested}")
    with ZipFile(apk) as archive:
        dex = [archive.read(name) for name in archive.namelist() if re.fullmatch(r"classes[0-9]*\.dex", name)]
        for marker in (b"Lbiz/tujia/ime/ContentUpdateJob;", b"https://gitee.com/luggroo/bizic-dictionary/releases/download/language-data-v1/",
                       b"https://github.com/luggroo/bizic-dictionary/releases/download/language-data-v1/"):
            if any(marker in bytecode for bytecode in dex) != online:
                raise ValueError(f"Update code or endpoint in wrong channel: {apk.name}")
    tree = subprocess.run([str(aapt), "dump", "xmltree", str(apk), "AndroidManifest.xml"],
                          check=True, capture_output=True, text=True).stdout
    if ".LearningResourceProvider" in tree or "biz.tujia.ime.learning.resources" in tree:
        raise ValueError(f"{apk.name} still registers the removed publication provider")
    if ("biz.tujia.ime.ContentUpdateJob" in tree) != online:
        raise ValueError("Update service is in the wrong channel")
    if keyboard_only:
        badging = subprocess.run([str(aapt), "dump", "badging", str(apk)],
                                 check=True, capture_output=True, text=True).stdout
        if ("application-label:'土家语输入法'" not in badging or
                not re.search(r"^launchable-activity: name='biz\.tujia\.ime\.SetupActivity'\s+label='土家语输入法'", badging, re.M)):
            raise ValueError("Standalone keyboard is missing its own app or launcher label")
    return tree


def verify_component_icons(apk, aapt, manifest, keyboard_only=False):
    resources = subprocess.run([str(aapt), "dump", "resources", str(apk)],
                               check=True, capture_output=True, text=True).stdout
    resource_names = dict(re.findall(r"spec resource (0x[0-9a-f]+) biz\.tujia\.ime(?:\.[a-z]+)*:([^:]+):", resources))
    expected = {"application": "drawable/ic_tujia" if keyboard_only else "mipmap/ic_tujia_launcher", "service": "drawable/ic_tujia"}
    seen = set()
    blocks = re.finditer(r"(?m)^\s*E: (application|service) [^\n]*\n((?:[ \t]+A: [^\n]*\n)+)", manifest)
    for match in blocks:
        kind, attributes = match.groups()
        if kind == "service" and '"biz.tujia.ime.TujiaIme"' not in attributes:
            continue
        icon = re.search(r"android:icon\(0x[0-9a-f]+\)=@(0x[0-9a-f]+)", attributes)
        if not icon or resource_names.get(icon[1]) != expected[kind]:
            raise ValueError(f"{apk.name}: {kind} should use @{expected[kind]}")
        seen.add(kind)
    if seen != expected.keys():
        raise ValueError(f"{apk.name}: could not locate the packaged app and IME service")
    print(f"{apk.name}: launcher and IME use their individual artwork")


def verify(apk, typing_only, keyboard_only=False, reader=None, online=False, experimental=False):
    expected, _ = asset_files(typing_only, experimental=experimental)
    learning = {}
    if online:
        lock = json.loads((ROOT.parent / 'dictionary.lock.json').read_text(encoding='utf8'))
    if not keyboard_only:
        folder = reader or ROOT / 'build/platform-reader'
        # Match Gradle's upstream snapshot selection even on an application PR merge.
        if online and lock['refreshed'] and reader is None:
            folder = ROOT / 'learning-content'
        snapshot = read_android_snapshot(folder / 'learning.zip', folder / 'learning.sha256', BRANDING)
        learning = {"learning/" + name: data for name, data in snapshot.items()}
        learning.update(android_ime_index(snapshot, expected))
    libraries = ["libtujia_core.so"]
    if online:
        libraries.append("libbizic_builder.so")
    if not typing_only:
        libraries.extend(["libonnxruntime.so", "libonnxruntime4j_jni.so"])
    packages = {"arm64-v8a", "armeabi-v7a", "x86_64"}
    with ZipFile(apk) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)):
            raise ValueError("Duplicate archive member")
        found = {name.removeprefix("assets/") for name in names if name.startswith("assets/") and not name.endswith("/")}
        if any(PUBLICATION_TEXT.fullmatch(name.removeprefix("learning/")) for name in found):
            raise ValueError("Document full-text shards must not ship in Android APKs")
        expected.update(learning)
        if archive.getinfo("assets/lexicon.bzi").compress_type != ZIP_DEFLATED:
            raise ValueError("The bundled lexicon must be DEFLATE-compressed in the APK")
        # Independently select the exact inputs consumed by the on-device loader.
        # No candidate table may be duplicated, either loose or inside the data ZIP.
        tables = ["words", "northern-words", "ngrams", "syllable_bigrams",
                  "syllable_senses", "gloss-pinyin"]
        if not typing_only:
            tables.append("handwriting-readings")
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for table in tables:
                name = table + ".tsv"
                (folder / name).write_bytes(expected.pop(name))
            # Reconstruct the bundled-only preview encoding from the original
            # source records and exact native image. Signed update ZIPs continue
            # to use their original preview format.
            preview_names = [name for name in expected if name.startswith("candidate-previews/")]
            for name in preview_names:
                target = folder / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(expected[name])
            subprocess.run([sys.executable, ROOT / "tools/package-lexicon.py", folder], check=True)
            image = (folder / "lexicon.bzi").read_bytes()
            for name in preview_names:
                expected[name] = (folder / name).read_bytes()
        if not image:
            raise ValueError("Empty mapped dictionary")
        if online:
            if archive.getinfo('assets/' + ARCHIVE).compress_type != ZIP_STORED:
                raise ValueError('Bundled ZIP must be seekable in the APK')
            with ZipFile(io.BytesIO(archive.read('assets/' + ARCHIVE))) as data:
                revision = int(data.read('version'))
                if revision != lock['contentRevision']:
                    raise ValueError(f'Bundled revision {revision} differs from dictionary.lock.json')
                if revision <= 0 or any(PUBLICATION_TEXT.fullmatch(name.removeprefix('learning/')) for name in data.namelist()):
                    raise ValueError('Invalid bundled language archive')
                if set(data.namelist()) & found:
                    raise ValueError('Loose duplicate of a bundled language file')
            expected = package(expected, revision)
        expected["lexicon.bzi"] = image
        expected["lexicon.bzi.sha256"] = f"{len(image)}\t{hashlib.sha256(image).hexdigest()}\n".encode("ascii")
        required = set(expected)
        if found != required:
            raise ValueError(f"Unexpected asset inventory: {sorted(found ^ required)}")
        for name, data in expected.items():
            if archive.read("assets/" + name) != data:
                raise ValueError(f"Packaged asset differs from source: {name}")
        native = {name for name in names if name.startswith("lib/") and name.endswith(".so")}
        if native != {f"lib/{abi}/{name}" for abi in packages for name in libraries}:
            raise ValueError(f"Unexpected set of native libraries: {sorted(native)}")
        for lib in native:
            if archive.read(lib)[:4] != b"\x7fELF":
                raise ValueError(f"Invalid native library: {lib}")
    print(f"{apk.name}: {len(required)} matching assets, {len(native)} native libraries across {len(packages)} ABIs")
    print("SHA-256", hashlib.sha256(apk.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--online", action="store_true")
    parser.add_argument("--typing-only", action="store_true")
    parser.add_argument("--keyboard-only", action="store_true")
    parser.add_argument("--aapt", type=Path, help="Verify the offline manifest with Android Build Tools aapt")
    parser.add_argument("--reader", type=Path, help="Directory containing the exact learning.zip and pin used to build the APK")
    parser.add_argument("--bizic-experiment", action="store_true", help="Check offline debug POS annotations")
    args = parser.parse_args()
    if args.aapt:
        manifest = verify_channel_manifest(args.apk, args.aapt, args.online, args.keyboard_only, args.typing_only)
        verify_component_icons(args.apk, args.aapt, manifest, args.keyboard_only)
        if args.keyboard_only and 'biz.tujia.ime.LearningActivity' in manifest:
            raise ValueError("Standalone keyboard unexpectedly registers the learning activity")
    verify(args.apk, args.typing_only, args.keyboard_only, args.reader, args.online, args.bizic_experiment)

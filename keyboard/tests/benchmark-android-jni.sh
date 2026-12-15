#!/usr/bin/env bash
# Linux host benchmark. Read the Android release-shaped data from two offline
# debug APKs, using the same Java driver and independent host JVMs per sample.
set -euo pipefail
if [[ $# != 2 || "$(uname)" != Linux ]]; then
    echo "Usage on Linux: bash tests/benchmark-android-jni.sh legacy-handwriting.apk experiment-handwriting.apk" >&2
    exit 2
fi
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
python3 - "$work" "$1" "$2" <<'PY'
from pathlib import Path
import sys
from zipfile import ZipFile

previous = {}
for mode, path in enumerate(sys.argv[2:]):
    folder = Path(sys.argv[1]) / str(mode)
    folder.mkdir()
    with ZipFile(path) as package:
        for name in ("words.tsv", "northern-words.tsv", "ngrams.tsv", "handwriting-readings.tsv", "gloss-pinyin.tsv"):
            key = "assets/" + name
            if package.namelist().count(key) != 1:
                raise ValueError(f"{path} must contain exactly one {key}")
            data = package.read(key)
            if mode and name != "gloss-pinyin.tsv" and data != previous[name]:
                raise ValueError(f"Mismatched {key} in the two APKs")
            if name == "gloss-pinyin.tsv":
                if bool(mode) != (b"@pos/" in data) or mode and not data.startswith(previous[name]):
                    raise ValueError("Expected a legacy APK followed by the same data with POS annotations")
            (folder / name).write_bytes(data)
            previous[name] = data
PY
cd "$(dirname "$0")/.."
: "${JAVA_HOME:=$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")}"
cxx="${CXX:-c++}"
timer=$(type -P time) # GNU time, not Bash's built-in
"$JAVA_HOME/bin/javac" -encoding UTF-8 -d "$work" -sourcepath app/src/main/java tests/SessionBridgeTest.java
for mode in 0 1; do
    core=(shared/src/lexicon.cpp shared/src/strokes.cpp shared/src/edit.cpp)
    if [[ $mode == 1 ]]; then core+=(-DBIZIC_EXPERIMENT=1 shared/src/session.cpp); fi
    "$cxx" -std=c++17 -O2 -fPIC -shared -Ishared/src \
        -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" \
        app/src/main/cpp/jni.cpp "${core[@]}" -o "$work/$mode/libtujia_core.so"
done
for mode in 0 1 1 0 0 1; do
    "$timer" -f 'host peak KiB %M' "$JAVA_HOME/bin/java" "-Djava.library.path=$work/$mode" \
        -Dbizic.benchmark=true -cp "$work" biz.tujia.ime.SessionBridgeTest "$work/$mode" "$mode"
done

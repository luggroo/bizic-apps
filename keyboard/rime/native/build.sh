#!/usr/bin/env bash
# Linux/librime 1.13.1. Always stage in an isolated directory.
set -euo pipefail
out=$(realpath -m "${1:?supply a temporary build directory}")
mkdir -p "$out"
user="$out/user"
mixed=()
if [[ $# -eq 2 ]]; then
    # Differential tests can place both versions in a fresh Desktop profile.
    user=$(realpath "$2")
    mixed=(--mixed)
fi
cd "$(dirname "$0")/../.."
export PYTHONDONTWRITEBYTECODE=1
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
flags=(-std=c++17 -DBIZIC_EXPERIMENT=1 -O2 -fPIC -Ishared/src)
if [[ ${BIZIC_PACKED:-0} == 1 ]]; then flags+=(-DBIZIC_PACKED=1); fi
compiler="${CXX:-c++}"
"$compiler" "${flags[@]}" -c shared/src/lexicon.cpp -o "$tmp/lexicon.o"
python3 -X utf8 rime/native/stage.py "$user" "${mixed[@]}"
assets="$user/bizic-assets"
python3 -X utf8 tools/session_glosses.py "$assets/gloss-pinyin.tsv"
if [[ ${BIZIC_PACKED:-0} == 1 ]]; then
    # stage.py exclusively creates bizic-assets in a fresh profile.
    # Install only the compiled file. The TSV inputs stay in the build dir.
    "$compiler" "${flags[@]}" experiment/memory/compile.cpp "$tmp/lexicon.o" -o "$tmp/compiler"
    mv "$assets" "$tmp/source"
    mkdir "$assets"
    "$tmp/compiler" "$tmp/source" "$assets/bizic.idx"
fi
"$compiler" "${flags[@]}" -shared -Wl,-z,defs rime/native/adapter.cc "$tmp/lexicon.o" \
    shared/src/session.cpp -lrime -o "$out/librime-bizic.so"

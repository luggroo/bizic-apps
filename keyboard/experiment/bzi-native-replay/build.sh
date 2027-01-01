#!/usr/bin/env bash
set -euo pipefail
root="${BIZIC_EXP_ROOT:-$(cd "$(dirname "$(realpath "$0")")/.." && pwd)}"
here="$(dirname "$(realpath "$0")")"
src="$1"
out="$2"
CXX="${CXX:-g++}"
"$CXX" -O2 -DNDEBUG -std=c++17 -DBIZIC_PACKED=1 -DBIZIC_ANDROID_COMPACT_PREFIXES=1 -DBIZIC_EXPERIMENT=1 -DBIZIC_SESSION_BRIDGE=1 \
  -I "$src" -I "$root/base/keyboard/shared/include" -I "$root/pinned/keyboard/shared/src" \
  "$here/probe.cpp" "$src/lexicon.cpp" "$src/session.cpp" "$src/edit.cpp" "$src/strokes.cpp" -lcrypto -o "$out"

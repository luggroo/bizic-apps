#!/usr/bin/env bash
# Run the same C++ assertions with every fixture serialized and reloaded.
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export PYTHONDONTWRITEBYTECODE=1
cc=("${CXX:-g++}" -std=c++17 -O2 -I"$PWD/shared/src" -DBIZIC_EXPERIMENT=1 -DBIZIC_PACKED=1)
"${cc[@]}" -c shared/src/lexicon.cpp -o "$tmp/lex.o"
"${cc[@]}" shared/tests/lexicon_test.cpp "$tmp/lex.o" -o "$tmp/words"
"$tmp/words" shared/bundle/Assets/words.tsv
python3 rime/native/stage.py "$tmp/profile"
assets="$tmp/profile/bizic-assets"
python3 tools/session_glosses.py "$assets/gloss-pinyin.tsv"
"${cc[@]}" shared/tests/session_test.cpp "$tmp/lex.o" shared/src/session.cpp -o "$tmp/session"
"$tmp/session" "$assets/gloss-pinyin.tsv"
cd experiment/memory
cc+=("$tmp/lex.o")
"${cc[@]}" compile.cpp -o "$tmp/compiler"
"$tmp/compiler" "$assets" "$tmp/bizic.idx"
"${cc[@]}" -pthread index_test.cpp -o "$tmp/test"
python3 -c 'from portable.check import prefixes, Path; import sys; sys.stdout.buffer.write(prefixes(Path(sys.argv[1])))' "$assets" | "$tmp/test" "$tmp" > "$tmp/menus"
python3 - "$tmp/menus" <<'PY'
import json, hashlib, sys, pathlib
expected = json.loads(pathlib.Path("portable/summary.json").read_text())
data = pathlib.Path(sys.argv[1]).read_bytes()
assert len(data.splitlines()) == expected["menus"]
assert hashlib.sha256(data).hexdigest() == expected["original"]["menu_sha256"]
print("Image validation, concurrency and", expected["menus"], "completion menus passed")
PY

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
temp=$(mktemp -d build/wasm.XXXXXXXX)
trap 'rm -rf "$temp"' EXIT
keyboard/tools/web-demo/build-core.sh "$temp/core.wasm"
# Web engine code belongs to Apps; the pinned Dictionary bundle supplies the data.
mkdir -p web-engine
cp "$temp/core.wasm" web-engine/core.wasm
python3 keyboard/tools/web-demo/embed-core.py "$temp/core.wasm" "$temp/engine-data.js"
gzip -9nc "$temp/engine-data.js" > "$temp/engine-data.js.gz"
mv "$temp/engine-data.js.gz" site/keyboard/
cp keyboard/tools/web-demo/ui/core-runtime.js site/keyboard/
cp keyboard/app/src/main/assets/ipa-completions.tsv site/keyboard/

#!/usr/bin/env bash
# Isolated copy only. Never replace the site or package a second dictionary.
set -euo pipefail
cd "$(dirname "$0")/../../.."
tools=keyboard/tools/web-demo
work=build/bizic-session
web="$work/keyboard"
mkdir -p "$web"
bash "$tools/build-core.sh" "$work/session.wasm" --session
cp site/keyboard/*.{js,css,html,tsv} "$web/"
python3 "$tools/embed-core.py" --session "$work/session.wasm" "$web/engine-data.js"
{
  echo 'const openTujiaCore=(()=>{'
  cat "$tools/ui/core-runtime.js" "$tools/session.js"
  echo 'return openSessionKeyboard;})();'
} > "$web/core-runtime.js"
node "$tools/test-session.cjs" "$web/engine-data.js"

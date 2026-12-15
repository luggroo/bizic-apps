#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null && node -e 'process.exit(+process.versions.node.split(".")[0]<18?1:0)' || { echo "请安装 Node.js 18 或更新版本"; exit 1; }
if [[ ! -x .venv/bin/python ]]; then
 "${PYTHON:-python3}" -m venv .venv
fi
if ! .venv/bin/python -c "import numpy, scipy, onnxruntime, parselmouth, soundfile" 2>/dev/null; then
 .venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
fi
exec .venv/bin/python say.py "$@"

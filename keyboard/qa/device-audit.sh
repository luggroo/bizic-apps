#!/bin/bash
set -euo pipefail
cd keyboard
mkdir -p build/results
export HEAP_MS=420000
python3 qa/run.py --control build/audit/app.apk --candidate build/audit/app.apk --fixture build/audit/fixture.apk --out build/results

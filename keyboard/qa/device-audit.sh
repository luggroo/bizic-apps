#!/bin/bash
set -euo pipefail
cd keyboard
for _ in {1..40}; do
  ime=$(adb shell settings get secure default_input_method || true)
  if [[ "$ime" == */* ]]; then break; fi
  sleep 1
done
sleep 3
mkdir -p build/results
export HEAP_MS=420000
python3 qa/run.py --control build/audit/app.apk --candidate build/audit/app.apk --fixture build/audit/fixture.apk --out build/results

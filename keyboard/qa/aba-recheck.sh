#!/bin/bash
set -euo pipefail
cd keyboard
for _ in {1..40}; do
  ime=$(adb shell settings get secure default_input_method || true)
  if [[ "$ime" == */* ]]; then break; fi
  sleep 1
done
sleep 12
mkdir -p build/results
python3 qa/aba-recheck.py --control build/alt/control.apk --candidate build/alt/candidate.apk --fixture build/alt/fixture.apk --out build/results

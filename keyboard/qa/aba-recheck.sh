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
echo '0e0c4122b38e3b26718294ab96974032764d619b46bd565afa61ee1570beefdb  build/oldA/app.apk
718282c3486f175e4669edaefa5568d326176bf222dbd33bb65c9e2ce2665433  build/oldE/app.apk
9eb8c9993fa183b32a9029e82d26b38bf9b7249753f80970d6b78c56cd086a6b  build/oldE/fixture.apk' | sha256sum -c -
cmp build/oldA/index.sha256 build/oldE/index.sha256
python3 qa/aba-recheck.py --control build/oldA/app.apk --candidate build/oldE/app.apk --fixture build/oldE/fixture.apk --out build/results

#!/bin/bash
set -euo pipefail
mkdir -p build/audit
python3 qa/prepare_ui.py
./tools/build-apk.sh --device-test build/audit/fixture.apk
python3 qa/stages.py
python3 qa/font_probe.py
patch -p2 < qa/both.patch
python3 qa/native_steps.py
./gradlew --no-daemon :app:assembleHandwritingDebug
cp app/build/outputs/apk/handwriting/debug/app-handwriting-debug.apk build/audit/app.apk
unzip -p build/audit/app.apk assets/lexicon.bzi | sha256sum | tee build/audit/index.sha256
sha256sum build/audit/*.apk
find app/build/ -path '*/obj/x86_64/libtujia_core.so' -exec cp '{}' build/audit/libtujia_core.so \; -quit

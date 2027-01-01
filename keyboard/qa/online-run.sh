#!/usr/bin/env bash
set -euo pipefail
cd keyboard
pkg=biz.tujia.ime.online.keyboard.handwriting
adb install build/test.apk
adb shell run-as "$pkg" mkdir -p files
for f in build/fixtures/*; do
  adb shell -T "run-as $pkg sh -c 'cat > files/$(basename "$f")'" < "$f"
done
for stage in full delta commit; do
  adb shell am force-stop "$pkg"
  adb shell am instrument -w -r -e stage "$stage" "$pkg/biz.tujia.ime.HybridProbe" | tee "build/updates/$stage.log"
  adb logcat -d -t 300 >"build/updates/$stage.logcat"
  grep -q 'result=PASS' "build/updates/$stage.log"
done
adb exec-out run-as "$pkg" cat files/content-v1.zip | sha256sum | tee build/updates/actual
test "$(cut -d' ' -f1 build/updates/actual)" = "$(cat build/updates/expected)"

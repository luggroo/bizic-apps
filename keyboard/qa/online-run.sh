#!/usr/bin/env bash
set -euo pipefail
cd keyboard
pkg=biz.tujia.ime.online.keyboard.handwriting
adb shell cmd connectivity airplane-mode enable
adb shell cmd wifi set-wifi-enabled disabled
trap 'adb shell cmd connectivity airplane-mode disable' EXIT
test "$(adb shell settings get global airplane_mode_on | tr -d '\r')" = 1
adb install build/test.apk
adb shell run-as "$pkg" mkdir -p files
for f in build/fixtures/*; do
  adb shell -T "run-as $pkg sh -c 'cat > files/$(basename "$f")'" < "$f"
done
for stage in full delta commit migrate reopen; do
  adb shell am force-stop "$pkg"
  if [[ "$stage" = migrate ]]; then
    image=$(adb shell run-as "$pkg" ls files | tr -d '\r' | grep -E '^lexicon-v1-[0-9]+[.]bzi$')
    [[ "$image" =~ ^lexicon-v1-[0-9]+[.]bzi$ ]]
    adb shell run-as "$pkg" rm "files/$image"
  fi
  adb shell am instrument -w -r -e stage "$stage" "$pkg/biz.tujia.ime.HybridProbe" | tee "build/updates/$stage.log"
  adb logcat -d -t 300 >"build/updates/$stage.logcat"
  grep -q 'result=PASS' "build/updates/$stage.log"
done
adb exec-out run-as "$pkg" cat files/content-v1.zip | sha256sum | tee build/updates/actual
test "$(cut -d' ' -f1 build/updates/actual)" = "$(cat build/updates/expected)"

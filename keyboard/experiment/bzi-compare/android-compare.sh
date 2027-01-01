set -euo pipefail
channel=${1:?}
pkg=biz.tujia.ime
if [[ "$channel" == online ]]; then pkg=biz.tujia.ime.online.academy.typing; fi
component="$pkg/biz.tujia.ime.TujiaIme"
fixture=biz.tujia.ime.perf/.PerformanceTest
out=build/bzi-device
mkdir -p "$out"
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 1
base=$(adb shell settings get secure default_input_method | tr -d '\r')
if [[ "$base" == null || "$base" == "$pkg/"* ]]; then
  echo "Need a system IME as baseline, got $base" >&2
  exit 1
fi
adb shell svc wifi disable || true
adb shell svc data disable || true
adb install -r build/perf.apk
adb shell getprop > "$out/device.txt"
adb shell wm size >> "$out/device.txt"
adb shell wm density >> "$out/device.txt"
adb shell settings get system font_scale >> "$out/device.txt"
failed=0
# All variants per channel run on a single emulator, with a clean installation.
for mode in baseline compact extract; do
  d="build/experiments/bzi-$channel-$mode"
  log="$out/$mode"
  mkdir -p "$log"
  cp "$d/signed.json" "$log/apk.json"
  adb shell ime set "$base" >/dev/null
  adb uninstall "$pkg" >/dev/null 2>&1 || true
  adb install "$d/signed.apk" | tee "$log/install.txt"
  adb shell ime enable "$component"
  adb logcat -c
  # Round zero necessarily exercises a fresh install with no pre-existing index;
  # following process cold/warm rounds exercise the persisted index.
  set +e
  adb shell am instrument -w -r -e baseline "$base" -e cold 5 -e warm 8 \
    -e keys 32 -e profile full "$fixture" | tee "$log/guest.log"
  code=${PIPESTATUS[0]}
  set -e
  python3 qa/summarize-performance.py "$log/guest.log" > "$log/summary.txt"
  adb logcat -d -v threadtime -s BizicLexiconBench:I TujiaIME:E > "$log/lexicon.log" || true
  adb shell dumpsys meminfo "$pkg" > "$log/meminfo.txt" || true
  adb logcat -d -b crash > "$log/crash.log" || true
  cat "$log/summary.txt" "$log/lexicon.log"
  if [[ "$code" != 0 ]] || ! grep -q 'INSTRUMENTATION_RESULT: outcome=PASS' "$log/guest.log"; then
    failed=1
  fi
  adb shell ime set "$base" >/dev/null
  adb uninstall "$pkg" >/dev/null
done
# Check that decompressing the APK never alters its index. For the comparable
# pinned input, offline and online are evaluated independently by the two jobs.
python3 - "$out" <<'PY'
import json,pathlib,sys
root=pathlib.Path(sys.argv[1])
a,b,c=(json.loads((root/m/'apk.json').read_text()) for m in ('baseline','compact','extract'))
assert a['bzi_sha256']==c['bzi_sha256'],(a,c)
assert b['bzi_bytes'] < a['bzi_bytes'],(a,b)
print(json.dumps([a,b,c],indent=2))
PY
exit "$failed"

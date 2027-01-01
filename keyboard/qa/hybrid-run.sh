#!/usr/bin/env bash
set -euo pipefail
cd keyboard
out=build/device-qa
dir=/data/local/tmp/bizic-hybrid
adb shell mkdir -p "$dir"
adb push build/bin/. "$dir/"
adb push build/tsv "$dir/"
adb push "$out/requests.tsv" "$dir/"
adb shell "cd $dir && chmod 755 mapped control updated original"
adb shell "cd $dir && cat >meter" <<'RUN'
#!/system/bin/sh
set -eu
name=$1
shift
start=$(cat /proc/uptime)
"$@" &
pid=$!
peak=0
while [ -r /proc/$pid/status ]; do
    rss=$(awk '/VmHWM:/{print $2}' /proc/$pid/status 2>/dev/null || :)
    if [ -n "$rss" ] && [ "$rss" -gt "$peak" ]; then peak=$rss; fi
    sleep .03
done
wait "$pid"
echo "$name peak_kib=$peak before=$start after=$(cat /proc/uptime)"
RUN
native() {
  adb shell "cd $dir && sh meter old ./original tsv old.idx tsv/handwriting-readings.tsv && sh meter new ./updated tsv new.idx tsv/handwriting-readings.tsv && sha256sum *.idx" | tee "$out/convert.txt"
  adb shell "cd $dir && cmp old.idx new.idx"
  for lane in control first new; do
    cmd="./mapped $lane.idx"
    if [[ "$lane" = control ]]; then cmd="./control tsv"; fi
    adb shell "cd $dir && $cmd requests.tsv $lane.trace $lane.metrics && sha256sum $lane.trace" | tee -a "$out/replay.txt"
    adb pull "$dir/$lane.metrics" "$out/"
    adb pull "$dir/$lane.trace" "$out/"
  done
  cmp "$out/control.trace" "$out/first.trace"
  cmp "$out/control.trace" "$out/new.trace"
  rm "$out/first.trace" "$out/new.trace"
  python3 - <<'PY'
from pathlib import Path
import json,runpy
qa=runpy.run_path('qa/compact-prefix-native.py')
out=Path('build/device-qa')
result={p.stem:qa['parse_metrics'](p) for p in out.glob('*.metrics')}
print(json.dumps(result))
(out/'native.json').write_text(json.dumps(result,indent=2))
PY
}
set +e
(set -e; native)
native_status=$?
python3 qa/compact-prefix-ui.py --control build/control.apk --candidate build/candidate.apk --fixture build/fixture.apk --out "$out/ui"
ui_status=$?
echo "native=$native_status ui=$ui_status" | tee "$out/status.txt"
exit $((native_status || ui_status))

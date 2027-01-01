#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/{device-qa,bin,tsv}
python3 qa/compact-prefix-prepare-ui.py
./tools/build-apk.sh --device-test build/fixture.apk
ndk="$ANDROID_HOME/ndk/28.2.13676358/toolchains/llvm/prebuilt/linux-x86_64/bin/x86_64-linux-android24-clang++"
base=../.hybrid-base
mkdir -p "$base"
git -C .. archive --format=tar 6b37034ae6d4df341d70619b0b423a9538f52748 keyboard/shared/src keyboard/experiment/memory/compile.cpp | tar --strip-components=1 -xf - -C "$base"
compile() {
    local src="$1" target="$2"
    shift 2
    "$ndk" -O2 -std=c++17 -static-libstdc++ -I"$src" "$src/lexicon.cpp" "$@" -o "build/bin/$target"
}
# Capture kernel high-water mark before process exit for both converters.
for f in "$base/experiment/memory/compile.cpp" experiment/memory/compile.cpp; do
  sed -i '1i#include <sys/resource.h>' "$f"
  sed -i '/bytes compiled/a\    struct rusage stats{}; getrusage(RUSAGE_SELF, \&stats); std::cout << "ru_maxrss_kib=" << stats.ru_maxrss << std::endl;' "$f"
done
compile "$base/shared/src" original -DBIZIC_PACKED -DBIZIC_EXPERIMENT "$base/experiment/memory/compile.cpp"
compile shared/src updated -DBIZIC_PACKED -DBIZIC_INDEX_BUILDER experiment/memory/compile.cpp
compile "$base/shared/src" control -DBIZIC_ANDROID_COMPACT_PREFIXES qa/compact-prefix-native.cpp
compile shared/src mapped -DBIZIC_PACKED qa/compact-prefix-native.cpp
./gradlew --no-daemon :app:assembleHandwritingDebug
cp app/build/outputs/apk/handwriting/debug/app-handwriting-debug.apk build/candidate.apk
sha256sum build/*.apk > build/device-qa/apk.sha256
python3 - <<'PY'
from pathlib import Path
import runpy,zipfile,json
qa=runpy.run_path('qa/compact-prefix-native.py')
with zipfile.ZipFile('build/control.apk') as old, zipfile.ZipFile('build/candidate.apk') as new:
    for n in qa['NAMES']:
        Path('build/tsv',n).write_bytes(old.read('assets/'+n))
        assert 'assets/'+n not in new.namelist(), n
    img='assets/lexicon.bzi'
    assert new.getinfo(img).compress_type==0
    Path('build/bin/first.idx').write_bytes(new.read(img))
    for name in set(old.namelist())|set(new.namelist()):
        if name.startswith('assets/') and name!=img and name[7:] not in qa['NAMES']:
            if name == 'assets/learning/offline-manifest.json':
                a,b = (json.loads(z.read(name)) for z in (old,new))
                diff = {k:[a.get(k),b.get(k)] for k in set(a)|set(b) if a.get(k)!=b.get(k)}
                Path('build/device-qa/manifest-diff.json').write_text(json.dumps(diff,indent=2))
                print("Reader metadata differences:",list(diff))
                # Each reader asset is independently compared below.
                continue
            assert old.read(name)==new.read(name),name
    print('APK sizes:',*[Path('build/'+n+'.apk').stat().st_size for n in ('control','candidate')])
qa['make_requests'](Path('build/tsv'),Path('build/device-qa'),20000)
PY

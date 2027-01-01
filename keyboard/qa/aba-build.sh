#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/alt
case "$VARIANT" in
 control) git restore --source=924b76dc53a6b6b39dc4a8d5b0ff19714be75819 -- shared/src app/src/main/java/biz/tujia/ime/TujiaIme.java ;;
 index) git restore --source=b0f215f5ac6ec2f5b9ac6ce6df8c082c7b0c1e26 -- app/src/main/java/biz/tujia/ime/TujiaIme.java ;;
 candidate) ;;
 *) exit 1 ;;
esac
git hash-object app/src/main/java/biz/tujia/ime/TujiaIme.java shared/src/lexicon.cpp
python3 qa/aba-instrument.py
if [[ "$VARIANT" == control ]]; then
 python3 qa/compact-prefix-prepare-ui.py
 python3 qa/aba-driver.py
 ./tools/build-apk.sh --device-test build/alt/fixture.apk
fi
./gradlew --no-daemon :app:assembleHandwritingDebug
cp app/build/outputs/apk/handwriting/debug/app-handwriting-debug.apk "build/alt/$VARIANT.apk"
unzip -p "build/alt/$VARIANT.apk" assets/lexicon.bzi | sha256sum | tee "build/alt/$VARIANT.sha256"
sha256sum build/alt/*.apk

#!/usr/bin/env bash
# Run only on an isolated Android emulator: this removes the test package.
set -euo pipefail
: "${VERSION_CODE:?Set VERSION_CODE from the candidate APK manifest}"
pkg=biz.tujia.ime
ime="$pkg/.TujiaIme"
if [[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" != 1 &&
      "$(adb shell getprop ro.boot.qemu | tr -d '\r')" != 1 ]]; then
  echo 'Run the package replacement checks on a disposable Android emulator.' >&2
  exit 1
fi
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard

seed_upgrade_preferences() {
    # The old APK is freshly installed and its IME has not been selected yet.
    # Give the synthetic files the same owner and SELinux label as its data directory.
    local command
    # Send the script as an argument so legacy adbd does not need to forward stdin.
    command=$(cat <<'ANDROID_SHELL'
set -eu
data="/data/user/0/$1"
prefs="$data/shared_prefs"
owner=$(stat -c %u:%g "$data")
context=$(ls -Zd "$data")
context=${context%% *}
umask 077
mkdir "$prefs"
cat > "$prefs/user_dictionary.xml" <<XML
<?xml version="1.0" encoding="utf-8" standalone="yes" ?>
<map>
    <int name="IPA&#9;qvqvqv" value="2" />
</map>
XML
cat > "$prefs/keyboard.xml" <<XML
<?xml version="1.0" encoding="utf-8" standalone="yes" ?>
<map>
    <boolean name="spelling_tone_marks" value="false" />
</map>
XML
chown -R "$owner" "$prefs"
chcon -R "$context" "$prefs"
ANDROID_SHELL
)
    timeout 30s adb shell -n -T "su 0 sh -c '$command' seed '$pkg'"
}

verify_saved_personal_word() {
    local stage="$1"
    adb exec-out su 0 cat "/data/user/0/$pkg/shared_prefs/user_dictionary.xml" |
        python3 -c '
import sys
from xml.etree import ElementTree

stage = sys.argv[1]
try:
    root = ElementTree.parse(sys.stdin).getroot()
except ElementTree.ParseError as error:
    sys.exit(f"{stage}: cannot read the personal dictionary XML: {error}")
word = next((node for node in root.findall("int") if node.get("name") == "IPA\tqvqvqv"), None)
if word is None or int(word.get("value", "0")) < 2:
    sys.exit(f"{stage}: the learned IPA fixture is missing from storage")
print(f"{stage}: the learned IPA fixture is present in storage")
' "$stage"
}

verify_pair() {
    local old_apk="$1" new_apk="$2" check_user_state="$3"
    local i current enabled package_info
    echo "Testing $old_apk -> $new_apk"
    adb uninstall "$pkg" >/dev/null 2>&1 || true
    adb install "$old_apk"
    if "$check_user_state"; then
      seed_upgrade_preferences
      verify_saved_personal_word "Before upgrade"
    fi
    for ((i=0; i<30; i++)); do
      adb shell ime list -a -s | tr -d '\r' | grep -Fq "$pkg/" && break
      sleep 1
    done
    adb shell ime enable "$ime"
    adb shell ime set "$ime"
    adb install -r "$new_apk"
    for ((i=0; i<30; i++)); do
      current=$(adb shell settings get secure default_input_method | tr -d '\r')
      enabled=$(adb shell ime list -s | tr -d '\r')
      if [[ ( "$current" == "$ime" || "$current" == "$pkg/$pkg.TujiaIme" ) && "$enabled" == *"$pkg/"* ]]; then
        break
      fi
      sleep 1
    done
    if (( i == 30 )); then
      echo "IME after upgrade: selected=$current enabled=$enabled" >&2
      exit 1
    fi
    if "$check_user_state"; then
      verify_saved_personal_word "After upgrade"
      if ! TUJIA_E2E_SUITE=upgrade-read device-test/run.sh "$new_apk" fixture.apk; then
        verify_saved_personal_word "After candidate lookup failed" || return 1
        echo "The learned IPA fixture survived, but the updated IME did not complete the UI check." >&2
        return 1
      fi
    fi
    package_info=$(adb shell dumpsys package "$pkg")
    grep -Fq "versionCode=$VERSION_CODE " <<< "$package_info"
}

if [[ -n "${PREVIOUS_VERSION:-}" ]]; then
  : "${VERSION:?Set VERSION to the signed candidate version}"
  for variant in academy-handwriting academy-typing keyboard-handwriting keyboard-typing; do
    verify_pair "old/bizic-cipu-$PREVIOUS_VERSION-$variant.apk" "signed/bizic-cipu-$VERSION-$variant.apk" false
  done
  verify_pair "old/bizic-cipu-$PREVIOUS_VERSION-keyboard-typing.apk" "signed/bizic-cipu-$VERSION-academy-typing.apk" true
else
  # The diagnostic upgrade workflow supplies its own APK matrix.
  for old_apk in old/*.apk; do
    for new_apk in signed/*.apk; do
      check_user_state=false
      if [[ "$old_apk" == old/bizic-cipu-0.4.6-keyboard-typing.apk && "$new_apk" == *-academy-typing.apk ]]; then
        check_user_state=true
      fi
      verify_pair "$old_apk" "$new_apk" "$check_user_state"
    done
  done
fi

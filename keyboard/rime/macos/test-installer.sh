#!/bin/bash
# Only for an ephemeral, fresh GitHub-hosted macOS worker.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]]
[[ "$(uname)" == Darwin && "$(id -u)" == "$(stat -f %u /dev/console)" ]]
app='/Library/Input Methods/Squirrel.app'
profile="$HOME/Library/Rime"
[[ ! -e "$app" && ! -e "$profile" ]]
pkg=$1
install_package() {
    sudo /usr/sbin/installer -pkg "$pkg" -target / -verboseR || {
        tail -100 /var/log/install.log
        exit 1
    }
    [[ -x "$app/Contents/MacOS/Squirrel" ]]
    [[ -f "$profile/lua/bizic_lookup.lua" ]]
    for id in bizic bizic_ye bizic_phone bizic_ipa; do
        [[ -f "$profile/$id.schema.yaml" ]]
        [[ "$(grep -Ec "schema: $id$" "$profile/default.custom.yaml")" == 1 ]]
    done
    [[ "$(stat -f %u "$profile/default.custom.yaml")" == "$(id -u)" ]]
}
install_package
# Verify a second run skips the Rime client and preserves the profile.
identity=$(stat -f '%i %m' "$app/Contents/MacOS/Squirrel")
echo '# keep me' >> "$profile/default.custom.yaml"
echo '-- personal' > "$profile/lua/keep.lua"
cp "$profile/default.custom.yaml" "$RUNNER_TEMP/original.yaml"
install_package
[[ "$(stat -f '%i %m' "$app/Contents/MacOS/Squirrel")" == "$identity" ]]
cmp "$profile/default.custom.yaml" "$RUNNER_TEMP/original.yaml"
grep -q personal "$profile/lua/keep.lua"
echo 'Fresh installation and reinstallation succeeded.'

# Replay actual keystrokes through the installed Squirrel libraries. Use an
# isolated profile so the running input source never races the test harness.
rime=$(cd "$(dirname "$0")/.." && pwd)
testdir="$RUNNER_TEMP/rime-key-tests"
mkdir -p "$testdir"/{shared,profile}
cd "$testdir"
curl -fsSL --retry 3 https://raw.githubusercontent.com/rime/librime/1.16.0/src/rime_api.h -o rime_api.h
echo '6eb5629162c44761e7b878f1b122f464de5c8685bd3cd5ac1e8519badc6d6424  rime_api.h' | shasum -a 256 -c -
lib="$app/Contents/Frameworks"
clang++ -std=c++17 -I. "$rime/probe.cc" "$lib/librime.1.dylib" \
    "$lib/rime-plugins/librime-lua.dylib" -Wl,-rpath,"$lib" -Wl,-rpath,"$lib/rime-plugins" -o probe
cp -R "$profile/lua" "$profile"/bizic*.schema.yaml "$profile/default.custom.yaml" profile/
printf 'config_version: "1.0"\nschema_list: []\n' > shared/default.yaml
./probe "$testdir/shared" "$testdir/profile" --deploy
python3 -X utf8 "$rime/verify.py" "$testdir/probe" "$testdir/shared" "$testdir/profile"

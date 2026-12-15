#!/usr/bin/env bash
# Run in isolation, without modifying the current user's Rime configuration.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export PYTHONUTF8=1
export PYTHONDONTWRITEBYTECODE=1
cxx=${CXX:-g++}
plugin=${RIME_PLUGIN_DIR:-/usr/lib/$(gcc -dumpmachine)/rime-plugins}
data=${RIME_DATA_DIR:-/usr/share/rime-data}
export LD_LIBRARY_PATH="$plugin${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
shared="$work/shared"
mkdir -p "$shared"
cp "$data"/*.yaml "$shared/"
# Model an enabled schema without requiring the optional Chinese dictionaries.
sed -i '/^schema_list:/,/^$/c\schema_list: [{schema: existing}]' "$shared/default.yaml"
cat > "$shared/existing.schema.yaml" <<'YAML'
schema:
  schema_id: existing
  name: Existing
  version: "1.0"
engine:
  processors: [ascii_composer]
YAML
python3 keyboard/tools/test_ov_phrases.py
python3 keyboard/rime/package.py "$work"
"$cxx" -std=c++17 keyboard/rime/probe.cc -Wl,--no-as-needed -lrime "$plugin/librime-lua.so" -o "$work/probe"
for target in iOS Desktop; do
  user="$work/$target"
  unzip -q "$work/Bizic-$target-0.1.5.zip" -d "$user"
  if [[ "$target" == iOS ]]; then
    test ! -e "$user/default.custom.yaml"
    cp keyboard/rime/default.custom.yaml "$user/"
  fi
  (cd "$work" && rime_deployer --build "$user" "$shared" "$user/build")
  for schema in existing bizic bizic_ye bizic_phone bizic_ipa; do
    grep -Eq "schema: $schema$" "$user/build/default.yaml"
  done
  echo "$target"
  python3 keyboard/rime/verify.py "$work/probe" "$shared" "$user"
done

ov="$work/ov"
python3 keyboard/tools/ov_preview.py "$ov"
"$cxx" -std=c++17 -O1 -Ikeyboard/shared/src keyboard/rime/core_probe.cpp keyboard/shared/src/lexicon.cpp -o "$work/core"
cut -f1 "$ov/ov.tsv" | LC_ALL=C sort -u > "$ov/keys"
awk -F '\t' '$4 == "composed" {print $1}' "$ov/ov.tsv" | LC_ALL=C sort -u > "$ov/composed"
{ cat "$ov/keys"; sed 's/$/le/' "$ov/composed"; } |
  "$work/core" "$ov/words.tsv" "$ov/gloss-pinyin.tsv" > "$ov/core"
{ cat "$ov/keys"; sed 's/$/-lie/' "$ov/composed"; } |
  sed 's/^/bizic /' | "$work/probe" "$shared" "$work/Desktop" --all > "$ov/rime"
python3 keyboard/rime/check_ov.py "$ov"

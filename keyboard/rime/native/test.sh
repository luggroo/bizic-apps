#!/usr/bin/env bash
set -euo pipefail
if [[ $# -gt 1 ]]; then echo "usage: $0 [standalone-build-directory]" >&2; exit 2; fi
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
if [[ $# -eq 1 ]]; then
    # Optionally reuse a standalone build. Never alter the supplied profile.
    cp "$1/librime-bizic.so" "$work/"
    cp -R "$1/user" "$work/"
fi
cd "$(dirname "$0")/../.."
if [[ $# -eq 0 ]]; then
    bash rime/native/build.sh "$work"
fi
user="$work/user"
data=${RIME_DATA_DIR:-/usr/share/rime-data}
(cd "$work" && rime_deployer --build "$user" "$data" "$user/build")
"${CXX:-c++}" -std=c++17 -DBIZIC_NATIVE rime/probe.cc \
    -Wl,--no-as-needed -lrime "$work/librime-bizic.so" -o "$work/probe"
python3 rime/verify.py "$work/probe" "$data" "$user"
# Check every page even when a homophone fills the first page.
ov="$work/ov"
python3 -B tools/ov_preview.py "$ov"
cut -f1 "$ov/ov.tsv" | LC_ALL=C sort -u > "$ov/keys"
awk -F '\t' '$4 == "composed" {print $1}' "$ov/ov.tsv" | LC_ALL=C sort -u > "$ov/composed"
{ cat "$ov/keys"; sed 's/$/-lie/' "$ov/composed"; } |
  sed 's/^/bizic /' | "$work/probe" "$data" "$user" --all > "$ov/native"
python3 -B rime/check_ov.py "$ov" --native
cat > "$user/bizic_native.custom.yaml" <<'YAML'
patch:
  "bizic/learn": true
  "bizic/phrases":
    qwerty: "ngá gá"
YAML
(cd "$work" && rime_deployer --build "$user" "$data" "$user/build")
flags=(-DBIZIC_EXPERIMENT=1)
if [[ -f "$user/bizic-assets/bizic.idx" ]]; then flags+=(-DBIZIC_PACKED=1); fi
"${CXX:-c++}" -std=c++17 "${flags[@]}" -Ishared/src rime/native/test.cc \
    -Wl,--no-as-needed -lrime "$work/librime-bizic.so" -o "$work/test"
"$work/test" "$data" "$user"
if [[ -e "$user/bizic-assets/bizic.idx" ]]; then
    file="$user/bizic-assets/bizic.idx"
    printf 'x' >>"$file"
    "$work/test" "$data" "$user" missing 2>"$work/corrupt.log"
    grep -q 'invalid Bizic index' "$work/corrupt.log"
    mv "$file" "$work/"
    expected='cannot open Bizic index'
else
    mv "$user/bizic-assets/words.tsv" "$work/"
    expected='missing or empty words.tsv'
fi
"$work/test" "$data" "$user" missing 2>"$work/failure.log"
grep -q "$expected" "$work/failure.log"

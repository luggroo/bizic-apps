#!/bin/bash
# Build Bizic from this checkout, including the IPA defaults and candidate tests.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:-"$here/../packages"}
mkdir -p "$out"
out=$(cd "$out" && pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cd "$stage"
mkdir -p packages scripts/files
fetch() {
    curl --fail --show-error --location --silent --retry 3 -o "$2" "$1"
    echo "$3  $2" | shasum -a 256 -c -
}
fetch 'https://github.com/rime/squirrel/releases/download/1.1.2/Squirrel-1.1.2.pkg' packages/Squirrel.pkg \
    614746013212937623d5bbab9901e9c43d1ec937aa32307d6b6092a05e308287
/usr/sbin/pkgutil --check-signature packages/Squirrel.pkg
python3 -X utf8 "$here/../package.py" "$stage"
/usr/bin/unzip -q Bizic-Desktop-0.1.5.zip -d scripts/files
cp "$here/install.rb" "$here/postinstall" scripts/
chmod 755 scripts/postinstall
/usr/bin/ruby --disable-gems "$here/test.rb" "$stage/scripts/files"
/usr/bin/pkgbuild --nopayload --scripts scripts --identifier biz.tujia.rime.bizic \
    --version 0.1.5 packages/Bizic.pkg
pkg="$out/毕兹土家语输入法.pkg"
/usr/bin/productbuild --distribution "$here/Distribution.xml" --resources "$here/resources" \
    --package-path packages "$pkg"
/usr/sbin/pkgutil --expand-full "$pkg" expanded
test -f expanded/Distribution
test -x expanded/Bizic.pkg/Scripts/postinstall
app="expanded/Squirrel.pkg/Payload/Squirrel.app/Contents"
test -x "$app/MacOS/Squirrel"
for binary in "$app/MacOS/Squirrel" "$app/Frameworks/librime.1.dylib" "$app/Frameworks/rime-plugins/librime-lua.dylib"; do
    lipo "$binary" -verify_arch arm64 x86_64
done
diff -r scripts/files expanded/Bizic.pkg/Scripts/files
shasum -a 256 "$pkg"

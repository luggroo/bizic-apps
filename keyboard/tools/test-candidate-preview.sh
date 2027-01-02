#!/usr/bin/env bash
# Host regression of the Android org.json-compatible preview decoder.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# != 1 ]]; then
    echo 'Usage: test-candidate-preview.sh <android-json.jar>' >&2
    exit 2
fi
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
jar="$(realpath "$1")"
sources=(app/src/main/java/biz/tujia/ime/CandidatePreviewDecoder.java tests/CandidatePreviewDecoderTest.java)
if command -v javac >/dev/null; then
    javac -encoding UTF-8 -cp "$jar" -d "$work" "${sources[@]}"
else
    java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -cp "$jar" -d "$work" "${sources[@]}"
fi
java -cp "$work:$jar" biz.tujia.ime.CandidatePreviewDecoderTest

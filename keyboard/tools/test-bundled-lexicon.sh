#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
sources=(app/src/main/java/biz/tujia/ime/BundledLexiconFiles.java tests/BundledLexiconFilesTest.java)
if command -v javac >/dev/null; then
  javac -d "$tmp" "${sources[@]}"
else
  java -m jdk.compiler/com.sun.tools.javac.Main -d "$tmp" "${sources[@]}"
fi
java -cp "$tmp" biz.tujia.ime.BundledLexiconFilesTest "$@"

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PYTHONDONTWRITEBYTECODE=1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
python3 tools/generate_session_index.py --check
python3 tools/generate_language_rules.py --check
python3 tools/session_glosses.py "$work/glosses.tsv"
"${CXX:-c++}" -std=c++17 -DBIZIC_EXPERIMENT=1 -O2 -Ishared/src \
    shared/src/{lexicon,session}.cpp shared/tests/session_test.cpp -o "$work/session-test"
"$work/session-test" "$work/glosses.tsv"

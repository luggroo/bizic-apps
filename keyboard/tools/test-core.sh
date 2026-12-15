#!/usr/bin/env bash
# Exercise both the portable core and the Java entry points used by the keyboard.
set -euo pipefail
cd "$(dirname "$0")/.."
suite="${1:-all}"
case "$suite" in all|words|strokes) ;; *) echo 'Usage: test-core.sh [all|words|strokes]' >&2; exit 2;; esac
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cxx="${CXX:-c++}"
case "$(uname)" in
    Darwin) jni_platform=darwin; extension=dylib; linker=-dynamiclib
            : "${JAVA_HOME:=$(/usr/libexec/java_home)}" ;;
    Linux)  jni_platform=linux; extension=so; linker=-shared
            if [[ -z "${JAVA_HOME:-}" ]]; then
                jdk_compiler="$(command -v javac)"
                JAVA_HOME="$(dirname "$(dirname "$(readlink -f "$jdk_compiler")")")"
            fi ;;
    *) echo 'Use Linux or macOS to run these host JNI checks.' >&2; exit 2 ;;
esac
jni=app/src/main/cpp/jni.cpp
core=("$work/lexicon.o" shared/src/strokes.cpp shared/src/edit.cpp)
flags=(-Ishared/src)
if [[ "${BIZIC_EXPERIMENT:-0}" == 1 ]]; then
    flags+=(-DBIZIC_EXPERIMENT=1)
    core+=(shared/src/session.cpp)
fi
# Exercise the same compiled lookup implementation through C++ and JNI.
"$cxx" -std=c++17 -O2 -fPIC "${flags[@]}" -c shared/src/lexicon.cpp -o "$work/lexicon.o"
"$cxx" -std=c++17 -O2 -fPIC "${flags[@]}" "$linker" \
    -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/$jni_platform" \
    "$jni" "${core[@]}" -o "$work/libtujia_core.$extension"
src=app/src/main/java/biz/tujia/ime
"$JAVA_HOME/bin/javac" -encoding UTF-8 -d "$work" \
    "$src/NativeCore.java" "$src/CandidateEngine.java" "$src/ChineseInputOptions.java" "$src/HanChoice.java" "$src/HanUnitBrackets.java" "$src/StrokeRecognizer.java" "$src/IpaKeyboard.java" "$src/Punctuation.java" "$src/IpaContext.java" "$src/BackspaceTrace.java" \
    tests/CandidateEngineTest.java tests/SessionBridgeTest.java tests/ChineseInputOptionsTest.java tests/HanChoiceTest.java tests/HanUnitStyleTest.java tests/StrokeRecognizerTest.java tests/IpaKeyboardTest.java tests/IpaEditingTest.java tests/PunctuationTest.java
java=("$JAVA_HOME/bin/java" -Xcheck:jni "-Djava.library.path=$work" -cp "$work")
if [[ "$suite" != strokes ]]; then
    "$cxx" -std=c++17 -O2 -Ishared/src "$work/lexicon.o" shared/tests/lexicon_test.cpp -o "$work/words"
    "$work/words" shared/bundle/Assets/words.tsv
    bridge=(biz.tujia.ime.SessionBridgeTest shared/bundle/Assets "${BIZIC_EXPERIMENT:-0}")
    if [[ "${BIZIC_EXPERIMENT:-0}" == 1 ]]; then
        python3 tools/session_glosses.py "$work/glosses.tsv"
        bridge+=("$work/glosses.tsv")
    fi
    "${java[@]}" "${bridge[@]}"
    if [[ "${BIZIC_BENCHMARK:-0}" == 1 ]]; then
        "$JAVA_HOME/bin/java" "-Djava.library.path=$work" -Dbizic.benchmark=true -cp "$work" "${bridge[@]}"
    fi
    "${java[@]}" CandidateEngineTest shared/bundle/Assets/words.tsv "${BIZIC_EXPERIMENT:-0}"
    "${java[@]}" biz.tujia.ime.ChineseInputOptionsTest shared/bundle/Assets/words.tsv
    "${java[@]}" biz.tujia.ime.HanChoiceTest shared/bundle/Assets/words.tsv
    "${java[@]}" biz.tujia.ime.HanUnitStyleTest
    "${java[@]}" biz.tujia.ime.PunctuationTest
    "${java[@]}" biz.tujia.ime.IpaEditingTest
    "${java[@]}" biz.tujia.ime.IpaKeyboardTest app/src/main/assets/ipa-completions.tsv \
        shared/bundle/Assets/words.tsv app/src/main/assets/handwriting-ipa.tsv \
        shared/bundle/Assets/{ngrams,syllable_bigrams,syllable_senses}.tsv
fi
if [[ "$suite" != words ]]; then
    "$cxx" -std=c++17 -O2 -Ishared/src shared/src/strokes.cpp shared/tests/strokes_test.cpp -o "$work/strokes"
    "$work/strokes" shared/bundle/Assets/handwriting/medians.tsv
    "${java[@]}" biz.tujia.ime.StrokeRecognizerTest shared/bundle/Assets/handwriting/medians.tsv
fi

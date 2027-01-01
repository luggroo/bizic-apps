"""Build the same v1 image as the native Rime adapter from filtered APK inputs."""
import os, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / 'shared/src'
out = Path(sys.argv[1])
inputs = ['words', 'northern-words', 'ngrams', 'syllable_bigrams', 'syllable_senses', 'gloss-pinyin']
with tempfile.TemporaryDirectory() as work:
    compiler = Path(work) / 'compile'
    subprocess.run([os.environ.get('CXX', 'g++'), '-std=c++17', '-O2', '-DBIZIC_PACKED=1',
                    '-DBIZIC_INDEX_BUILDER=1', '-I', src, src / 'lexicon.cpp',
                    root / 'experiment/memory/compile.cpp', '-o', compiler], check=True)
    hand = out / 'handwriting-readings.tsv'
    subprocess.run([compiler, out, out / 'lexicon.bzi', *([hand] if hand.exists() else [])], check=True)
    for name in inputs:
        (out / (name + '.tsv')).unlink()
    hand.unlink(missing_ok=True)

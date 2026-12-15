#!/usr/bin/env python3
"""Create a file://-compatible bundle from the exact mobile engine and its input resources."""
import argparse
import base64
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser()
ap.add_argument('wasm', type=Path)
ap.add_argument('output', type=Path)
ap.add_argument("--session", action="store_true", help="Include experimental POS annotations")
args = ap.parse_args()
assets = root/'shared/bundle/Assets'
files = {'words':'words.tsv', 'ngrams':'ngrams.tsv', 'sounds':'syllable_bigrams.tsv',
         'pen':'handwriting/medians.tsv'}
if (assets/'syllable_senses.tsv').exists():
    files['senses'] = 'syllable_senses.tsv'
if (assets/'handwriting-readings.tsv').exists():
    files['readings'] = 'handwriting-readings.tsv'
data = {name:(assets/file).read_text() for name,file in files.items()}
data['words'] += (assets/'northern-words.tsv').read_text()
data['verbHosts'] = (root/'app/src/main/assets/verb-hosts.tsv').read_text()
sys.path.insert(0, str(root / 'tools'))
from session_glosses import annotated
data['glosses'] = annotated((assets/'gloss-pinyin.tsv').read_text(), data['verbHosts'], experimental=args.session)
data['wasm'] = base64.b64encode(args.wasm.read_bytes()).decode('ascii')
args.output.write_text('globalThis.tujiaCoreData=' + json.dumps(data, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c') + ';\n')

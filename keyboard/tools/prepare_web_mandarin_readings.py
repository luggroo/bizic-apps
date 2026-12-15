#!/usr/bin/env python3
"""Generate input-only alternate Mandarin readings for the website.

Use the same pinned pypinyin wheel as import_mandarin.py. No dictionary
pronunciation or lexical etymology is changed.
"""
import argparse
import csv
import json
import unicodedata
from pathlib import Path
from import_mandarin import checked, PYPINYIN, ROOT

def normalize(reading):
    value = unicodedata.normalize('NFD', reading).replace('u\u0308', 'v')
    return ''.join(c for c in value if not unicodedata.category(c).startswith('M'))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pypinyin', type=Path)
    parser.add_argument('--out', type=Path, default=ROOT.parent / 'site/keyboard/mandarin-readings.js')
    args = parser.parse_args()
    assets = ROOT / 'shared/bundle/Assets'
    primary = {}
    with (assets / 'words.tsv').open(encoding='utf-8') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            if row['kind'] == 'zh' and len(row['recommended']) == 1:
                primary[row['recommended']] = row['word']
    with (assets / 'gloss-pinyin.tsv').open(encoding='utf-8') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            han = row['han']
            if len(han) == 1 and unicodedata.name(han, '').startswith('CJK UNIFIED IDEOGRAPH'):
                primary.setdefault(han, row['pinyin'])
    with checked(args.pypinyin, PYPINYIN) as wheel:
        dictionary = json.loads(wheel.read('pypinyin/pinyin_dict.json'))
    keys = {}
    for han, key in primary.items():
        for reading in set(map(normalize, dictionary.get(str(ord(han)), '').split(','))):
            if reading and reading.isascii() and reading.isalpha() and reading.islower() and reading != key:
                keys.setdefault(reading, set()).add(han)
    data = {key: ''.join(sorted(chars)) for key, chars in sorted(keys.items())}
    args.out.write_text(
        '// Generated from pypinyin v0.55.0 (MIT) pinyin_dict.json and packaged Han/gloss vocabulary.\n'
        '// Input aliases only; do not assign a pronunciation to a particular Chinese sense.\n'
        'const mandarinAlternateReadings=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8')

if __name__ == '__main__':
    main()

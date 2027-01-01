#!/usr/bin/env python3
"""Verify that the website keyboard uses the paired Android engine and data."""
import argparse
import base64
import csv
import gzip
import hashlib
import json
import re
import subprocess

from filter_app_dictionary import filter_dictionary_data
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
MANIFEST = SITE / 'keyboard/sync-manifest.json'
CONVERTER_FILES = ('engine.js', 'rules.js', 'ui.css', 'ui.js')
KEYBOARD_FILES = (
    'shared/include/tujia_core.h', 'shared/src/tujia_core.cpp', 'shared/src/lexicon.cpp', 'shared/src/lexicon.hpp',
    'shared/src/handwords.hpp', 'shared/src/packed_index.hpp', 'shared/src/packed_entries.inc',
    'shared/src/lexicon_packed.inc', 'shared/src/mapped_index.hpp',
    'app/src/handwriting/java/biz/tujia/ime/IsmanticRecognizer.java',
    'shared/src/strokes.cpp', 'shared/src/edit.cpp', 'tools/web-demo/build-core.sh',
    'shared/src/session_access.hpp', 'shared/src/session_index.hpp',
    'shared/src/session.cpp', 'shared/src/session.hpp', 'shared/include/tujia_session.h',
    'shared/src/language_rules.hpp', 'shared/src/language_rules_data.hpp',
    'tools/generate_language_rules.py', 'tools/language_rules.py', 'tools/data/language-rules.json',
    'tools/generate_session_index.py', 'tools/session_glosses.py',
    'tools/ov_phrases.py', 'tools/ov_evidence.py', 'tools/data/ov-frames.tsv', 'tools/data/mandarin.tsv',
    'tools/web-demo/session.js', 'shared/bundle/TujiaInput.swift',
    'tools/web-demo/embed-core.py', 'tools/web-demo/ui/core-runtime.js',
    'app/src/main/cpp/jni.cpp', 'app/src/main/java/biz/tujia/ime/NativeCore.java',
    'app/src/main/java/biz/tujia/ime/TujiaIme.java', 'app/src/main/java/biz/tujia/ime/CandidateEngine.java',
    'app/src/main/java/biz/tujia/ime/ChineseInputConfig.java',
    'app/src/main/java/biz/tujia/ime/ChineseInputOptions.java',
    'app/src/main/java/biz/tujia/ime/SetupActivity.java',
    'app/build.gradle', 'tools/prepare_keyboard_assets.py', 'tools/candidate_previews.py',
    'app/src/main/java/biz/tujia/ime/KeyboardGuide.java',
    'app/src/main/java/biz/tujia/ime/ChineseLookupControls.java',
    'app/src/main/java/biz/tujia/ime/VerbEndings.java',
    'app/src/main/java/biz/tujia/ime/IpaKeyboard.java',
    'app/src/main/java/biz/tujia/ime/KeyboardSettings.java',
    'app/src/main/assets/ismantic/mobilenet-v2.onnx.0', 'app/src/main/assets/ismantic/mobilenet-v2.onnx.1',
    'app/src/main/assets/ismantic/characters.txt', 'app/src/main/assets/verb-hosts.tsv',
    'shared/bundle/Assets/words.tsv',
    'shared/bundle/Assets/northern-words.tsv', 'shared/bundle/Assets/gloss-pinyin.tsv',
    'shared/bundle/Assets/ngrams.tsv', 'shared/bundle/Assets/syllable_bigrams.tsv',
    'shared/bundle/Assets/syllable_senses.tsv', 'shared/bundle/Assets/handwriting-readings.tsv',
    'shared/bundle/Assets/handwriting/medians.tsv',
    'learning-content/learning.zip', 'learning-content/learning.sha256',
    'tools/build_platform_lexicon.py', 'tools/data/northern-candidate-reviews.json',
    'tools/data/northern-han-loans.tsv', 'tools/data/northern-legacy-forms.tsv',
    'tools/data/survey-loan-forms.tsv', 'tools/data/survey-loan-components.tsv',
    'tools/import_northern_words.py', 'tools/sync_display_glosses.py',
    'tools/keyboard_gloss.py', 'tools/ime_dictionary_index.py',
    'tools/data/reviewed-gloss-links.tsv', 'app/src/main/assets/ipa-completions.tsv',
    'app/src/main/assets/handwriting-ipa.tsv', 'app/src/main/assets/handwriting-tones.tsv',
    'tools/handwriting_ipa.cjs', 'tools/import_handwriting_tones.py', 'tools/tag_ipa_completions.py',
    'tools/default_ipa.py', 'tools/data/ipa/ipa-completions.tsv', 'tools/data/ipa/handwriting-ipa.tsv',
    'tools/data/ipa/handwriting-tones.tsv', 'rime/build.py', 'rime/check_ipa.py', 'rime/bizic_lookup.lua',
    'rime/bizic_direct.lua', 'rime/schemas.py',
)
SITE_FILES = (
    'data.json.gz', 'dictionary.json.gz', 'gloss-reviews.json', 'annotated-books.json',
    'keyboard/chinese-input-settings.js', 'keyboard/ipa.js', 'keyboard/verb-endings.js',
    'longshan-texts.json', 'longshan-texts.js', 'ipa-normalize.js', 'notation-profiles.js',
    'notation-ui.js', 'southern-notation.js', 'yubao.js', 'grammar-notation.js',
    'entry-pronunciations.js', 'word-entry.js', 'homophones.js',
    'editorial-notes.js', 'semantic-gloss-reviews.js', 'lexical-reviews.js', 'spelling-boundaries.js', 'lexical-form-reviews.js','word-merge.js',
    'han-tujia-cross-source-groups.js', 'lexical-variant-groups.js', 'semantic-gloss-reviews.js','longshan-sense-groups.js',
    *(f'spelling-converter/{name}' for name in CONVERTER_FILES),
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load_engine(site):
    text = gzip.decompress((site / 'keyboard/engine-data.js.gz').read_bytes()).decode()
    prefix = 'globalThis.tujiaCoreData='
    if not text.startswith(prefix) or not text.rstrip().endswith(';'):
        raise ValueError('Invalid website keyboard engine bundle')
    return json.loads(text[len(prefix):].rstrip()[:-1])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--keyboard', type=Path, default=ROOT / 'keyboard', help='Integrated keyboard directory')
    parser.add_argument('--write', action='store_true', help='Write the verified synchronization manifest')
    parser.add_argument('--site', type=Path, default=SITE, help='Prepared website to compare with the reader')
    parser.add_argument('--reader', type=Path, help='Directory containing the built archive and SHA-256 pin')
    args = parser.parse_args()
    keyboard = args.keyboard.resolve()
    engine = load_engine(args.site)
    if base64.b64decode(engine['wasm'], validate=True) != (ROOT / 'web-engine/core.wasm').read_bytes():
        raise ValueError('Staged website does not contain the Apps browser engine')
    assets = keyboard / 'shared/bundle/Assets'
    hosts = (keyboard / 'app/src/main/assets/verb-hosts.tsv').read_text()
    glosses = (assets / 'gloss-pinyin.tsv').read_text()
    for line in hosts.splitlines():
        fields = line.split('\t')
        if len(fields) >= 4 and fields[3] == '1':
            glosses += '@verb\t' + fields[0] + '\n'
    expected = {
        'words': (assets / 'words.tsv').read_text() + (assets / 'northern-words.tsv').read_text(),
        'ngrams': (assets / 'ngrams.tsv').read_text(),
        'sounds': (assets / 'syllable_bigrams.tsv').read_text(),
        'senses': (assets / 'syllable_senses.tsv').read_text(),
        'readings': (assets / 'handwriting-readings.tsv').read_text(),
        'pen': (assets / 'handwriting/medians.tsv').read_text(),
        'verbHosts': hosts, 'glosses': glosses,
    }
    for name, content in expected.items():
        if engine.get(name) != content:
            raise ValueError('Website keyboard data differs from Android: ' + name)
    if (SITE / 'keyboard/core-runtime.js').read_bytes() != (keyboard / 'tools/web-demo/ui/core-runtime.js').read_bytes():
        raise ValueError('Website keyboard runtime differs from the shared runtime')
    if (SITE / 'keyboard/ipa-completions.tsv').read_bytes() != (keyboard / 'app/src/main/assets/ipa-completions.tsv').read_bytes():
        raise ValueError('Website IPA candidate glosses differ from Android')
    recovery = keyboard / 'learning-content'
    if digest((recovery / 'learning.zip').read_bytes()) != (recovery / 'learning.sha256').read_text().strip():
        raise ValueError('Pinned recovery archive and digest differ')
    folder = args.reader or keyboard / 'build/platform-reader'
    snapshot = folder / 'learning.zip'
    if digest(snapshot.read_bytes()) != (folder / 'learning.sha256').read_text().strip():
        raise ValueError('Offline learning snapshot pin does not match')
    with ZipFile(snapshot) as archive:
        reader = json.loads(gzip.decompress(archive.read('prepared/word-search.json.gz')))
    latest = json.loads(gzip.decompress((args.site / 'prepared/core.json.gz').read_bytes()))
    if reader['wordAliases'] != latest['wordAliases']:
        raise ValueError('Offline reader alias resolution differs from website')
    words = {word['id']: word for word in latest['words']}
    if len(words) != len(reader['words']) or {word['id'] for word in reader['words']} != words.keys():
        raise ValueError('Offline learning vocabulary differs from website')
    for word in reader['words']:
        current = words[word['id']]
        fields = ('term', 'zh', 'en', 'pos', 'dialect', 'dialects', '_ipa', '_loan', '_semantic', '_display')
        search_fields = ('forms', 'toneForms')
        if any(word.get(name) != current.get(name) for name in fields) or any(
            word['_search'].get(name) != current['_search'].get(name) for name in search_fields
        ):
            raise ValueError('Offline learning entry differs from website: ' + word['id'])
    def normalize(form):
        form = re.sub(r"[\s’'()\-◦]+", '', form.lower())
        return re.sub(r'ang(?=[xfrv]|$)', 'an', form)
    keyboard_forms = defaultdict(set)
    for name in ('words.tsv', 'northern-words.tsv'):
        with (assets / name).open(encoding='utf-8', newline='') as stream:
            rows = csv.reader(stream, delimiter='\t')
            for row in rows:
                if len(row) < 14 or row[8] not in {'tujia', 'phonetic', 'phrase'}:
                    continue
                keyboard_forms[row[0].split('@')[0]].update(normalize(form) for form in (row[1], *row[13].split()))
    for word in latest['words']:
        forms = word.get('_display', {}).get('ye', [])
        if '北部' not in word.get('dialects', [word.get('dialect')]) or not forms:
            continue
        if keyboard_forms[word['id']].isdisjoint(normalize(form['text']) for form in forms):
            raise ValueError('Northern website entry is missing from keyboard: ' + word['id'])
    paths = sorted(set(SITE_FILES) | {p.name for p in SITE.glob('yubao-*.json')})
    # In a Pages build the staged archive replaces the locked upstream input.
    # Verify its exact filtered contents while recording the upstream digest.
    lock = json.loads((ROOT / 'dictionary.lock.json').read_text())
    cache = ROOT / '.cache/dictionary' / lock['commit']
    upstream = subprocess.check_output(['git', '--git-dir', str(cache), 'show', lock['commit'] + ':site/dictionary.json.gz'])
    staged = (SITE / 'dictionary.json.gz').read_bytes()
    if staged != upstream:
        expected_dictionary = filter_dictionary_data(json.loads(gzip.decompress(upstream)))
        if json.loads(gzip.decompress(staged)) != expected_dictionary:
            raise ValueError('Staged dictionary differs from the filtered upstream input')
    result = {
        'schema': 1,
        'keyboardFiles': {name: digest((keyboard / name).read_bytes()) for name in KEYBOARD_FILES},
        'dictionaryFiles': {name: digest(upstream if name == 'dictionary.json.gz' else (SITE / name).read_bytes()) for name in paths},
        'wasmSHA256': digest(base64.b64decode(engine['wasm'], validate=True)),
    }
    # Keep the standalone spelling keyboard in sync with the shared legal syllables.
    forms, defaults, preferred = {}, {}, {}
    for row in engine['words'].splitlines():
        fields = row.split('\t')
        if len(fields) > 11 and fields[8] == 'tujia' and fields[4]:
            if int(fields[7]) > preferred.get(fields[1], (-1,))[0]:
                preferred[fields[1]] = (int(fields[7]), fields[4], fields[9])
        if len(fields) > 11 and fields[8] == 'syllable':
            defaults[fields[1]] = fields[4]
            ye, plain, marked = fields[1], fields[10], fields[11]
            if ye[:-1] != plain or ye[-1] not in 'xfrv':
                raise ValueError('Unexpected syllable spelling: ' + ye)
            forms.setdefault(plain, {})[ye[-1]] = marked
    rows = [[plain, *(tones[t] for t in 'xfrv')] for plain, tones in forms.items()]
    table = SITE / 'keyboard/syllables.js'
    source = '// Generated by scripts/check-keyboard-sync.py --write from the shared syllable rows.\n'
    source += 'const earlySyllables=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n'
    han = {ye: [char, *preferred.get(ye, ())] for ye, char in defaults.items()}
    source += 'const earlyHan=' + json.dumps(han, ensure_ascii=False, separators=(',', ':')) + ';\n'
    if args.write:
        table.write_text(source)
        MANIFEST.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
        print('Wrote synchronization manifest')
    else:
        if not rows or table.read_text() != source:
            raise ValueError('Rebuild early keyboard syllables with scripts/check-keyboard-sync.py --write')
        saved = json.loads(MANIFEST.read_text())
        for section in result:
            if result[section] != saved.get(section):
                if isinstance(result[section], dict):
                    changed = sorted(key for key in result[section].keys() | saved.get(section, {}).keys()
                                     if result[section].get(key) != saved.get(section, {}).get(key))
                    raise ValueError(section + ' changed: ' + ', '.join(changed))
                raise ValueError(section + ' differs from synchronization manifest')
        print('PASS: website dictionary inputs, shared engine and keyboard data are synchronized')


if __name__ == '__main__':
    main()

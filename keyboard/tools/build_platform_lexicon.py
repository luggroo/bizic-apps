"""Generate the ranked Northern table, including candidate decisions shipped in 0.4.6."""
import argparse
import csv
import gzip
import json
from pathlib import Path
import shutil
import tempfile

from import_northern_words import ASSETS, ROOT, build
from keyboard_gloss import normalize_meaning, short_gloss
from sync_display_glosses import split_gloss


def scope_reviewed_glosses(site, rows, reviewed):
    """Replace old merged glosses using the reviewed article and its witness."""
    core = site / 'prepared/core.json.gz'
    if core.exists():
        with gzip.open(core, 'rt') as stream:
            data = json.load(stream)
        words = {word['id']: word for word in data['words']}
        aliases = data['wordAliases']
    else:
        words, aliases = {}, {}
    entries = {}
    for ident, evidence in reviewed.items():
        row = rows.get(ident)
        if row is None:
            continue
        target = aliases.get(evidence['entryId'], evidence['entryId'])
        source_meaning = evidence['sourceMeaning']
        if words:
            if target not in words:
                raise ValueError(f'Rebuild the prepared dictionary for reviewed form {target}')
            if target not in entries:
                with gzip.open(site / f'prepared/entries/{target}.json.gz', 'rt') as stream:
                    entries[target] = json.load(stream)
            witness = next((a for a in entries[target].get('attestations', [])
                            if a['id'] == evidence['sourceId']), None)
            if witness and (witness.get('zh') or witness.get('en')):
                source_meaning = witness.get('zh') or witness['en']
        source_meaning = normalize_meaning(' '.join(source_meaning.split()))
        family = split_gloss(words.get(target, {}).get('zh', ''), ';；/／')
        source = split_gloss(source_meaning, ';；/／')
        # Earlier candidate reviews may aggregate the meanings of distinct
        # forms. Rebuild this field from the current family and exact witness;
        # leave glyphs, aliases and frequencies attached to the source spelling.
        row['meaning'] = '；'.join(dict.fromkeys([*family, *source]))
        brief = short_gloss(source_meaning)
        allowed = {brief, *split_gloss(brief, ';；/／')}
        if row['shortGloss'] not in allowed:
            row['shortGloss'] = brief if len(brief) <= 6 else next(iter(split_gloss(brief, ';；/／')), brief)


def generate(site, output, sync_core=False):
    reviews = json.loads((ROOT / 'tools/data/northern-candidate-reviews.json').read_text())
    with tempfile.TemporaryDirectory() as temp:
        stage = Path(temp)
        shutil.copyfile(ASSETS / 'words.tsv', stage / 'words.tsv')
        evidence = build(site, stage)
        with (stage / 'words.tsv').open() as stream:
            columns = next(csv.reader(stream, delimiter='\t'))
        with (stage / 'northern-words.tsv').open() as stream:
            rows = list(csv.DictReader(stream, fieldnames=columns, delimiter='\t', quoting=csv.QUOTE_NONE))

    # Preserve the published priority of the survey, Han–Tujia and Baojing blocks.
    def source_priority(row):
        ident = row['id']
        if ident.startswith('baojing-shilu-'):
            return 2
        return int(ident.startswith('han-tujia-'))

    rows.sort(key=source_priority)
    by_id = {row['id']: row for row in rows}
    if len(by_id) != len(rows):
        raise ValueError('Duplicate generated candidate ID')
    original_ids = {original: current for current, original in evidence['candidateOrigins'].items()}
    if len(original_ids) != len(evidence['candidateOrigins']):
        raise ValueError('A source candidate was assigned to multiple lexical forms')
    for original, fields in reviews['changes'].items():
        ident = original_ids.get(original, original)
        for key, (source, reviewed) in fields.items():
            if by_id[ident][key] not in (source, reviewed):
                raise ValueError(f'Review {ident} {key} against the changed dictionary')
            by_id[ident][key] = reviewed
    for original, expected in reviews['exclude'].items():
        ident = original_ids.get(original, original)
        if by_id.pop(ident, None) != {**expected, 'id': ident}:
            raise ValueError(f'Review changed excluded candidate {ident}')
    after = {}
    for ident, addition in reviews['insert'].items():
        anchor = original_ids.get(addition['after'], addition['after'])
        if ident in by_id or anchor in after or addition['row']['id'] != ident:
            raise ValueError(f'Conflicting retained candidate {ident}')
        after[anchor] = addition['row']
    scope_reviewed_glosses(site, by_id, evidence['reviewedCandidates'])
    gloss_reviews = site / 'gloss-reviews.json'
    if gloss_reviews.is_file():
        for original, review in json.loads(gloss_reviews.read_text())['entries'].items():
            if review['status'] == 'withheld':
                by_id.pop(original_ids.get(original, original), None)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', dir=output.parent, delete=False, newline='') as stream:
        stage = Path(stream.name)
        try:
            writer = csv.DictWriter(stream, columns, delimiter='\t', lineterminator='\n', quoting=csv.QUOTE_NONE)
            for row in by_id.values():
                writer.writerow(row)
                while row['id'] in after:
                    row = after.pop(row['id'])
                    writer.writerow(row)
            if after:
                raise ValueError(f'Missing insertion anchors: {list(after)}')
        except BaseException:
            stage.unlink()
            raise
    stage.replace(output)
    if sync_core:
        with (ASSETS / 'words.tsv').open(newline='') as stream:
            core_rows = list(csv.DictReader(stream, delimiter='\t', quoting=csv.QUOTE_NONE))
        scope_reviewed_glosses(site, {row['id']: row for row in core_rows}, evidence['reviewedCore'])
        with (ASSETS / 'words.tsv').open('w', newline='') as stream:
            writer = csv.DictWriter(stream, columns, delimiter='\t', lineterminator='\n', quoting=csv.QUOTE_NONE)
            writer.writeheader()
            writer.writerows(core_rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--sync-core', action='store_true',
                        help='Update the reviewed core candidates from the same scoped dictionary')
    args = parser.parse_args()
    generate(args.site, args.output, args.sync_core)

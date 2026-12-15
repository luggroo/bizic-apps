#!/usr/bin/env python3
"""Apply reviewed lexical decisions and compare tone variants across Northern sources."""
import argparse
import csv
import gzip
import itertools
import json
import re
import subprocess
import unicodedata
from collections import defaultdict
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent
FORM_ANALYSES = {}


def prepare_forms(requests):
    missing = list(dict.fromkeys((text, tuple(sources)) for text, sources in requests
                                 if (text, tuple(sources)) not in FORM_ANALYSES))
    if not missing:
        return
    result = subprocess.run(['node', SCRIPT/'lexical-form-keys.cjs'], check=True, text=True,
                            input=json.dumps([{'text': text, 'sourceForms': sources}
                                              for text, sources in missing]), capture_output=True)
    analyses = json.loads(result.stdout)
    if len(analyses) != len(missing):
        raise ValueError('Incomplete lexical form comparison results')
    FORM_ANALYSES.update(zip(missing, analyses))


def parse(spelling, source_forms=()):
    prepare_forms([(spelling, source_forms)])
    return tuple((part['boundary'], part['core'], part['tone'], part['segment'])
                 for part in FORM_ANALYSES[spelling, tuple(source_forms)]['syllables'])


def segment_key(parts):
    return tuple(part[3] for part in parts)


def tone_relation(first, second):
    if not first or not second or segment_key(first) != segment_key(second):
        return ''
    changes = set()
    spelling_changed = any(a[1] != b[1] for a, b in zip(first, second))
    for i, ((boundary, _, old, _), (_, _, new, _)) in enumerate(zip(first, second)):
        if old == new:
            continue
        if {old, new} == {'x', 'v'}:
            changes.add('x/v')
        elif not boundary and not second[i][0] and i and first[i - 1][2] == second[i - 1][2] == 'f':
            if old == 'f' and new in 'vx':
                changes.add('surface')
            elif new == 'f' and old in 'vx':
                changes.add('underlying')
            else:
                return ''
        else:
            return ''
    if {'surface', 'underlying'} <= changes:
        return ''
    if 'surface' in changes:
        return 'surface'
    if 'underlying' in changes:
        return 'underlying'
    return 'x/v' if changes else 'spelling' if spelling_changed else ''


def reconcile(core, args):
    decisions = json.loads((SCRIPT/'lexical-variant-decisions.json').read_text())
    words = {word['id']: word for word in core['words']}
    aliases = core['wordAliases']

    def resolve(ident):
        resolved = aliases.get(ident, ident)
        if resolved not in words:
            raise ValueError(f'Missing reviewed entry: {ident}')
        return resolved

    def ye(word):
        result = {}
        if word.get('dialect') != '北部':
            return result
        for value in word['_display'].get('ye', []):
            if value.get('ambiguous'):
                continue
            text = unicodedata.normalize('NFC', value['text']).lower().replace('’', "'")
            parts = parse(text, value.get('ipaForms', ()))
            if parts:
                result[text] = parts
        return result

    senses = {}
    for line in (SCRIPT/'han-tujia-chinese-senses.tsv').read_text().splitlines():
        lemma, values = line.split('\t')
        senses[lemma] = set(values.split())

    prepare_forms((unicodedata.normalize('NFC', value['text']).lower().replace('’', "'"),
                   value.get('ipaForms', ()))
                  for word in words.values() if word.get('dialect') == '北部'
                  for value in word['_display'].get('ye', []) if not value.get('ambiguous'))
    forms = {k: ye(w) for k, w in words.items()}
    features = {}
    for ident, w in words.items():
        gloss = {x.strip() for x in re.split(r'[;；、，/／]', w['zh']) if x.strip()}
        features[ident] = {'释义': gloss, '义集': set().union(*(senses.get(g, set()) for g in gloss)),
                           '音节': {segment_key(parts) for parts in forms[ident].values()}}
    owner = {i: i for i in words}
    groups = {i: {i} for i in words}
    reviewed = set()
    separate = {frozenset(map(resolve, pair)) for pair in decisions['separate'].values()}

    def join(a, b, explicit=False):
        left, right = groups[a], groups[b]
        if any(pair <= left | right for pair in separate):
            raise ValueError(f'Conflicting lexical decisions: {a}, {b}')
        for ident in right:
            owner[ident] = a
        left.update(groups.pop(b))
        for name in features[a]:
            if explicit:
                features[a][name] |= features[b][name]
            else:
                features[a][name] &= features[b][name]

    confirmed = {}
    for case, ids in decisions['merge'].items():
        ids = list(dict.fromkeys(map(resolve, ids)))
        primary = owner[ids[0]]
        for ident in ids:
            other = owner[ident]
            if other != primary:
                join(primary, other, explicit=True)
        reviewed.add(primary)
        confirmed[case] = ids

    by_sound = defaultdict(list)
    for ident, spelling in forms.items():
        for parts in spelling.values():
            by_sound[segment_key(parts)].append((ident, parts))

    candidates = {}
    for items in by_sound.values():
        for (a, first), (b, second) in itertools.combinations(items, 2):
            if a == b:
                continue
            kind = tone_relation(first, second)
            if not kind:
                continue
            pair = tuple(sorted((a, b)))
            # A spelling-only match must not erase an attested underlying form.
            if pair not in candidates or kind in ('surface', 'underlying'):
                preferred = a if kind == 'surface' else b if kind == 'underlying' else None
                candidates[pair] = preferred

    def order(pair):
        a, b = pair
        # Exact compatible glosses precede WordNet matches.
        return (not bool(features[a]['释义'] & features[b]['释义']), pair)

    automatic = []
    for a, b in sorted(candidates, key=order):
        left, right = owner[a], owner[b]
        if (left == right or (left in reviewed and right in reviewed)
                or any(pair <= groups[left] | groups[right] for pair in separate)):
            continue
        both = [features[left], features[right]]
        if not both[0]['音节'] & both[1]['音节']:
            continue
        if not (both[0]['释义'] & both[1]['释义'] or both[0]['义集'] & both[1]['义集']):
            continue
        def word_class(w):
            pos = (w.get('pos') or '').lower().strip().rstrip('.')
            if pos in ('prefix', 'suffix', '前缀', '后缀'):
                return 'affix'
            if pos in ('n', 'noun', '名词'):
                return 'noun'
            if pos in ('v', 'vi', 'vt', 'verb', '动词', '及物动词', '不及物动词', '形容词', 'adj'):
                return 'predicate'
            return ''
        classes = {word_class(words[k]) for k in groups[left] | groups[right]}
        if ('affix' in classes and len(classes) > 1) or {'noun', 'predicate'} <= classes:
            continue
        preferred = candidates[a, b]
        if right in reviewed or (left not in reviewed and preferred is not None and owner[preferred] == right):
            left, right = right, left
        join(left, right)
        automatic.append((a, b))

    variants = {}
    for canonical, group in groups.items():
        spellings = {text: parts for ident in [canonical, *sorted(group - {canonical})] for text, parts in forms[ident].items()}
        underlying, surface, alternatives = set(), set(), set()
        for (a, first), (b, second) in itertools.combinations(spellings.items(), 2):
            relation = tone_relation(first, second)
            if relation == 'surface':
                underlying.add(a)
                surface.add(b)
            elif relation == 'underlying':
                underlying.add(b)
                surface.add(a)
            elif relation == 'x/v':
                alternatives.update((a, b))
        if alternatives or underlying:
            roles = {
                'underlying': [a for a in spellings if a in underlying],
                'surface': [a for a in spellings if a in surface - underlying],
                'recorded': [a for a in spellings if a in alternatives - (underlying | surface)],
            }
            variants[canonical] = {key: value for key, value in roles.items() if value}

    report = {
        'confirmed': {case: {'entry': owner[ids[0]], 'ids': decisions['merge'][case]}
                      for case, ids in confirmed.items()},
        'separate': decisions['separate'],
        'groups': [[k, *sorted(members - {k})] for k, members in sorted(groups.items()) if len(members) > 1],
        'variants': variants,
        'automatic': automatic,
    }
    args.details.write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    with args.site.open('w', encoding='utf-8') as out:
        out.write('const LEXICAL_VARIANT_GROUPS = [\n')
        for group in report['groups']:
            out.write(f' {json.dumps(group)},\n')
        out.write('];\nconst LEXICAL_TONE_VARIANTS = {\n')
        for ident, roles in sorted(variants.items()):
            out.write(f' {json.dumps(ident)}: {json.dumps(roles)},\n')
        out.write('};\n')
    with args.audit.open('w', newline='', encoding='utf-8') as out:
        writer = csv.writer(out, delimiter='\t')
        writer.writerow(['归入词条ID','释义','来源ID','本轮归并的词条ID','底层词形','表层变体','其他记音变体','Word 编号'])
        for ident in sorted({g[0] for g in report['groups']} | variants.keys()):
            ids = sorted(groups[ident])
            roles = variants.get(ident, {})
            writer.writerow([ident, ' / '.join(dict.fromkeys(words[k]['zh'] for k in ids)),
                             ' / '.join(sorted({s for k in ids for s in words[k]['sourceIds']})),
                             ' / '.join(k for k in ids if k != ident),
                             *(' / '.join(roles.get(role, [])) for role in ('underlying','surface','recorded')),
                             ' / '.join(case for case, info in report['confirmed'].items() if info['entry'] == ident)])
    print(f'{len(report["groups"])} groups, {sum(len(g)-1 for g in report["groups"])} absorbed, '
          f'{len(automatic)} automatic joins, {len(variants)} entries with tone variants, '
          f'{sum("underlying" in v for v in variants.values())} with attested underlying forms')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ('core','site','details','audit'):
        cli.add_argument(name,type=Path)
    args = cli.parse_args()
    with gzip.open(args.core,'rt') as stream:
        reconcile(json.load(stream), args)

#!/usr/bin/env python3
"""Compare the pre-merge prepared dictionary with the Han–Tujia source."""
import argparse
import csv
import gzip
import itertools
import json
import re
import unicodedata as ud
from collections import Counter, defaultdict
from pathlib import Path

SOURCE = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF'
ROOT = Path(__file__).resolve().parents[1]

def normalize(text):
    return ud.normalize('NFC', text).lower().strip()

def ipa(text):
    return re.sub(r'[\s◦｜|\-]', '', normalize(text))

def segments(text):
    return re.sub(r'[⁰¹²³⁴⁵⁶⁷⁸⁹]', '', ipa(text))

def glosses(word):
    return {normalize(part) for part in re.split(r'[;；/／、，]', word['zh']) if part.strip()}

def is_longshan(word):
    return word.get('dialect') == '北部' and (word.get('location') or '') in ('', '龙山', '坡脚', '龙山坡脚')

def word_class(word):
    pos = (word.get('pos') or '').lower().strip().rstrip('.')
    for kind, names in {
        'noun': ('n','noun','名词'), 'verb': ('v','vi','vt','verb','动词','及物动词','不及物动词'),
        'particle': ('part','助词','particle'), 'affix': ('前缀','后缀','prefix','suffix'),
        'adjective': ('adj','形容词'), 'classifier': ('量词','clf','cl'),
    }.items():
        if pos in names:
            return kind
    return ''

def audit(core, args):
    senses = {}
    for line in (ROOT/'scripts/han-tujia-chinese-senses.tsv').read_text().splitlines():
        lemma, values = line.split('\t')
        senses[lemma] = set(values.split())
    word = {w['id']: w for w in core['words']}
    titles = {s['id']: s['title'] for s in core['sources']}
    imported = {k for k, w in word.items() if SOURCE in w.get('sourceIds', [w['source']])}
    gloss = {k:glosses(w) for k,w in word.items()}
    synsets = {k:set().union(*(senses.get(g, set()) for g in gs)) for k,gs in gloss.items()}
    forms = defaultdict(list)
    for ident, w in word.items():
        for name, values in (
            ('ipa', {ipa(value) for value in w.get('_ipa', [])}),
            ('segments', {segments(value) for value in w.get('_ipa', [])}),
            ('ye', {normalize(value['text']) for value in w['_display'].get('ye', []) if not value.get('ambiguous')}),
        ):
            for value in values:
                if value:
                    forms[name,value].append(ident)
    pairs = defaultdict(set)
    for (signal,_), ids in forms.items():
        if not imported.intersection(ids):
            continue
        # Compare both pairs between sources and possible same-book duplicates.
        for a,b in itertools.combinations(ids, 2):
            if a in imported or b in imported:
                pairs[tuple(sorted((a,b)))].add(signal)

    decisions = json.loads((ROOT/'scripts/han-tujia-cross-source-decisions.json').read_text())
    groups = list(decisions['merge'].values())
    reviewed = {k: label for label, ids in decisions['merge'].items() for k in ids}
    pending = {tuple(sorted(ids)): label for label, cases in decisions['review'].items() for ids in cases}
    if len(reviewed) != sum(map(len, groups)):
        raise ValueError('Overlapping reviewed groups')
    for ids in groups:
        if not all(is_longshan(word[k]) for k in ids) or not set.intersection(*(
            {ipa(v) for v in word[k]['_ipa']} for k in ids
        )):
            raise ValueError(f'Reviewed group has no common IPA: {ids}')

    def meaning(a,b):
        if a in reviewed and reviewed.get(a) == reviewed.get(b):
            return '逐组核定'
        if gloss[a] & gloss[b]:
            return '同释义'
        if synsets[a] & synsets[b]:
            return '共同义集'
        return ''

    def source_pair(a,b):
        return (a in imported) != (b in imported)

    def qualifies(a,b, signals):
        if not {'ipa','ye'} <= signals or not all(is_longshan(word[k]) for k in (a,b)):
            return False
        classes = {word_class(word[k]) for k in (a,b)} - {''}
        if 'affix' in classes and any(word_class(word[k]) != 'affix' for k in (a,b)):
            return False
        return len(classes) < 2 and bool(meaning(a,b))

    # The merge graph only contains strong candidates involving this book.
    # A component must share a common spelling, sound and sense throughout.
    edges = defaultdict(set)
    for (a,b), signals in pairs.items():
        if a not in reviewed and b not in reviewed and (a,b) not in pending and qualifies(a,b,signals) and source_pair(a,b):
            edges[a].add(b)
            edges[b].add(a)
    visited=set(); collisions=set()
    for ident in edges:
        if ident in visited:
            continue
        members=set(); queue=[ident]
        while queue:
            nxt=queue.pop()
            if nxt not in members:
                members.add(nxt)
                queue.extend(edges[nxt] - members)
        visited.update(members)
        same_sense = (set.intersection(*(gloss[k] for k in members)) or set.intersection(*(synsets[k] for k in members)))
        ys=[{normalize(v['text']) for v in word[k]['_display'].get('ye', []) if not v.get('ambiguous')} for k in members]
        sounds=[{ipa(v) for v in word[k]['_ipa']} for k in members]
        classes = {word_class(word[k]) for k in members} - {''}
        if len(classes) > 1 or not same_sense or not set.intersection(*ys) or not set.intersection(*sounds):
            collisions.update(members)
            continue
        # Keep an existing site ID. Reviewed lexical definitions and citations
        # stay attached to it, as do the new source's own reading and examples.
        group = sorted(members, key=lambda k:(k in imported, not k.startswith('w'), k))
        groups.append(group)
    groups.sort()
    joined = {member: g[0] for g in groups for member in g}
    rows=[]
    homophones=set()
    for (a,b), signals in pairs.items():
        if {'ipa','ye'} <= signals and all(is_longshan(word[k]) for k in (a,b)):
            left, right = joined.get(a,a), joined.get(b,b)
            if left != right and source_pair(a,b):
                homophones.add(tuple(sorted((left, right))))
        sem=meaning(a,b)
        if not sem and (a,b) not in pending:
            continue
        if joined.get(a) and joined.get(a)==joined.get(b):
            status='已归并'; reason=sem
        elif (a,b) in pending:
            status='待确认'; reason=pending[a,b]
        elif not all(is_longshan(word[k]) for k in (a,b)):
            status='待确认';reason='调查点或方言不同'
        elif 'ipa' not in signals:
            status='待确认';reason='拼写相同，IPA 不一致' if 'ye' in signals else '音段相同，声调或调值不同'
        elif 'ye' not in signals:
            status='待确认';reason='IPA 相同，拼写不同或缺录'
        elif a in collisions or b in collisions:
            status='待确认';reason='并行义项存在竞争'
        elif source_pair(a,b):
            status='待确认';reason='词性或义项待核'
        else:
            status='待确认';reason='同书的原词目或义项待核'
        if a not in imported:
            a,b=b,a
        def describe(k):
            w=word[k]
            return [k, titles.get(w['source'], w['source']), w['zh'], ' / '.join(v['text'] for v in w['_display'].get('ye', [])), ' / '.join(w['_ipa']), w.get('location') or w.get('dialect','')]
        rows.append([status,reason,sem,*describe(a),*describe(b)])
    rows.sort()
    with args.audit.open('w', newline='', encoding='utf-8') as out:
        writer=csv.writer(out,delimiter='\t')
        writer.writerow(['状态','判断依据','释义信号', *[side+field for side in '甲乙' for field in ['词条ID','来源','释义','叶氏拼音','IPA','地点或方言']]])
        writer.writerows(rows)
    args.groups.write_text(json.dumps(groups,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
    with args.site.open('w', encoding='utf-8') as out:
        for name, value in [('HAN_TUJIA_CROSS_SOURCE_GROUPS', groups), ('HAN_TUJIA_CROSS_SOURCE_HOMOPHONES', sorted(homophones))]:
            out.write(f'const {name} = [\n')
            for row in value:
                out.write(f' {json.dumps(row)},\n')
            out.write('];\n')
    print(json.dumps({'screenedPairs':sum(source_pair(*p) for p in pairs),'groups':len(groups),
        'absorbed':sum(len(group)-1 for group in groups),'homophoneLinks':len(homophones),'status':dict(Counter(row[0] for row in rows)),
        'pendingReason':dict(Counter(row[1] for row in rows if row[0]=='待确认'))},ensure_ascii=False))

if __name__ == '__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('core',type=Path)
    cli.add_argument('groups',type=Path)
    cli.add_argument('audit',type=Path)
    cli.add_argument('site',type=Path)
    args=cli.parse_args()
    with gzip.open(args.core,'rt') as f:
        audit(json.load(f),args)

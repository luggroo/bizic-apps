#!/usr/bin/env python3
"""Synchronize dictionary sense order without changing typing frequencies or stored word IDs."""
import argparse
import gzip
import json
import re
from collections import defaultdict
from pathlib import Path

from default_ipa import RANKED, table_bytes
from tag_ipa_completions import ipa_key

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'shared/bundle/Assets'
IPA = RANKED / 'ipa-completions.tsv'


def split_gloss(value, separators):
    items, start, depth = [], 0, 0
    for index, char in enumerate(value):
        if char in '（([':
            depth += 1
        elif char in '）)]':
            depth = max(0, depth - 1)
        elif not depth and char in separators:
            items.append(value[start:index].strip())
            start = index + 1
    items.append(value[start:].strip())
    return list(dict.fromkeys(part for part in items if part))


def card(gloss):
    if len(gloss) <= 6:
        return gloss
    # Keep grammatical meaning on cards when the full gloss describes a classifier.
    if gloss.endswith('量词'):
        return '量词'
    head = re.split('[（(]', gloss)[0].strip()
    return head if 0 < len(head) <= 6 else ''


def sync(site):
    with gzip.open(site / 'prepared/core.json.gz', 'rt') as stream:
        data = json.load(stream)
    words = {w['id']: w for w in data['words']}
    aliases = data['wordAliases']
    merged = set(aliases.values())
    reviewed = {}
    for ident, w in words.items():
        glosses = split_gloss(w.get('zh', ''), ';；/／')
        if glosses and (len(glosses) > 1 or ident in merged):
            reviewed[ident] = glosses

    paths = [ASSETS / 'words.tsv', ASSETS / 'northern-words.tsv']
    tables = [path.read_text().splitlines() for path in paths]
    links = {}
    link_file = ROOT / 'tools/data/reviewed-gloss-links.tsv'
    for line in link_file.read_text().splitlines()[1:]:
        candidate, spelling, target = line.split('\t')
        links[candidate, spelling] = aliases.get(target, target)
    by_word = defaultdict(list)
    for lines in tables:
        for n, line in enumerate(lines):
            row = line.split('\t')
            if len(row) != 15 or row[8] not in {'tujia', 'phonetic', 'phrase'}:
                continue
            old_id = row[0].split('@')[0]
            ident = links.get((old_id, row[1]), aliases.get(old_id, old_id))
            if ident in reviewed:
                by_word[ident].append((lines, n, row))
    # A branch of the sexagenary cycle needs its distinguishing label even when
    # a source abbreviates its name to one character (e.g. 午 / 地支午).
    contextual = {'午': '地支午', '寅': '地支寅', '卯': '地支卯', '巳': '地支巳',
                  '辰': '地支辰', '申': '地支申', '酉': '地支酉', '戌': '地支戌',
                  '亥': '地支亥', '子': '地支子', '丑': '地支丑', '未': '地支未'}
    changed = 0
    for ident, matches in by_word.items():
        glosses = reviewed[ident]
        old = [part for _, _, row in matches for part in split_gloss(row[3], '、，,;；/／')]
        # The reverse-Chinese index reads the full gloss, including earlier lookup aliases.
        meaning = '；'.join(dict.fromkeys([*glosses, *old]))
        previous = next((row[9] for _, _, row in matches if row[9] and
                         len(split_gloss(row[9], '、，,;；/／')) == 1 and
                         split_gloss(row[3], '、，,;；/／')[:1] == glosses[:1]), '')
        if len(glosses) == 1 and previous:
            brief = previous
        else:
            brief = card(glosses[0]) or next((card(g) for g in glosses[1:] if card(g)), '')
        if glosses[0] in contextual and any('地支' in value for value in [*glosses, *old]):
            brief = contextual[glosses[0]]
        for lines, n, row in matches:
            if (row[3], row[9]) != (meaning, brief):
                row[3], row[9] = meaning, brief
                lines[n] = '\t'.join(row)
                changed += 1
    for path, lines in zip(paths, tables):
        path.write_text('\n'.join(lines) + '\n')

    # The IPA table carries readings rather than word IDs. Resolve on dialect, exact
    # reading and gloss, and keep unrelated homophones as separate suggestions.
    available = defaultdict(set)
    additions = []
    for ident, glosses in reviewed.items():
        w = words[ident]
        mask = {'北部': 1, '南部': 2}.get(w.get('dialect'))
        if not mask:
            continue
        primary = card(glosses[0]) or glosses[0]
        for ipa in w.get('_ipa', []):
            if not ipa or any(c in ipa for c in '\n\t'):
                continue
            for g in glosses:
                available[mask, ipa_key(ipa), g].add(primary)
            if len(glosses) > 1:
                additions.append((mask, ipa, primary))
    comments, result, seen = [], [], set()

    def add(mask, ipa, text):
        key = mask, ipa_key(ipa), text
        if key not in seen:
            seen.add(key)
            result.append(f'{mask}\t{ipa}\t{text}')

    for line in IPA.read_text().splitlines():
        if line.startswith('#') or not line:
            comments.append(line)
            continue
        raw, ipa, zh = line.split('\t')
        mask = int(raw)
        masks = [bit for bit in [1, 2] if mask & bit]
        labels = []
        for bit in masks:
            options = available[bit, ipa_key(ipa), zh]
            labels.append(next(iter(options)) if len(options) == 1 else zh)
        if len(set(labels)) == 1:
            add(mask, ipa, labels[0])
        else:
            for bit, label in zip(masks, labels):
                add(bit, ipa, label)
    for mask, ipa, label in additions:
        if (3, ipa_key(ipa), label) not in seen:
            add(mask, ipa, label)
    IPA.write_text('\n'.join([*comments, *result]) + '\n')
    for path in (ROOT / 'app/src/main/assets', ROOT.parent / 'site/keyboard'):
        (path / IPA.name).write_bytes(table_bytes(IPA.name))
    print(f'{len(by_word)} canonical entries, {changed} changed typing rows, {len(result)} IPA rows')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path)
    sync(parser.parse_args().site)

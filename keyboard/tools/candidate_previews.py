"""Build small, ID-addressed Android candidate previews from this dictionary revision."""
import csv
import gzip
import io
import json
from collections import defaultdict
from zlib import crc32

from ime_dictionary_index import REVIEWED_LINKS
from tag_ipa_completions import glosses, ipa_key, source_ipa_key


def preview_assets(files, dictionary):
    with gzip.open(dictionary, 'rt', encoding='utf-8') as source:
        database = json.load(source)
    entries = {row['id']: row for row in database['words']}
    aliases = database['wordAliases']
    ipa = dict(line.split('\t', 1) for line in files['handwriting-ipa.tsv'].decode().splitlines()
               if line and not line.startswith('#'))
    shards = defaultdict(dict)
    by_entry = {}
    written_forms = defaultdict(dict)
    with REVIEWED_LINKS.open(encoding='utf-8') as links:
        reviewed = {(r['candidateId'], r['spelling']): r['dictionaryId']
                    for r in csv.DictReader(links, delimiter='\t')}

    def put(key, row):
        shards[crc32(key.encode()) % 64][key] = row

    def rows(name):
        return io.StringIO(files[name].decode())

    words = csv.DictReader(rows('words.tsv'), delimiter='\t')
    northern = csv.DictReader(rows('northern-words.tsv'), delimiter='\t', fieldnames=words.fieldnames)
    for table in (words, northern):
        for item in table:
            if item['kind'] != 'tujia':
                continue
            key = item['id']
            parent = key.split('@')[0] if table is northern else key
            source = reviewed.get((parent, item['word']), parent)
            canonical = aliases.get(source, source)
            entry = entries.get(canonical)
            record = [canonical if entry else '', item['diacritic'], item['word'],
                      ipa.get(item['word'], ''), item['recommended'], item['meaning']]
            put(key, record)
            for written in {item['word'], item['diacritic']} - {''}:
                # A merged candidate has no source preference. Offer one documented
                # entry for each distinct combination that the reader can see.
                choice = tuple(record[1:])
                previous = written_forms[written].get(choice)
                if previous is None or (not previous[0] and record[0]):
                    written_forms[written][choice] = record
            if entry and (canonical not in by_entry or key == canonical):
                by_entry[canonical] = record

    # The engine merges senses with the same written form and intentionally clears
    # their prediction ID. Retain their individual records for long press.
    for written, options in written_forms.items():
        if len({record[5] for record in options.values()}) > 1:
            put('form:' + written, list(options.values()))

    # Resolve each original pitch separately so a unique source link survives display normalization.
    shortlist = defaultdict(list)
    for line in rows('ipa-completions.tsv'):
        if not line.strip() or line.startswith('#'):
            continue
        _, form, gloss = line.rstrip('\n').split('\t', 2)
        shortlist[ipa_key(form), gloss].append('ipa:' + form + ':' + gloss)
    matches = defaultdict(lambda: defaultdict(set))
    for key, entry in entries.items():
        for form in entry.get('notations', {}).get('ipa', []):
            surface = ipa_key(form['text'])
            for meaning in glosses(entry.get('zh', '')):
                for lookup in shortlist.get((surface, meaning), []):
                    matches[lookup][source_ipa_key(form['text'])].add(key)
    for lookup, readings in matches.items():
        form = lookup.split(':', 2)[1]
        options = {}
        for ids in readings.values():
            if len(ids) != 1:
                continue
            key, = ids
            record = list(by_entry.get(key, [key, '', '', '', '', entries[key].get('zh', '')]))
            record[3] = form
            options.setdefault(tuple(record[1:]), record)
        if options:
            # Preserve the first six fields for installed keyboards.
            first, *rest = options.values()
            put(lookup, first + rest)
    return {f'candidate-previews/{bucket}.json': json.dumps(shard, sort_keys=True, ensure_ascii=False,
            separators=(',', ':')).encode() for bucket, shard in shards.items()}

"""Build small, ID-addressed Android candidate previews from this dictionary revision."""
import csv
import gzip
import io
import json
from collections import defaultdict
from zlib import crc32

from ime_dictionary_index import REVIEWED_LINKS
from tag_ipa_completions import VARIETIES, glosses, ipa_key, source_ipa_key


def preview_assets(files, dictionary):
    with gzip.open(dictionary, 'rt', encoding='utf-8') as source:
        database = json.load(source)
    entries = {row['id']: row for row in database['words']}
    aliases = database['wordAliases']
    ipa = dict(line.split('\t', 1) for line in files['handwriting-ipa.tsv'].decode().splitlines()
               if line and not line.startswith('#'))
    shards = defaultdict(dict)
    by_entry = defaultdict(dict)
    core_entries = set()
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
            if entry:
                # Keep the spelling for the requested reading, not just the
                # first spelling attached to a multi-reading entry.
                surface = ipa_key(record[3])
                if surface not in by_entry[canonical] or key == canonical:
                    by_entry[canonical][surface] = record
                if table is words:
                    core_entries.add(canonical)

    # The engine merges senses with the same written form and intentionally clears
    # their prediction ID. Retain their individual records for long press.
    for written, options in written_forms.items():
        if len({record[5] for record in options.values()}) > 1:
            put('form:' + written, list(options.values()))

    # Match the displayed IPA and gloss against actual attestations. The
    # shortlist's dialect mask is also evidence: southern pitch is literal,
    # while northern pitch follows the shared Longshan display profile.
    shortlist = defaultdict(set)
    for line in rows('ipa-completions.tsv'):
        if not line.strip() or line.startswith('#'):
            continue
        mask, form, gloss = line.rstrip('\n').split('\t', 2)
        lookup = 'ipa:' + form + ':' + gloss
        for dialect, bit in VARIETIES.items():
            if int(mask) & bit:
                shortlist[dialect, source_ipa_key(form)].add((lookup, gloss))
    matches = defaultdict(set)
    for key, entry in entries.items():
        attestations = {item['id']: item for item in entry.get('attestations', [])}
        dialects = set(entry.get('dialects', []))
        for notation in entry.get('notations', {}).get('ipa', []):
            for attestation_id in notation.get('attestationIds', []):
                item = attestations[attestation_id]
                dialect = item.get('dialect')
                if dialect not in VARIETIES:
                    continue
                surface = (ipa_key if dialect == '北部' else source_ipa_key)(notation['text'])
                candidates = shortlist.get((dialect, surface))
                if not candidates:
                    continue
                meanings = glosses(item.get('zh', ''))
                if dialects == {dialect}:
                    for gloss in [entry.get('zh', ''), *entry.get('zhVariants', [])]:
                        meanings.update(glosses(gloss))
                for lookup, gloss in candidates:
                    if gloss in meanings:
                        matches[lookup].add((key, dialect))
    for lookup, readings in matches.items():
        form = lookup.split(':', 2)[1]
        options = {}
        for key, dialect in readings:
            # Only attach a northern keyboard spelling if its reading matches.
            # An entry without that spelling still has a valid dictionary link.
            record = None
            if dialect == '北部':
                record = by_entry.get(key, {}).get(ipa_key(form))
            priority = 0 if record and key in core_entries else 1 if record else 2
            record = list(record or [key, '', '', '', '', entries[key].get('zh', '')])
            record[3] = form
            if key not in options or priority < options[key][0]:
                options[key] = (priority, record)
        if options:
            # Equal sound and meaning do not identify a unique dictionary
            # article. Keep each documented ID, with core keyboard entries
            # first and all other links accessible in the existing preview UI.
            first, *rest = [record for _, record in sorted(
                options.values(), key=lambda option: (option[0], option[1][0]))]
            # Preserve the first six fields for installed keyboards.
            put(lookup, first + rest)
    return {f'candidate-previews/{bucket}.json': json.dumps(shard, sort_keys=True, ensure_ascii=False,
            separators=(',', ':')).encode() for bucket, shard in shards.items()}

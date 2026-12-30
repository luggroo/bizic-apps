"""Exclude research-only witnesses from the staged Apps payload."""
import gzip
import json
from pathlib import Path

PREFIX = 'zhang-jun-2006-n-'


def excluded(value):
    return isinstance(value, str) and value.startswith(PREFIX)


def filter_dictionary_data(data):
    words = data['words']
    # These witnesses must be separate records before Apps applies merge groups.
    # Stop rather than discard another source if the upstream schema changes.
    for word in words:
        flags = [excluded(a.get('id')) for a in word.get('attestations', [])]
        if any(flags) and (not excluded(word['id']) or not all(flags)):
            raise ValueError('Mixed research-only witness: ' + word['id'])
        if excluded(word['id']) and not all(flags):
            raise ValueError('Unexpected witness in ' + word['id'])
    data['words'] = [w for w in words if not excluded(w['id'])]
    data['wordAliases'] = {k: v for k, v in data.get('wordAliases', {}).items()
                           if not excluded(k) and not excluded(v)}
    for key, groups in data.get('sourceMergeGroups', {}).items():
        data['sourceMergeGroups'][key] = [kept for group in groups
                                         if len(kept := [i for i in group if not excluded(i)]) > 1]
    data['editorialNotesByWordId'] = {k: v for k, v in data.get('editorialNotesByWordId', {}).items()
                                      if not excluded(k)}
    return data


def filter_dictionary(root):
    path = root / 'dictionary.json'
    data = filter_dictionary_data(json.loads(path.read_text(encoding='utf8')))
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf8')
    path.write_bytes(encoded)
    (root / 'dictionary.json.gz').write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))

    # Historical comparison links and PNT witness IDs refer to the same records.
    history = root / 'history-word-links.js'
    text = history.read_text(encoding='utf8')
    marker = 'window.HISTORY_WORD_LINKS='
    start = text.index(marker) + len(marker)
    obj = json.loads(text[start:].strip().removesuffix(';'))
    for locations in obj.values():
        for location in list(locations):
            locations[location] = [row for row in locations[location] if not excluded(row[0])]
            if not locations[location]:
                del locations[location]
    history.write_text(text[:start] + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')

    pnt = root / 'pnt-data.js'
    text = pnt.read_text(encoding='utf8')
    marker = 'window.PNT_2207='
    start = text.index(marker) + len(marker)
    obj = json.loads(text[start:].strip().removesuffix(';'))
    for entry in obj['entries']:
        for location in list(entry.get('witnesses', {})):
            ids = [i for i in entry['witnesses'][location] if not excluded(i)]
            if ids:
                entry['witnesses'][location] = ids
            else:
                del entry['witnesses'][location]
    pnt.write_text(text[:start] + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')

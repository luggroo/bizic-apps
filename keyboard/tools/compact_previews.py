"""Losslessly compact bundled APK candidate previews against their exact native index.

The separately signed language-data archive keeps its existing JSON schema. A
bundled preview may refer to the immutable BZI in that same APK, but only when
the actual native lookup supplies all four original visible fields exactly.
Canonical article IDs and IPA are always retained from the preview itself.
"""
import json
import os
import re
import struct
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHARDS = re.compile(r'candidate-previews/[0-9]+\.json')


def build_lookup(path):
    """Build the host index compiler and native preview lookup executable."""
    src = ROOT / 'shared/src'
    subprocess.run([os.environ.get('CXX', 'g++'), '-std=c++17', '-O2', '-DBIZIC_PACKED=1',
                    '-DBIZIC_INDEX_BUILDER=1', '-I', src, src / 'lexicon.cpp',
                    ROOT / 'experiment/memory/compile.cpp', '-o', path], check=True)


def native_fields(image, ids, *, lookup=None):
    """Read [diacritic, word, recommended Han, meaning] from the BZI.

    Missing IDs are absent from the result; errors in the index or protocol
    fail the build rather than silently guessing which fields can be removed.
    """
    ids = sorted(set(ids))
    if not ids:
        return {}
    if any(not isinstance(key, str) or not key or '\n' in key or '\r' in key or '\0' in key for key in ids):
        raise ValueError('Invalid native preview ID')
    if lookup is None:
        with tempfile.TemporaryDirectory() as work:
            executable = Path(work) / 'compile'
            build_lookup(executable)
            return native_fields(image, ids, lookup=executable)
    data = subprocess.run([lookup, '--preview-fields', image], check=True,
                          input=('\n'.join(ids) + '\n').encode(), stdout=subprocess.PIPE).stdout
    fields, at = {}, 0
    for key in ids:
        if at >= len(data) or data[at] not in (0, 1):
            raise ValueError('Invalid native preview lookup response')
        present = data[at]
        at += 1
        if not present:
            continue
        record = []
        for _ in range(4):
            if at + 4 > len(data):
                raise ValueError('Truncated native preview length')
            size, = struct.unpack_from('<I', data, at)
            at += 4
            if at + size > len(data):
                raise ValueError('Truncated native preview value')
            record.append(data[at:at + size].decode('utf-8'))
            at += size
        fields[key] = tuple(record)
    if at != len(data):
        raise ValueError('Unexpected native preview lookup records')
    return fields


def _objects(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('Repeated preview JSON key')
        result[key] = value
    return result


def _shards(files):
    result = {}
    for name, data in files.items():
        if SHARDS.fullmatch(name):
            value = json.loads(data, object_pairs_hook=_objects)
            if not isinstance(value, dict):
                raise ValueError('Invalid preview shard')
            result[name] = value
    return result


def _dump(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()


def _is_strings(value, size):
    return isinstance(value, list) and len(value) == size and all(isinstance(x, str) for x in value)


def _check_six(value):
    if not _is_strings(value, 6):
        raise ValueError('Invalid six-field preview')
    return value


def _group(key):
    return key.startswith(('form:', 'ipa:'))


def _old_options(key, value):
    if not isinstance(value, list):
        raise ValueError('Invalid legacy preview group')
    if key.startswith('ipa:'):
        options = [value[:6], *value[6:]]
    else:
        options = value
    if not options:
        raise ValueError('Empty preview group')
    return [_check_six(option) for option in options]


def _visible(record):
    return tuple(record[i] for i in (1, 2, 4, 5))


def preview_ids(files):
    """Return explicit native IDs needed to compact or restore these shards."""
    ids = set()
    for shard in _shards(files).values():
        for key, value in shard.items():
            if not _group(key):
                ids.add(key)
            elif isinstance(value, dict):
                if set(value) != {'v2'} or not isinstance(value['v2'], list):
                    raise ValueError('Invalid compact preview group')
                for record in value['v2']:
                    if _is_strings(record, 3):
                        ids.add(record[0])
    return ids


def compact_with_fields(files, fields):
    """Return a new mapping, rewriting only legacy candidate-preview shards.

    Every compact option has an exact matching native lookup. The donor ID is
    deterministic (lexicographically first eligible ID with the same four
    fields), including for ambiguous multi-sense and IPA options. No runtime
    read of another preview shard is needed.
    """
    shards = _shards(files)
    donors = {}
    for key, value in sorted((key, value) for shard in shards.values()
                             for key, value in shard.items() if not _group(key)):
        visible = _visible(_check_six(value))
        if key in fields and tuple(fields[key]) == visible:
            donors.setdefault(visible, key)

    result = dict(files)
    for name, shard in shards.items():
        output = {}
        for key, value in shard.items():
            if not _group(key):
                record = _check_six(value)
                if key in fields and tuple(fields[key]) == _visible(record):
                    output[key] = [record[0], record[3]]
                else:
                    output[key] = record
                continue
            options = _old_options(key, value)
            compact = []
            matched = False
            for record in options:
                donor = donors.get(_visible(record))
                if donor is None:
                    compact.append(record)
                else:
                    matched = True
                    compact.append([donor, record[0], record[3]])
            output[key] = {'v2': compact} if matched else value
        result[name] = _dump(output)

    # Guard the protocol at build time, including array ordering and every
    # canonical link, reading, and sense. The reader restores old array shape.
    restored = _shards(restore_previews(result, fields))
    if restored != shards:
        raise ValueError('Compact preview round-trip is not exact')
    return result


def compact_previews(files, image, *, lookup=None):
    """Compact the APK-only preview members using their actual packed BZI."""
    return compact_with_fields(files, native_fields(image, preview_ids(files), lookup=lookup))


def restore_previews(files, fields):
    """Restore legacy JSON shapes exactly, rejecting unresolved references."""
    def resolve(native_id, canonical, ipa):
        if native_id not in fields or len(fields[native_id]) != 4:
            raise ValueError(f'Missing native preview fields: {native_id}')
        diacritic, word, han, meaning = fields[native_id]
        return [canonical, diacritic, word, ipa, han, meaning]

    result = dict(files)
    for name, shard in _shards(files).items():
        output = {}
        for key, value in shard.items():
            if not _group(key):
                output[key] = resolve(key, *value) if _is_strings(value, 2) else _check_six(value)
            elif isinstance(value, dict):
                if set(value) != {'v2'} or not isinstance(value['v2'], list) or not value['v2']:
                    raise ValueError('Invalid compact preview group')
                records = [resolve(*item) if _is_strings(item, 3) else _check_six(item)
                           for item in value['v2']]
                if key.startswith('ipa:'):
                    output[key] = records[0] + records[1:]
                else:
                    output[key] = records
            else:
                _old_options(key, value)
                output[key] = value
        result[name] = _dump(output)
    return result

"""Build one optional, byte-exact patch from the previous published ZIP."""
import hashlib
from pathlib import Path
import struct
import sys
from zipfile import BadZipFile, ZipFile


def payloads(path, data):
    # The exporter uses ordinary, unencrypted ZIPs. Keep every header and the
    # central directory verbatim, so Android never has to reproduce zlib output.
    with ZipFile(path) as archive:
        for item in archive.infolist():
            name, extra = struct.unpack_from('<HH', data, item.header_offset + 26)
            start = item.header_offset + 30 + name + extra
            block = memoryview(data)[start:start + item.compress_size]
            yield hashlib.sha256(block).digest(), start, len(block)


def build(previous, target):
    patch = target.with_suffix('.delta')
    patch.unlink(missing_ok=True)
    if not previous.exists():
        return
    try:
        with ZipFile(previous) as old:
            if old.getinfo('version').file_size > 10:
                raise ValueError('Invalid base version')
            base = int(old.read('version'))
        source = previous.read_bytes()
        offsets = {digest: start for digest, start, size in payloads(previous, source) if size > 16}
    except (BadZipFile, KeyError, ValueError, struct.error) as error:
        print(f'::warning::Ignoring invalid base {previous.name}: {error}')
        return
    with ZipFile(target) as new:
        if not 0 < base < int(new.read('version')):
            return
    result = target.read_bytes()
    # Big-endian base revision, then (source offset, length). Offset -1
    # means the next length bytes are literal. No paths or decompression.
    delta = bytearray(struct.pack('>i', base))
    cursor = 0
    for digest, start, size in payloads(target, result):
        if digest not in offsets:
            continue
        if start > cursor:
            delta.extend(struct.pack('>ii', -1, start - cursor))
            delta.extend(result[cursor:start])
        delta.extend(struct.pack('>ii', offsets[digest], size))
        cursor = start + size
    if cursor < len(result):
        delta.extend(struct.pack('>ii', -1, len(result) - cursor))
        delta.extend(result[cursor:])
    print(f'{target.name} from {base}: {len(delta):,} / {len(result):,} bytes')
    patch.write_bytes(delta)


if __name__ == '__main__':
    for archive in sorted(Path(sys.argv[2]).glob('data-v1-*.zip')):
        build(Path(sys.argv[1]) / archive.name, archive)

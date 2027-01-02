"""Build a v1 native index and compact only the previews bundled in an APK."""
import hashlib, subprocess, sys, tempfile, zipfile
from pathlib import Path

from compact_previews import SHARDS, build_lookup, compact_previews

out = Path(sys.argv[1])
inputs = ['words', 'northern-words', 'ngrams', 'syllable_bigrams', 'syllable_senses', 'gloss-pinyin']
image = out / 'lexicon.bzi'
with tempfile.TemporaryDirectory() as work:
    compiler = Path(work) / 'compile'
    build_lookup(compiler)
    bundle = out / 'content-v1.zip'
    tables = out
    names = {n + '.tsv' for n in inputs + ['handwriting-readings']}
    if bundle.exists():
        # Extract just the compiler inputs. Do not change the original signed
        # language-data format or compact against any image other than this APK's.
        tables = Path(work)
        with zipfile.ZipFile(bundle) as original:
            for entry in original.infolist():
                if entry.filename in names:
                    (tables / entry.filename).write_bytes(original.read(entry))

    hand = tables / 'handwriting-readings.tsv'
    subprocess.run([compiler, tables, image, *([hand] if hand.exists() else [])], check=True)
    if bundle.exists():
        from content_archive import offsets
        with zipfile.ZipFile(bundle) as original, zipfile.ZipFile(out / 'repacked.tmp', 'w') as smaller:
            previews = {entry.filename: original.read(entry) for entry in original.infolist()
                        if SHARDS.fullmatch(entry.filename)}
            compact = compact_previews(previews, image, lookup=compiler)
            for entry in original.infolist():
                name = entry.filename
                if name in names:
                    continue
                smaller.writestr(entry, compact[name] if name in compact else original.read(entry))
            (out / 'content-v1.idx').write_bytes(offsets(smaller))
        (out / 'repacked.tmp').replace(bundle)
    else:
        previews = {path.relative_to(out).as_posix(): path.read_bytes()
                    for path in (out / 'candidate-previews').glob('*.json')
                    if SHARDS.fullmatch(path.relative_to(out).as_posix())}
        for name, data in compact_previews(previews, image, lookup=compiler).items():
            (out / name).write_bytes(data)
    for name in inputs:
        (tables / (name + '.tsv')).unlink()
    hand.unlink(missing_ok=True)

# The APK contains the v1 image and its expected size and SHA-256. The
# on-device installer verifies the streamed bytes before atomic publication.
digest = hashlib.sha256()
with image.open('rb') as stream:
    for data in iter(lambda: stream.read(64 * 1024), b''):
        digest.update(data)
(out / 'lexicon.bzi.sha256').write_text(f'{image.stat().st_size}\t{digest.hexdigest()}\n', encoding='ascii')

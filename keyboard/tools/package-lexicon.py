"""Build the same v1 image as the native Rime adapter from filtered APK inputs."""
import hashlib, os, subprocess, sys, tempfile, zipfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / 'shared/src'
out = Path(sys.argv[1])
inputs = ['words', 'northern-words', 'ngrams', 'syllable_bigrams', 'syllable_senses', 'gloss-pinyin']
with tempfile.TemporaryDirectory() as work:
    compiler = Path(work) / 'compile'
    subprocess.run([os.environ.get('CXX', 'g++'), '-std=c++17', '-O2', '-DBIZIC_PACKED=1',
                    '-DBIZIC_INDEX_BUILDER=1', '-I', src, src / 'lexicon.cpp',
                    root / 'experiment/memory/compile.cpp', '-o', compiler], check=True)
    bundle = out / 'content-v1.zip'
    tables = out
    if bundle.exists():
        # Rewrite the APK member only. Signed data-v1 updates remain unchanged.
        tables = Path(work)
        from content_archive import offsets
        names = {n + '.tsv' for n in inputs + ['handwriting-readings']}
        with zipfile.ZipFile(bundle) as original, zipfile.ZipFile(out / 'repacked.tmp', 'w') as smaller:
            for entry in original.infolist():
                if entry.filename in names:
                    (tables / entry.filename).write_bytes(original.read(entry))
                else:
                    smaller.writestr(entry, original.read(entry))
            (out / 'content-v1.idx').write_bytes(offsets(smaller))
        (out / 'repacked.tmp').replace(bundle)
    hand = tables / 'handwriting-readings.tsv'
    subprocess.run([compiler, tables, out / 'lexicon.bzi', *([hand] if hand.exists() else [])], check=True)
    for name in inputs:
        (tables / (name + '.tsv')).unlink()
    hand.unlink(missing_ok=True)

# The APK contains the v1 image and its expected size and SHA-256. The
# on-device installer verifies the streamed bytes before atomic publication.
image = out / 'lexicon.bzi'
digest = hashlib.sha256()
with image.open('rb') as stream:
    for data in iter(lambda: stream.read(64 * 1024), b''):
        digest.update(data)
(out / 'lexicon.bzi.sha256').write_text(f'{image.stat().st_size}\t{digest.hexdigest()}\n', encoding='ascii')

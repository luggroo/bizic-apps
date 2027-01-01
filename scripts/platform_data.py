"""Prepare the reviewed Pages data in an independent output tree."""
import gzip
import json
from pathlib import Path
import shutil
import subprocess
import sys

from filter_app_dictionary import filter_dictionary
from web_engine import replace_wasm

REPO = Path(__file__).resolve().parents[1]
SITE = REPO / 'site'
SCRIPTS = REPO / 'scripts'


def run(*args):
    subprocess.run(args, cwd=REPO, check=True)


LOCK = json.loads((REPO / 'dictionary.lock.json').read_text(encoding='utf8'))


def asset_files():
    extras = LOCK.get('assets', {})
    return [name for group in extras.get('inputs', []) for name in group['files']] + list(
        extras.get('views', {})) + list(extras.get('pdfJson', {}))


def source_files(*folders):
    tracked = subprocess.check_output(['git', 'ls-files', '-z', *folders], cwd=REPO)
    names = set(filter(None, tracked.decode().split('\0')))
    prefixes = tuple(folder + '/' for folder in folders)
    names.update(p for p in LOCK['files'] + asset_files() if p.startswith(prefixes))
    return sorted(names)


def stage_sources(root):
    # A working checkout can also contain the generated multi-thousand-page SEO tree.
    # Start from tracked Pages inputs, not from the contents of a previous build.
    for name in source_files('site'):
        source = REPO / name
        destination = root / source.relative_to(SITE)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)

def prepare_data(root, font_archive=None, offline=False):
    for archive in root.rglob('*.gz'):
        if offline and archive.name not in ('data.json.gz', 'dictionary.json.gz'):
            continue
        original = gzip.decompress(archive.read_bytes())
        if archive.relative_to(root).as_posix() == 'keyboard/engine-data.js.gz':
            # Replace code only, keeping every locked linguistic field byte-for-byte.
            assembled = replace_wasm(original, (REPO / 'web-engine/core.wasm').read_bytes())
            if assembled != original:
                archive.write_bytes(gzip.compress(assembled, compresslevel=9, mtime=0))
            original = assembled
        archive.with_suffix('').write_bytes(original)
    filter_dictionary(root)
    font_args = ['--archive', str(font_archive.resolve())] if font_archive else []
    run(sys.executable, SCRIPTS / 'prepare-webfonts.py', root, *font_args)
    run(sys.executable, SCRIPTS / 'apply-gloss-reviews.py', root)
    for script in ('refresh-brassett-ipa', 'normalize-ipa-data', 'prepare-search-data'):
        flags = ['--offline-reader'] if offline and script == 'prepare-search-data' else []
        run('node', SCRIPTS / (script + '.cjs'), root, *flags)

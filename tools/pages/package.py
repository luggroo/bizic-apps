"""Add the optional statistics UI to a disposable copy of the finished website."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil


def package(source, target):
    if source.resolve() in target.resolve().parents:
        raise ValueError("Use a separate staging directory")
    shutil.copytree(source, target)
    script = Path(__file__).with_name('statistics.js').read_bytes()
    name = 'site-statistics-' + hashlib.sha256(script).hexdigest()[:12] + '.js'
    tag = f'<script defer src="/{name}"></script>'
    count = 0
    for page in target.rglob('*.html'):
        text = page.read_text(encoding='utf-8')
        # Leave ownership proofs, fragments and redirects alone.
        if '</body>' not in text or re.search(r'<meta\b[^>]*http-equiv=["\x27]?refresh', text, re.I):
            continue
        if 'site-statistics-' in text or 'googletagmanager.com/' in text:
            raise ValueError(f'Unexpected existing tag in {page}')
        before, after = text.rsplit('</body>', 1)
        page.write_text(before + tag + '</body>' + after, encoding='utf-8')
        count += 1
    (target / name).write_bytes(script)
    # Give the tag a real, constant URL without the parent page's query or fragment.
    (target / 'statistics-frame.html').write_text(
        '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">'
        '<meta name="referrer" content="no-referrer"><title>Bizic</title>', encoding='utf-8')
    print(f'Staged opt-in statistics for {count} pages')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    package(args.source, args.target)

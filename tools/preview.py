"""Apply only to a disposable, fully built tree after production SEO tests."""
import hashlib
from pathlib import Path
import re
import argparse
import shutil

PREFIX = '/bizic-apps'


def prepare(root):
    if (root / 'CNAME').exists() or not (root / 'prepared/core.json.gz').is_file():
        raise ValueError('Expected a complete site without a custom domain')
    marker = '<meta name="robots" content="noindex,nofollow,noarchive">'
    hashes = {}
    for name in ('app.js', 'translation-guide.js', 'translation-runs-language.js'):
        path = root / name
        text = re.sub(r"""(["'])/translation""", r'\1' + PREFIX + '/translation', path.read_text(encoding='utf8'))
        path.write_text(text, encoding='utf8')
        hashes[name] = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
    for page in root.rglob('*.html'):
        html = page.read_text(encoding='utf8')
        if marker in html:
            continue
        # Some generated text pages omit the optional head element.
        head = re.search(r'<head\b[^>]*>|<html\b[^>]*>', html, re.I)
        if head:
            pos = head.end()
            explicit = re.search(r'<head\b[^>]*>', html, re.I)
            if explicit:
                pos = explicit.end()
            html = html[:pos] + marker + html[pos:]
        else:
            html = marker + html
        html = re.sub(r"""(\b(?:href|src|action)=["'])/(?!/)""", r'\1' + PREFIX + '/', html)
        if 'translation' in html:
            for name, digest in hashes.items():
                html = re.sub(r'(?<![\w/-])' + re.escape(name) + r'\?v=[\w.-]+', name + '?v=' + digest, html)
        page.write_text(html, encoding='utf8')
    (root / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    (root / '.nojekyll').touch()


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('site', type=Path)
    cli.add_argument('--copy', action='store_true', help='Keep build/web unchanged')
    args = cli.parse_args()
    target = args.site
    if args.copy:
        target = Path('build/preview/bizic-apps')
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(args.site, target)
    prepare(target)

"""Reject preview artifacts without changing intentional per-page indexing rules."""
from pathlib import Path
import re
import sys

root = Path(sys.argv[1])
if (root / 'CNAME').exists():
    sys.exit('Manage the custom domain in the Pages settings')
for name, url in [('index.html', 'https://www.tujia.biz/'), ('en/index.html', 'https://www.tujia.biz/en/')]:
    home = (root / name).read_text(encoding='utf8')
    if f'<link rel="canonical" href="{url}">' not in home or 'noindex' in home.lower():
        sys.exit(f'Unexpected production SEO metadata in {name}')
verification = 'google84a8104b434e4b7d.html'
if (root / verification).read_text().strip() != f'google-site-verification: {verification}':
    sys.exit('Missing Google site verification')
if not re.search(r'(?im)^User-agent: Googlebot\s+Allow: /$', (root / 'robots.txt').read_text()):
    sys.exit('Googlebot is not allowed')
scripts = ['app.js', 'translation-guide.js', 'translation-runs-language.js']
for page in [*root.rglob('*.html'), *(root / name for name in scripts)]:
    text = page.read_bytes()
    if b'noindex,nofollow,noarchive' in text or re.search(rb"""["']/bizic-apps/""", text):
        sys.exit(f'Preview markup or project path in {page}')
print('Production root, verification file and indexing checks passed')

"""Validate the published sitemap graph against actual HTML, without a browser."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, urljoin, unquote
import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'site')
ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = None
        self.noindex = False
        self.refresh = False
        self.alternates = {}
        self.links = []
        self.base = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag == 'link' and attrs.get('rel') == 'alternate' and attrs.get('hreflang'):
            self.alternates[attrs['hreflang']] = attrs.get('href')
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])
        if tag == 'base' and attrs.get('href'):
            self.base = attrs['href']
        if tag == 'meta' and attrs.get('http-equiv', '').lower() == 'refresh':
            self.refresh = True
        if tag == 'meta' and attrs.get('name') in ('robots', 'googlebot'):
            self.noindex |= 'noindex' in attrs.get('content', '').lower()


def local_path(url):
    parsed = urlsplit(url)
    assert parsed.scheme == 'https' and parsed.netloc == 'www.tujia.biz', url
    assert not parsed.query and not parsed.fragment, url
    name = unquote(parsed.path).lstrip('/')
    if not name or name.endswith('/'):
        name += 'index.html'
    file = root / name
    assert file.is_file(), (url, file)
    return file


def metadata(page):
    parser = Metadata()
    parser.feed(page.read_text(encoding='utf8'))
    return parser


def read_urlset(file):
    xml = ET.parse(file).getroot()
    assert xml.tag == ns + 'urlset'
    assert 0 < len(xml) <= 50000
    assert file.stat().st_size < 50_000_000
    urls = []
    for item in xml:
        url = item.findtext(ns + 'loc')
        page = local_path(url)
        assert page.suffix == '.html'
        parser = metadata(page)
        assert parser.canonical == url, (url, parser.canonical)
        assert not parser.noindex and not parser.refresh, url
        assert not urlsplit(url).path.startswith('/demo/'), url
        assert item.find(ns + 'lastmod') is None, 'Do not claim a build time as a content update'
        urls.append(url)
    return urls


primary_urls = read_urlset(root / 'sitemap.xml')
expected_primary = {'https://www.tujia.biz/', 'https://www.tujia.biz/translation.html', 'https://www.tujia.biz/en/',
                    'https://www.tujia.biz/text/all/north.html', 'https://www.tujia.biz/text/all/south.html',
                    'https://www.tujia.biz/keyboard/', 'https://www.tujia.biz/translation-en.html'}
for tab in ['words','knowledge','grammar','notation','history','corpus','mobile']:
    expected_primary.update(['https://www.tujia.biz/'+tab+'.html', 'https://www.tujia.biz/en/'+tab+'.html'])
assert len(primary_urls) == len(set(primary_urls))
assert set(primary_urls) == expected_primary

index = ET.parse(root / 'sitemap-index.xml').getroot()
assert index.tag == ns + 'sitemapindex'
children = [node.findtext(ns + 'loc') for node in index]
assert len(children) == len(set(children)) and len(children) >= 5
urls = []
sizes = {}
for child in children:
    file = local_path(child)
    child_urls = read_urlset(file)
    sizes[file.name] = len(child_urls)
    urls.extend(child_urls)

assert len(urls) == len(set(urls))
assert set(primary_urls) <= set(urls)
assert {'https://www.tujia.biz/', 'https://www.tujia.biz/en/', 'https://www.tujia.biz/translation.html',
        'https://www.tujia.biz/text/', 'https://www.tujia.biz/text/all/north.html',
        'https://www.tujia.biz/text/all/south.html'} <= set(urls)
actual_entries = {local_path(u).name for u in urls if '/text/entry/' in u}
assert actual_entries == {p.name for p in (root / 'text/entry').glob('*.html')}
actual_queries = {local_path(u).name for u in urls if '/text/lookup/zh/' in u}
assert actual_queries == {p.name for p in (root / 'text/lookup/zh').glob('*.html')}
assert any('%E5%90%83.html' in u for u in urls), 'Chinese paths must round-trip through URL encoding'
assert not any('/initial/zh/' in u or '/guides/' in u or 'google84a8104b434e4b7d' in u for u in urls)
assert not any(re.search(r'/text/(?:corpus|source/[^/]+|browse/[^/]+)/\d+\.html$', u) for u in urls), 'Browse pagination is not a separate content target'
assert 'Sitemap: https://www.tujia.biz/sitemap.xml' in (root / 'robots.txt').read_text()


# Check crawlable links and language targets on every primary page against the
# actual deployment tree, not against the source checkout (routes are generated).
for url in primary_urls:
    current = metadata(local_path(url))
    for lang, target in current.alternates.items():
        target_page = metadata(local_path(target))
        assert target_page.canonical == target and not target_page.noindex, (url, lang, target)
        assert target_page.alternates.get(lang) == target, (url, lang, target)
        assert url in target_page.alternates.values(), (url, target, 'missing reciprocal hreflang')
    base = urljoin(url, current.base or '')
    for href in current.links:
        target = urlsplit(urljoin(base, href))
        if target.scheme not in ('http', 'https') or target.netloc not in ('tujia.biz', 'www.tujia.biz'):
            continue
        path_url = 'https://www.tujia.biz' + target.path
        assert local_path(path_url).is_file(), (url, href)
for demo in (root / 'demo').rglob('*.html'):
    assert metadata(demo).noindex, (demo, 'demo must remain noindex')

# Metadata normalization also covers imported HTML with different attribute order.
from importlib.util import spec_from_file_location, module_from_spec
spec = spec_from_file_location('normalize_seo', Path(__file__).with_name('normalize-sitemap-seo.py'))
module = module_from_spec(spec)
spec.loader.exec_module(module)
sample = """<link href="https://tujia.biz/translation-en.html" rel="canonical"/>
<link hreflang="en" rel="alternate" href='https://tujia.biz/translation-en.html'>
<meta property="og:url" content="https://tujia.biz/translation-en.html">
<meta name="robots" content="noindex"><a href="https://tujia.biz/#words">words</a>"""
normalized = module.normalize(sample)
assert normalized.count('https://www.tujia.biz/') == 3
assert '<meta name="robots" content="noindex"><a href="https://tujia.biz/#words">' in normalized
assert module.normalize(normalized) == normalized

# Exercise both protocol limits independently of the current dictionary size.
script = str(Path(__file__).with_name('build-sitemaps.cjs').resolve())
subprocess.run(['node', '-e', """
const assert=require('node:assert/strict');
const {chunkUrls}=require(process.argv[1]);
const urls=['https://www.tujia.biz/a','https://www.tujia.biz/b','https://www.tujia.biz/c'];
assert.equal(chunkUrls(urls,2).length,2);
const bytes=Buffer.byteLength(chunkUrls(urls.slice(0,1))[0]);
assert.equal(chunkUrls(urls,100,bytes).length,3);
assert.throws(()=>chunkUrls(urls,100,bytes-1));
assert(chunkUrls(["https://www.tujia.biz/吃&喝's.html"])[0].includes('&amp;'));
""", script], check=True)

print(json.dumps({'result': 'PASS', 'primary_urls': len(primary_urls), 'urls': len(urls), 'groups': sizes,
                  'checks': 'XML, final-host canonical URLs, existing HTML, primary internal links, reciprocal hreflang, demo noindex, encoding, coverage and size limits'}))

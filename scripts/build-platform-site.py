"""Prepare data or publishable web assets using the shared production pipeline."""
import argparse
import hashlib
from pathlib import Path
import re
import tempfile
import shutil

from platform_data import REPO, SITE, SCRIPTS, prepare_data, run, stage_sources


def mobile_home(html):
    """Use the app's search and tile layout with the complete website navigation."""
    nav = re.search(r'<nav\b[^>]*>(.*?)</nav>', html, re.S)[1]
    tiles = []
    for tag, attrs, icon, caption in re.findall(
            r'<(button|a) ([^>]+)>(<svg.*?</svg>)\s*<span>(.*?)</span></\1>', nav, re.S):
        view = re.search(r'data-view="([^"]+)"', attrs)
        if view and view[1] == 'home':
            continue
        if view:
            caption = f'<small class="tujia-ui" data-ui-tujia="{view[1]}" lang="tji"></small>{caption}'
        tiles.append(f'<{tag} {attrs}><i class="academy-tile-icon">{icon}</i><span>{caption}</span></{tag}>')
    if len(tiles) != nav.count('class="nav-icon"') - 1:
        raise ValueError('Incomplete mobile home navigation')
    form = re.search(r'<form class="searchbar" id="search-form">(.*?)</form>', html, re.S)
    controls = (REPO / 'offline/home-controls.html').read_text()
    controls = controls.replace('{{form_id}}', 'search-form').replace('{{field_class}}', ' searchbar')
    controls = controls.replace('{{input_attributes}}', 'aria-label="搜索" placeholder="词形、汉语或英语"')
    controls = controls.replace('[[query]]', '搜索')
    controls = controls.replace('{{destinations}}', ''.join(tiles)).replace('[[scope]]', '搜索范围')
    for token, name, key in [('words_search', '逻词典', 'searchDictionary'), ('global_search', '逻全站', 'searchAll')]:
        controls = controls.replace('[[' + token + ']]', f'<small class="tujia-ui" lang="tji" data-ui-tujia="{key}"></small>{name}')
    return html.replace(form[0], controls, 1)


def web_reader(root):
    """Add presentation assets only to Pages, after preparing the shared data."""
    sheet = root / 'desktop/theme.css'
    css = sheet.read_text().replace('/* home-controls */', (REPO / 'offline/home-controls.css').read_text())
    # Keep explanatory comments in the source rather than the Pages payload.
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    sheet.write_text(re.sub(r'([{};])\s+', r'\1', css.strip()))
    for module in ('navigation.js', 'reader.js'):
        script = sheet.parent / module
        lines = (line.strip() for line in script.read_text().splitlines())
        script.write_text('\n'.join(line for line in lines if line and not line.startswith('//')))
    for page in (root / 'index.html', root / 'entry/index.html',
                 root / 'keyboard/index.html', *root.glob('translation*.html'),
                 *(root / 'translation-runs').glob('*.html')):
        html = page.read_text()
        # The main shell and shared entry both have a site-root base URL.
        prefix = '../' if page.parent.name in ('keyboard', 'translation-runs') else ''
        if 'desktop/theme.css' in html:
            continue
        if page == root / 'index.html':
            html = mobile_home(html)
        elif page.name in ('translation.html', 'translation-en.html'):
            # The translation guides are pinned inputs. Adapt only the web navigation.
            label = 'Language reference' if page.name == 'translation-en.html' else '语言知识'
            icon = re.search(r'<button data-view="knowledge">(<svg.*?</svg>)',
                             (root / 'index.html').read_text())[1]
            spelling = re.search(r'"knowledge":"([^"]+)"', (root / 'ui-language.js').read_text())[1]
            html = re.sub(r'(<a class="nav-entry" href="[^"]+)#grammar">.*?</a>',
                          lambda m: m[1] + '#knowledge">' + icon +
                          '<span class="bilingual-label"><span class="ui-secondary">'
                          f'<span data-zh="语言知识" data-en="Language reference">{label}</span></span>'
                          f'<small class="tujia-ui" lang="tji">{spelling}</small></span></a>', html)
            html = re.sub(r'<a class="nav-entry" href="[^"]+#(?:notation|history)">.*?</a>', '', html)
        html = re.sub(r'<p class="site-disclosure">.*?</p>', '', html, flags=re.S)
        style = f'<link rel="stylesheet" media="screen" href="{prefix}desktop/theme.css">'
        if page in (root / 'index.html', root / 'translation.html', root / 'translation-en.html'):
            style += '<script defer src="desktop/navigation.js"></script>'
        if page in (root / 'index.html', root / 'entry/index.html'):
            style += '<script defer src="desktop/reader.js"></script>'
        page.write_text(html.replace('</head>', style + '</head>', 1))


def finish(root):
    web_reader(root)
    # Fetch streams report decoded bytes, even when Pages sends gzip.
    keyboard = root / 'keyboard'
    engine = keyboard / 'engine-data.js'
    frame = keyboard / 'index.html'
    html = re.sub(r'data-bytes="[0-9]+"', f'data-bytes="{engine.stat().st_size}"', frame.read_text())
    engine_version = hashlib.sha256(engine.read_bytes()).hexdigest()[:16]
    html = re.sub(r'data-src="engine-data\.js(?:\?[^"]*)?"',
                  f'data-src="engine-data.js?v={engine_version}"', html)
    frame.write_text(html)
    page = root / 'index.html'
    def version(match):
        name = match.group(2)
        digest = hashlib.sha256((root / name).read_bytes()).hexdigest()[:16]
        return match.group(1) + name + '?v=' + digest + '"'
    for page in (page, root / 'entry/index.html'):
        page.write_text(re.sub(r'(src="|href=")([^"?]+\.(?:js|css))(?:\?[^" ]*)?"', version, page.read_text()))
    for name in ('build-localized-home', 'build-tab-pages'):
        run('node', SCRIPTS / (name + '.cjs'), root)
    # Imported translation HTML is pinned in the Translator repository. Normalize
    # its SEO metadata (and any older templates) before building the sitemaps.
    run('python3', SCRIPTS / 'normalize-sitemap-seo.py', root)
    run('node', SCRIPTS / 'build-sitemaps.cjs', root)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument('--data-only', action='store_true')
    mode.add_argument('--finish-in-place', action='store_true', help='Finish a prepared Pages checkout')
    cli.add_argument('--in-place', action='store_true', help='Prepare the disposable Pages checkout')
    cli.add_argument('--font-archive', type=Path)
    args = cli.parse_args()
    if args.finish_in_place:
        finish(SITE)
    elif args.in_place:
        prepare_data(SITE, args.font_archive)
        if not args.data_only:
            finish(SITE)
    else:
        build = REPO / 'build'
        build.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=build) as tmp:
            stage = Path(tmp) / 'site'
            stage_sources(stage)
            prepare_data(stage, args.font_archive)
            if not args.data_only:
                finish(stage)
            dest = build / ('data' if args.data_only else 'web')
            if dest.exists():
                shutil.rmtree(dest)
            stage.rename(dest)

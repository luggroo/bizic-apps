"""Align SEO URLs with the production Pages hostname, including locked HTML assets."""
import re
import sys
from pathlib import Path

OLD_ORIGIN = 'https://tujia.biz'
ORIGIN = 'https://www.tujia.biz'
TAG = re.compile(r"""<(?:link|meta)\b(?:[^>"']|"[^"]*"|'[^']*')*>""", re.I)
ATTR = re.compile(r"""([\w:-]+)\s*=\s*(["'])(.*?)\2""", re.S)


def normalize(html):
    def rewrite(match):
        tag = match.group(0)
        attrs = {m[1].lower(): m for m in ATTR.finditer(tag)}
        def value(name):
            return attrs[name][3].lower() if name in attrs else ''
        if tag.lower().startswith('<link') and (
                value('rel') == 'canonical' or
                (value('rel') == 'alternate' and 'hreflang' in attrs)):
            key = 'href'
        elif tag.lower().startswith('<meta') and value('property') == 'og:url':
            key = 'content'
        else:
            return tag
        if key in attrs:
            attr = attrs[key]
            if attr[3].startswith(OLD_ORIGIN + '/'):
                start, end = attr.span(3)
                return tag[:start] + ORIGIN + attr[3][len(OLD_ORIGIN):] + tag[end:]
        return tag
    return TAG.sub(rewrite, html)


def main(root):
    changed = 0
    for page in root.rglob('*.html'):
        # Private/experimental demos retain their existing indexing rules and markup.
        if page.relative_to(root).parts[0] == 'demo':
            continue
        html = page.read_text(encoding='utf8')
        updated = normalize(html)
        if updated != html:
            page.write_text(updated, encoding='utf8')
            changed += 1
    print(f'Normalized production SEO metadata in {changed} HTML files')


if __name__ == '__main__':
    main(Path(sys.argv[1]))

# Search sitemaps

Submit `https://www.tujia.biz/sitemap.xml` using the domain property or the
`https://www.tujia.biz/` URL-prefix property in Search Console. It directly lists the
Chinese and English homepages and seven reader pages per language, both language
versions of the translation introduction, the Northern and Southern text tables,
and the standalone keyboard at `/keyboard/` (21 canonical URLs). The new
`/knowledge.html` and `/en/knowledge.html` pages link to the existing grammar,
transliteration and historical comparison pages, which retain their own URLs. The
`/en/` URL-prefix property covers only that subtree and is not the property for
this site-wide submission.

The detailed index is available separately at `https://www.tujia.biz/sitemap-index.xml`.
It links to five groups built from the HTML pages actually published:

| Group | Content |
| --- | --- |
| `sitemap-pages.xml` | Chinese and English homes, standalone keyboard, translation introduction, text directory, complete dialect tables and main browse indexes |
| `sitemap-entries.xml` | Individual dictionary entries with source witnesses |
| `sitemap-lookups.xml` | Fixed Chinese-meaning lookup pages |
| `sitemap-sources.xml` | Source and collection indexes |
| `sitemap-corpus.xml` | Individual published examples and texts |

Numeric browse pages, first-character directories, verification files, data
downloads, and JavaScript redirect pages are omitted. The homepage keyboard shortcut `/#keyboard` is not a separate indexable URL;
`/keyboard/` is the standalone keyboard page. Demo pages remain excluded. The dictionary sitemap covers the
readable export. Entries available only inside the interactive dictionary have
no standalone HTML to include yet. Grammar sections likewise need standalone
pages before they can be listed individually.

The root `sitemap.xml` keeps its flat URL-list format, including after a
rebuild. `robots.txt` continues to advertise that root file. The detailed index
and child files are generated during deployment and ignored by Git; the detailed
index can be submitted independently. Groups automatically
split into numbered files before reaching the protocol's URL or byte limits.
The readable pages expose matching canonical URLs. The apex host redirects to
`www.tujia.biz`; sitemap, canonical and hreflang metadata use the final HTTPS host.
Hash navigation does not change the static document's canonical path. Unicode path components are
URL-encoded and XML values are escaped.

Build from the Apps root and test the generated files.

```sh
make web
python3 scripts/test-sitemaps.py build/web
```

`lastmod` is omitted because a rebuild time is not a reliable per-page content
modification time. `priority` and `changefreq` are omitted because Google ignores
them. Listing a URL helps discovery but does not guarantee indexing. See
[Google's sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

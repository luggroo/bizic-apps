# Chinese and English homepages

`/` serves the Chinese homepage and `/en/` serves the English homepage. Both
return their title, description, navigation and home content in HTML, including
when JavaScript is disabled. Each has its own canonical URL and reciprocal
`hreflang` links using `https://www.tujia.biz`. Both URLs are listed in `site/sitemap.xml`.
Generated reader pages retain their static canonical paths during hash-only navigation.

Edit `site/index.html` and the interface translation tables. The build generates `en/index.html`, adds the localized home content and versions the browser assets. Test the output with Playwright and Chromium.

```sh
make web
node scripts/test-localized-home.cjs build/web
```

The English page references the same root scripts, styles, fonts and lazy data
files. Dictionary records load on demand. Relative `<base>` URLs (`./` for Chinese and `../` for English) keep asset
requests working on both the custom domain and GitHub Pages subpath previews.

Generated `data-ui-source` attributes retain the Chinese interface strings so
the existing language selector can switch in either direction without a reload.
They are separate from dictionary records and source transcriptions. Native
language links in the footer work without JavaScript; when JavaScript is active,
they also retain the current query, route and entry ID. Explicit language entry
points override saved language preferences, and existing `?lang=en` / `?lang=zh`
links remain supported.

Publishing makes the pages available for crawling. Search result titles and
indexing schedules remain under the search engine's control. Search Console URL
inspection and reindexing require access to the verified site property.

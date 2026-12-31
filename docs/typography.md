# Tujia-first interface typography

- Tujia spelling and interface labels: Gentium Plus 6.200 (all four faces).
- IPA and phonetic-only dictionary headwords: the existing same-origin Charis files.
- Bilingual UI: Tujia first in DOM and visual order; Chinese/English below.
- Chinese text, including headings, controls and glosses: prefer locally installed Song-style serif fonts (Songti SC, STSong, Source Han Serif SC, Noto Serif CJK SC, SimSun).
- Ordinary English, including headings: system UI sans-serif. The local Han face is restricted to Han/CJK Unicode ranges so a mixed line does not switch its English to a serif font.
- The shared `site/typography.css` owns the local and same-origin font declarations. Main pages, web input, translation guides and comparative rimes import it; rare rimes glyphs keep their existing unicode-range supplement. The compact text routes embed only a compact local Han face and remain asset-free.
- No new font downloads are required. On a device without an installed Song-style font, the browser uses its normal CJK fallback. The offline reader includes the same shared sheet; native keyboard and PDF rendering are independent.
- Language knowledge atlas tabs use the shared Gentium Plus spelling font; IPA comparison forms use Charis SIL. Compact, equal-width tabs keep the spelling above the translated label and the boxed external-link icon adjacent to it. Comparison labels and the word picker share the first row’s vertical center; long IPA forms can wrap without moving either label.
- Historical comparison measures effective text enlargement; at 150% or more, its fixed-coordinate diagrams give way to wrapping HTML lists and tables. Normal-size diagrams and the user's flow/table preference return below that threshold.
- Language records, spellings, transliteration rules, glosses and search logic are unchanged.

`site/typography.js` annotates rendered notation from dictionary records and existing column labels. It runs inside the localization refresh, while its observer is disconnected. Explicit slash-delimited IPA within linguistic content is tagged without changing text. The existing observer continues to handle newly rendered pages, details and spelling changes.

## Fonts

The Pages build runs `python3 scripts/prepare-webfonts.py site`. It fetches the pinned official SIL Gentium Plus 6.200 release, validates the expected archive size and WOFF2 signatures, and publishes the four unmodified fonts and their OFL alongside the site. An acquisition error stops deployment. Visitors do not request fonts from Google Fonts or another external service. Run the same command before local preview.

## Checks

`node scripts/test-typography.cjs` uses Playwright against `BASE_URL` (default `http://127.0.0.1:8000/`). It checks seven pages at 320, 390 and 1440 px, actual font loading, UI/DOM order, language and spelling changes, IPA-only headwords, console errors and document overflow. Set `BROWSER=webkit` for WebKit.

Implementation verification used Chromium with the current deployed site data and full Gentium Plus 6.200 fonts, including U+0331/U+0332, stacked tone marks, composed/decomposed vowels and tone digits. Browser font inspection confirmed the custom Gentium Plus face, not a fallback. No iOS/Android physical-device test was performed in that original change. The unified UI typography also has a focused browser check in `scripts/test-unified-typography.cjs` against the prepared web build.

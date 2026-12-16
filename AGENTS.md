# Website copy

Write all public website content for people reading and learning about Tujia.

- Explain the language, the evidence, and how to use the site. Keep prompts,
  implementation decisions, task progress, and commissioning conversations in
  code comments or `docs/`, outside the published `site/` directory.
- Do not cite “the user confirmed”, a chat, or model output as linguistic
  authority. Describe unpublished supplementary material honestly as such;
  do not imply that it is published research, a field recording, or a native
  speaker judgement unless that provenance is established.
- Preserve genuine uncertainty, source qualifications, dialect scope, original
  transcriptions, tone values, and source quotations. Copy editing must not
  silently turn tentative analyses into established facts.
- State the useful finding directly. Avoid repetitive defensive instructions,
  descriptions of what the implementation refuses to do, and generic AI-style
  framing such as “不是……而是……” when a direct statement is clearer.
- Maintenance queues, parsing priorities, internal review history, and database
  implementation details do not belong in the reading interface. Reader tools
  may explain concrete effects, such as where a personal note is saved.
- Update Chinese text, its English interface translation, duplicated grammar
  content, downloadable data, and publishing scripts together where relevant.
- Before publishing copy changes, run `node scripts/test-reader-copy.cjs` and
  inspect the affected rendered pages. The script catches known conversation
  leaks; it does not replace editorial reading.

# Input method and dictionary synchronization

Apps owns the website, grammar templates and application code. Run `make fetch-data` before calling standalone tools. Edit lexical data, candidate tables and source records in bizic-dictionary. Update `dictionary.lock.json` using docs/content-ownership.md. Keep restored inputs out of Git.
Follow docs/input-method-sync.md for keyboard changes. Verify the website, candidate tables and offline reader with `make check-sync`. APK downloads are on bizic-apps Releases. Signed language data and the Gitee mirror are published by bizic-dictionary.

# Platform development

The reviewed dictionary, corpus, notation profiles and lexical decisions under
`site/` supply linguistic evidence for every reader and input product. Preserve
canonical IDs, legacy aliases, source IDs, original transcriptions, dialects,
examples and citations. Resolve disagreements from reviewed sources. Keep
ranking, fuzzy search, Han recommendations and Android presentation policies
in their product modules.

For default Longshan IPA on every new or existing surface, use the
LONGSHAN_IPA profile in site/ipa-normalize.js through the shared helpers or
generated converter. Register the consumer in scripts/test-default-ipa.py.
Keep literal input, regional forms and verbatim source evidence separate.
See docs/input-method-sync.md for rebuilding the generated outputs.

Change each shared implementation at its source. Generate runtime indexes,
converter rules, browser engine bundles and offline snapshots with the
documented tools. Inspect the resulting changes and test every consuming
platform. When one case fails, check other cases governed by the same rule.

The keyboard package owns the portable C++17 engine and the native Android
and Swift adapters. Preserve the IME service, signing certificate, application
ID, increasing release code, stored user data, offline manifest, separate reader
process and restricted local WebView origin. Keep signing in trusted release
jobs. Website deployment, application distribution and rollback run independently.

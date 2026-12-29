# Translation Skill compatibility contract

[Dictionary](https://github.com/luggroo/bizic-dictionary) maintains the lexical records, source metadata and reviewed transcriptions.
[Apps](https://github.com/luggroo/bizic-apps) builds the website from a pinned Dictionary commit.
[Translator](https://github.com/luggroo/bizic-translator) exports its static shards from a single Dictionary revision per run.
Check both revisions before investigating a difference between a website result and a translation lookup.

## Published contracts

The production build writes these files.

- `/text/catalog.json`: existing static query templates and source discovery.
- `/text/contract.json`: read-only SHA-256 fingerprints of the canonical
  `site/dictionary.json.gz`, `site/data.json.gz`, required notation converters,
  entry IDs, attestation IDs, witness/source associations and source IDs.
- `/text/lookup/zh/{query}.html`, `/text/initial/zh/{initial}.html`,
  `/text/entry/{entry_id}.html`: stable no-JavaScript witness routes.

No browser script loads the contract. There is no per-query server computation.

## Compatibility expectations

Preserve existing entry/attestation IDs, source attribution, original spellings,
tone and dialect scopes, source qualifications and canonical text links. If an
identity migration is unavoidable, review the mapping with Apps and Translator before updating the shards.

For presentation-only updates, compare the file hashes and ID fingerprints before rebuilding the translation lexicon. The two hashed web search batches, runtime caches and lazy English tokens are internal to the reader. Keep static shards, source IDs and expanded offline search arrays unchanged when optimizing those files.

## Test

Run the data build at the repository root and check the generated contract.

```sh
make data
node scripts/test-skill-contract.cjs build/data
```

For the browser test, install Playwright and Chromium as in the [compatibility workflow](../.github/workflows/check-skill-contract.yml), then run `node scripts/test-readable-dictionary.cjs build/data`. The test follows text links with JavaScript disabled. The [Translator verifier](https://github.com/luggroo/bizic-translator/blob/main/scripts/verify-site-contract.py) checks every shard and source witness against a matching Dictionary checkout.

Coordinate changes to IDs, notation, fields or routes across all three repositories. Exercise existing Android v1 clients before publishing. Keep the static lookup usable offline.

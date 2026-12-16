# Rime 0.1.5

Build from the repository root with Python 3.10+ and Node.js 18+ in an empty
output directory. The ZIP files still work with the standard librime-lua
extension. Python and Node are build tools only.

```sh
make fetch-data
python3 -X utf8 keyboard/rime/package.py packages
```

The desktop and iOS ZIP archives contain the same four schemas and Lua modules.
Only the desktop ZIP includes the optional patch for new installations. Keep generated
indexes and archives out of Git.

## Regenerate language rules

Update [the Apps lock](../../docs/content-ownership.md) after Dictionary has merged the data. Regenerate in a separate checkout. A later fetch restores managed inputs. Check both repositories when changing code such as `site/ipa-normalize.js`.

In [Dictionary](https://github.com/luggroo/bizic-dictionary/blob/main/docs/input-method-sync.md), edit `keyboard/tools/data/language-rules.json` for suffix forms, fixed tones,
nominal and terminal classes, chain exceptions, modal prefixes and IPA keys.
Root rows contain a base, gloss, optional fixed tone letter and marked form.
Modal rows provide the complete Ye and marked forms in the last two fields.
An empty fixed tone permits the listed tones. The marked display keeps the
unresolved base. The desktop and Web keyboards share symbol shortcuts and Shift letters.
Rime also accepts digits and mobile number aliases. Android keeps its touch
layout and long presses.

The converter projects the reviewed website notation profiles. Change
`LONGSHAN_IPA` in `site/ipa-normalize.js` to adjust the default transcription.
The standard Lua and optional native C++ adapters both read the generated
converter table through `default_ipa.converter_rules()`. The first mapping
wins for each Ye syllable, including `yix` → `ji⁵⁵`. The dictionary and
converter use 35 for f and 53 for v. Literal IPA preserves the digits typed.
Missing mappings such as `duox` stay empty in the dictionary IPA column.

```sh
# After editing suffixes, keyboard shortcuts or the OV frames
make language-rules
# After editing the notation profiles or the shared rules
make default-ipa
node scripts/test-spelling-converter.cjs
make check-sync
```

The generator updates marked Java and Web data blocks and the optional C++17
table in `keyboard/shared/src/language_rules_data.hpp`. The compatibility
builder generates Lua modules from the same Python projection. It reads the
shared dictionaries, Mandarin readings, verb hosts and OV frames directly.
Run the repository synchronization checks in [input-method-sync.md](../../docs/input-method-sync.md)
after rebuilding the affected consumers.

For IPA completions the experimental C++ session and Web use the same southern
`ħ` and `ʕ` prefix rules. In a southern entry `ħ` may match `h` with marks.
The `ʕ` prefix can also match `ħ` or `h` before the listed front vowels.
The production Android matcher keeps its existing literal consonants.
C++ normalizes only the IPA character inventory generated from the keys and
`ipa-completions.tsv`. A change to that inventory also needs regeneration.
The prefix matcher honors entered tones, allows omitted tones between
syllables and ranks relaxed nasal matches after strict prefix matches.

## Rule regression tests

With a JDK and C++17 compiler available, run the following commands. The
second one adds comparisons against a clean checkout of PR #115 at
`f099983b639a8e76c949a78e26cb5890f6dad0cd`.

```sh
python3 keyboard/tools/test_language_rules.py
python3 keyboard/tools/test_language_rules.py --baseline /path/to/pr115-worktree
```

The test checks ordered suffix menus from Java, JavaScript and C++, all
generated syllables and IPA shortcuts, and C++ versus Python IPA conversion
over distinct Ye dictionary forms. IPA prefix fixtures exercise the Web,
Java and C++ matchers, including two southern forms accepted only by Web
and the experimental core. Each completion entry is also queried in C++ with
decomposed vowels, omitted tones and optional nasalization. A missing IPA
mapping counts as uncovered
even when both implementations agree. The baseline comparison checks the
original Java and JS menus and every Lua lookup record, allowing the shared
Longshan profile and the `yi` correction in IPA. The Lua translator also accepts the existing Web and
Android modal prefixes `do` and `def`.

OV compilation also reads site/dictionary.json.gz, site/data.json.gz and the
northern tables in docs/reference-grammar.md. The Rime archives contain only
the resulting input indexes. See [ARCHITECTURE.md](ARCHITECTURE.md) for the
evidence rules and the temporary ov.tsv audit format.

## IPA parity and macOS packaging

The generator reads the converter's first output for each Ye spelling. It
checks the generated candidate and suffix data with `check_ipa.py`, including
Longshan rising tones and shared Android/web examples. This check also runs
under `make check-sync`. Direct IPA entry preserves explicitly typed tones.

On macOS run `keyboard/rime/macos/build.sh` to build the PKG from this checkout.
The script fetches the pinned Squirrel installer, verifies its digest and
signature and tests the expanded product. The outer test package is unsigned.
The macOS workflow also installs twice on an ephemeral Mac and replays
keystrokes through the bundled librime and Lua libraries in an isolated profile.

## Local checks

On Debian 13 install g++, unzip, librime-dev, librime-bin, librime-plugin-lua
and rime-prelude. The test uses a temporary profile. For a nonstandard installation,
set RIME_DATA_DIR and RIME_PLUGIN_DIR and configure the compiler and library paths.

```sh
bash keyboard/rime/test.sh
```

The test builds and deploys both archives with librime and simulates enabling
the schemes after iOS import. It checks candidate comments, selections and commits
for both profiles. The full comparison reads all Rime candidate pages, including
guesses ranked below dictionary homophones. It also runs the existing C++ Lexicon
against temporary TSVs and checks spelling, gloss, both lexical IDs and suffixes. No Android
application assets are overwritten. The coverage set comes from the same phrase
rules. See verify.py for independent examples and comparison-keys.txt for additional
inputs to replay. These tests do not cover native installation, appearance or mobile
memory use.

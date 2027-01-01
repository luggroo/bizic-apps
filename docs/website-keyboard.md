# Website keyboard

The keyboard in `site/keyboard/` runs the shared C++ engine compiled to WebAssembly. The Pages build combines the Apps-owned `web-engine/core.wasm` with the exact language fields in `engine-data.js.gz` and the IPA completion table from [the pinned Dictionary inputs](../dictionary.lock.json). The browser still loads a single bundle; no extra runtime request or dictionary copy is introduced. The generated engine URL is content-versioned. Run `make web` for a local preview. See [Pages](../GITHUB_PAGES.md) for the server command.

The input and IPA interfaces use the local engine and word lists. The voice panel calls the TujiaNLP public Gradio ASR and TTS services directly. It sends recordings or text only after the relevant action. Voice availability depends on those services and their access from a visitor's network. The personal word list and settings are stored in the browser, and the current note is retained for the tab session.

## Updating the engine

Use WASI SDK 25 and set `WASI_SDK_PATH`. In a separate checkout, run `make wasm` to rebuild the browser WASM and compact data file and copy the shared runtime and IPA completions. [The build script](../scripts/build-platform-wasm.sh) handles compression. Commit `web-engine/core.wasm` with changes to the engine source; the Pages build replaces only the binary field in the staged locked bundle. For lexical changes, update the corresponding Dictionary inputs and the [Apps lock](content-ownership.md). Run `make data offline`, `python3 scripts/check-keyboard-sync.py --site build/data --write`, then `make check-sync` and the browser tests in the [Pages workflow](../.github/workflows/pages.yml). Retain notices in `site/keyboard/licenses/`.

## Compact prefix verification

The 2027-01-01 [one-off Chromium comparison](https://github.com/luggroo/bizic-apps/actions/runs/53158391790) used the same locked data and six fresh, alternating browser processes. All 5,626 ordered candidate/result cases matched, including spelling, Chinese input, prediction, handwriting and rendered candidate lists. Median ready time was 2,286 ms before and 2,092 ms after; allocated WASM linear memory was 156.31 MiB and 115.44 MiB respectively. Core-query median P95 was 0.7 ms for both. Rendered-candidate P95 was 5.5 ms before and 6.6 ms after (local runner, not a physical mobile browser). The gzip payload decreased from 3,617,540 to 3,614,555 bytes. These measurements are not total browser-process RSS or a network-speed guarantee.

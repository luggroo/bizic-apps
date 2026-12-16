# Website keyboard

The keyboard in `site/keyboard/` runs the shared C++ engine compiled to WebAssembly. The page loads `engine-data.js.gz` and the IPA completion table from [the pinned Dictionary inputs](../dictionary.lock.json). Run `make web` for a local preview. See [Pages](../GITHUB_PAGES.md) for the server command.

The input and IPA interfaces use the local engine and word lists. The voice panel calls the TujiaNLP public Gradio ASR and TTS services directly. It sends recordings or text only after the relevant action. Voice availability depends on those services and their access from a visitor's network. The personal word list and settings are stored in the browser, and the current note is retained for the tab session.

## Updating the engine

Use WASI SDK 25 and set `WASI_SDK_PATH`. In a separate checkout, run `make wasm` to rebuild the compact data file and copy the shared runtime and IPA completions. [The build script](../scripts/build-platform-wasm.sh) handles compression. Review the result before running another fetch, which restores pinned files. Update the corresponding Dictionary inputs and the [Apps lock](content-ownership.md), then run `make check-sync` and the browser tests in the [Pages workflow](../.github/workflows/pages.yml). Retain notices in `site/keyboard/licenses/`.

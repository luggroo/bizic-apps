# Android API 35 final BZI comparison — 0.5.0 (2027-01-01)

Builds: https://github.com/luggroo/bizic-apps/actions/runs/53209366730 (six APK builds successful); device replay: https://github.com/luggroo/bizic-apps/actions/runs/53212302132 (both channels successful). Exact original pinned index and three modes. Only temporary test signing, not release signing. The actual Gitee release was verified separately: https://github.com/luggroo/bizic-dictionary/actions/runs/53205280459 .

All six APKs: one fresh direct-enable startup and a separate setup-first install with five process-cold starts, eight warm starts, 32 selected-word and 32 direct-key taps, all passed. Stable control geometry is checked before touches (excluded from tap latency). Cold visible and warm visible use the fixture nearest-rank p50, PSS is the median of five setup-first samples after the candidate is displayed, engine-ready is the median of five corresponding log events.

| Channel | Metric | Baseline | Compact mmap | Extract once |
|---|---|---:|---:|---:|
| Offline | signed APK bytes | 63747472 | 59839888 | 51398103 |
| Offline | engine ready ms | 412.120 | 124.685 | 175.700 |
| Offline | subsequent cold visible p50 ms | 2059.862 | 1340.805 | 1360.209 |
| Offline | warm visible p50 ms | 115.846 | 103.050 | 89.702 |
| Offline | PSS MiB | 73.886 | 69.940 | 73.663 |
| Offline | selection commit p95 ms | 15.622 | 14.786 | 17.400 |
| Online | signed APK bytes | 65186658 | 61291362 | 52837289 |
| Online | engine ready ms | 358.273 | 130.902 | 161.163 |
| Online | subsequent cold visible p50 ms | 2272.722 | 1586.045 | 1433.768 |
| Online | warm visible p50 ms | 153.236 | 105.483 | 90.158 |
| Online | PSS MiB | 73.432 | 69.748 | 73.474 |
| Online | selection commit p95 ms | 20.203 | 16.888 | 17.309 |

Extract setup: offline 768.782 ms, online 591.488 ms; direct fresh index open 278.322 and 378.037 ms respectively. Persisted file open sub-millisecond in the final samples. Earlier loaded emulator had first direct extraction as high as 1812 ms. Extracted v1 SHA agrees with baseline. Its installed index storage is approximately 11.09 MB compressed in APK plus 23.44 MB extracted rather than 23.44 MB directly mapped; compact v2 uses 19.49 MB without extra private copy.

Native replay records and digests: see README.md and trace-sha256.txt here. 158825 mixed/fixed operations per typing/handwriting flavor, exact candidate and order/metadata equality. Actual UI fixture verifies the known selected word and direct key entry; it is not exhaustive across all UI features.

Decision recommendation: compact mmap as default, because both modes passed but compact lowered PSS approximately 3.7–3.9 MiB and reduces download and installed size without first-use preparation. Extraction saves more transport bytes but costs persistent storage and first setup. Both were run sequentially baseline→compact→extract in separate channel emulators; absolute cold-start differences may reflect cache and system load. No physical-phone measurements. For a compact production PR, preserve v1 reader compatibility and verify online updater/upgrade (current updater emits v1); first-use extraction is not selected. Do not merge experiment automatically. Separately, an actual recompression experiment removing suspected browser-only _reader payload from Android word shards saves 12.54 MB; separate Android reader/export/history regression is required before applying.

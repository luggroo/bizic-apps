# v0.5.0 BZI · 独立 native 对照（实验）
基准：正式发行的 v0.5.0 academy offline typing / handwriting APK，源码 tag a08e3da00999c3e3583ba7c5d065404c3e7096b2。发行构建源码 c1a594c0d119ad04215c461d313ebacc913e0f72 与该 tag 的差异仅为发布 workflow。词库来源固定 dictionary.lock.json 的提交 8e5b59e486d313761e1a2fc0ee94053eb66fe308。

三个方案：原版直接 mmap APK 内未压缩索引；紧凑 BZI v2 只读 mmap；流式解压原版 BZI v1 至独立文件后 mmap。实验使用实际索引及同一 C++ ABI，而非模拟候选算法。Android 真机/模拟器结果不在此主机记录内。
 
| 模式 | 指标 | 原版 | 紧凑 | 解压后 |
|---|---|---:|---:|---:|
| 打字 | BZI 存储字节 | 23,440,633 | 19,489,132 | 11,079,532（解压后 23,440,633） |
| 打字 | 打开索引 ms | 61.171 | 50.673 | 62.384 |
| 打字 | 首次候选 ms | 0.193 | 0.172 | 0.202 |
| 打字 | 就绪 RSS MiB | 31.45 | 27.69 | 31.46 |
| 打字 | 结束 PSS MiB | 46.75 | 42.97 | 46.73 |
| 打字 | 全查询 P95 μs | 436.948 | 442.325 | 428.214 |
| 手写 | BZI 存储字节 | 24,592,891 | 20,641,390 | 11,582,988（解压后 24,592,891） |
| 手写 | 打开索引 ms | 66.162 | 56.111 | 66.750 |
| 手写 | 首次候选 ms | 0.192 | 0.194 | 0.192 |
| 手写 | 就绪 RSS MiB | 33.78 | 30.02 | 33.79 |
| 手写 | 结束 PSS MiB | 50.49 | 46.72 | 50.51 |
| 手写 | 全查询 P95 μs | 432.661 | 439.582 | 430.919 |

主机 x86-64 Linux，GCC -O2。9 次 interleaved warm-cache 进程启动和 3 次完整工作负载取中位（第三次部分重叠另一验证工作，可能有主机 CPU/PSS 波动）。一次性解压首次准备不计入上表；Java 主机流式测试打字 177.9ms，手写 125.6ms。不要从主机指标外推 Android UI 或实机性能。

两种索引分别执行 33,412 个混合 API 操作（含完整会话状态）及 125,413 个固定词表/来源操作（62,471 个唯一源词形），逐候选全部字段及顺序、逐 trace SHA-256 一致。固定源数据各 6,140,943 个候选输出。混合打字 916,705，手写 942,220 个输出。零差异。更多中位和逐次 startup 输出见 summary.json。

### Reproduce
Use GCC, Python 3, JDK and OpenSSL headers. Create a disposable root layout:
- `base/`: checked out v0.5.0 with locked inputs materialized by `python3 tools/dictionary.py`
- `pinned/`: symlink to this hydrated base (or mirror its locked paths)
- `compact/`: copy base, apply `keyboard/experiment/bzi-compare/compact.patch` from the experiment branch
- `extract/`: copy base, apply extract.patch
- `bench/`: copy this directory. The following commands run from bench. Use absolute paths to verified original typing and handwriting APKs.

```sh
python3 prepare.py "$TYPING_APK" typing
python3 prepare.py "$HAND_APK" handwriting
python3 ../compact/keyboard/tools/reencode-lexicon.py typing/lexicon.bzi ../compact/compact.bzi
python3 ../compact/keyboard/tools/reencode-lexicon.py handwriting/lexicon.bzi ../compact/compact-hand.bzi
mkdir -p ../extract/host-results
bash ../extract/keyboard/tools/test-bundled-lexicon.sh "$TYPING_APK" "$(realpath ../extract/host-results)/lexicon.bzi"
bash ../extract/keyboard/tools/test-bundled-lexicon.sh "$HAND_APK" "$(realpath ../extract/host-results)/lexicon-hand.bzi"
bash build.sh ../base/keyboard/shared/src probe-base
bash build.sh ../compact/keyboard/shared/src probe-compact
for f in typing handwriting; do
  for v in base compact extract; do python3 run.py "$f" "$v" verify; done
  cmp "results/$f-base-verify-1.trace" "results/$f-compact-verify-1.trace"
  cmp "results/$f-base-verify-1.trace" "results/$f-extract-verify-1.trace"
done
python3 pinned_workload.py
# Temporarily replace each flavor's operations.tsv with pinned-operations.tsv and
# rerun above with --tag pinned. Restore operations.tsv before benchmarking.
python3 bench_batch.py
python3 summarize.py
```

Separate verification traces are not committed; exact digest manifest included. All code and changes remain isolated experiments, do not merge or publish automatically.

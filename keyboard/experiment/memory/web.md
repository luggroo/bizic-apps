# Web 与 Swift 的 TSV 内存复测

两端均未链接 librime。开发会话使用[压缩后的前缀表](portable/README.md)，从同一份 TSV 建索引。比较基线为 [#116 首轮实验](https://github.com/luggroo/bizic-dictionary/commit/0d91b2988f8dca7562a95b90dbeeb46a8d043e6e)。下表按 Linux x86-64 每项三个新进程取中位数。

## Web

| 指标 | 默认引擎 | 原实验会话 | 本轮实验会话 |
|---|---:|---:|---:|
| WASM 字节 | 441,865 | 558,142 | 572,115 |
| 引擎与数据包字节，gzip -9n | 3,610,874 | 3,695,706 | 3,703,091 |
| 完成查询后的 WASM 线性内存容量 MiB | 155.7500 | 156.6250 | 116.0625 |
| Node 峰值 RSS MiB | 241.81 | 245.14 | 202.27 |
| 1,155 次反查返回的总行数 | 6,816 | 6,903 | 6,903 |

本轮实验包比原实验包增加 **7,385 字节**，WASM 线性内存容量减少 **40.5625 MiB**，Node 峰值减少 **42.86 MiB**。线性内存包含可重用的空闲空间。RSS 还包含 Node、JS 源码和词库数据，两个指标不能相加。默认构建的 WASM 与原始版本逐字节相同，压缩后的引擎包也与仓库主站文件相同。

使用 WASI SDK 25 和 Node 24.22.1。每轮对 60 个输入的 385 个前缀预热一次，再循环三次。直接对照两版实验会话，同一词库下 385 个前缀的反查、叶式补全及调号补全共 3,481 条记录完全一致，含顺序和全部导出字段。与默认引擎的对照仍有 27 项新组合、1 个整词和 1 个别名，三处换序为 `heshui`、`xiezi`、`xishou`。11 个 Web 与 Swift 共享样例、UTF-16 编辑边界及 Chromium 宾动上屏与词条历史检查通过。

三轮独立进程的反查 P99 中位数从 4.24 ms 升到 8.22 ms，新版三轮范围为 1.87 至 8.36 ms。为核查这一波动，又在同一 Node 进程加载新旧两个实验包，各预热三轮，然后按轮交替先后次序，连续反查 60 轮。每个版本共 23,100 次查询，各返回 138,060 行。P50 / P95 / P99 由 0.0245 / 0.493 / 5.92 ms 变为 0.0236 / 0.481 / 4.98 ms。复测未重现尾延迟升高。两组均有其他构建并发运行，不能据此断定提速。双实例复测仅用于时延核查。

## Swift

Swift 6.1.2 的 Linux Release 构建中，默认 12 项和实验 13 项 XCTest 全部通过。同一 `SessionTests/testSession` 含词库加载、南北部 IPA、上下文和个人词组。单独运行该测试时，进程峰值 RSS 从 **253.21 MiB 降到 179.57 MiB**，相差 **73.63 MiB**。该读数包含 XCTest 框架与测试数据。这里没有测量 iOS 扩展或移动浏览器进程，不能据此判定它们是否满足系统内存限制。

## 复验

在两个版本各自的工作树按[构建及测试命令](../../tools/web-demo/README.md#独立核心实验)生成默认包、会话包和 Swift Release 测试。下列命令在仓库根目录运行，`work` 指向开发副本，Swift 使用文档中的 `--scratch-path`。前后两版的构建目录应分开。

```sh
work=build/bizic-session
cat > "$work/memory.cjs" <<'JS'
const Old = WebAssembly.Instance
let memory
WebAssembly.Instance = class extends Old {
  constructor(...args) {
    super(...args)
    memory = this.exports.memory
  }
}
process.once('exit', () => console.log('linear bytes', memory.buffer.byteLength))
JS
for i in 1 2 3; do
  node -r "./$work/memory.cjs" keyboard/tools/web-demo/bench-session.cjs legacy "$work/legacy.js"
  node -r "./$work/memory.cjs" keyboard/tools/web-demo/bench-session.cjs session "$work/keyboard/engine-data.js"
  BIZIC_GLOSSES="$PWD/$work/glosses.tsv" /usr/bin/time -f '%M KiB' \
    "$work/swift/release/TujiaInputPackageTests.xctest" TujiaInputTests.SessionTests/testSession
done
```

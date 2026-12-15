# 离线互动键盘

互动演示将共用输入引擎和手写模型打包进一个 `index.html`，解压后可直接在浏览器中打开。演示使用仓库内的词库、音节表、手写模型和笔画模板。

点「试写毕兹卡」后，可选叶氏拼音、带调号拼音或汉字谐音，再点“土家族”上屏。自由输入时也能在键盘的「设置」里切换。

键盘显示候选时，可以用实体键盘的 `1`–`4` 选择当前页的候选。主分支更新后会自动重新构建演示并更新最新发布的下载包。

使用 WASI SDK 25、Python 3 和 onnxruntime-web 1.20.0 构建：

```sh
mkdir -p build/web
cp -R tools/web-demo/ui/. build/web/
WASI_SDK_PATH=/path/to/wasi-sdk tools/web-demo/build-core.sh build/input.wasm
python3 tools/web-demo/embed-core.py build/input.wasm build/web/engine-data.js
python3 tools/web-demo/embed-hand-model.py /path/to/onnxruntime-web/dist build/web
python3 tools/web-demo/package.py build/web build/artifacts --version 0.3.6
```

更新调查点词表时，先以毕兹学堂的网站源码为输入，按词条及具体读音同步整词和词内借词成分，再重建北部词表：

```sh
python3 tools/prepare_survey_han_loans.py /path/to/bizic-dictionary/site
python3 tools/import_northern_words.py /path/to/bizic-dictionary/site
python3 qa/test_survey_loans.py
```

同步其他北部来源的已有注释时，先按网站项目的构建流程生成 `prepared` 数据，然后运行：

```sh
python3 tools/sync_reviewed_loan_forms.py /path/to/prepared-site /path/to/bizic-dictionary/docs
python3 tools/import_northern_words.py /path/to/prepared-site
```

词典中记为“可能借自”的整词也采用所注汉字；混合词只修改有明确借源的音节，其余选字和词义保留。已有词条的不同读音仍按各自证据处理。借源年代未定的汉语借词可使用本字，不据此改变词典对借入年代的标注。

`build/artifacts/shange-demo.zip` 只包含 `index.html`。该文件内嵌模型、引擎、数据及许可说明，不需要网络连接。

## 独立核心实验

从仓库根目录运行。WASI SDK 25 和 Node 可运行前两步，浏览器检查另需 Playwright 与 Chromium。

```sh
export WASI_SDK_PATH=/path/to/wasi-sdk-25.0-x86_64-linux
bash keyboard/tools/web-demo/build-session.sh
node keyboard/tools/web-demo/test-session-browser.cjs build/bizic-session/ov.png
```

打开本地静态服务器的 `/keyboard/`，根目录选 `build/bizic-session`。该副本只有一份词库和一个 WASM 实例。试输 `chirou`，点选「吃肉‹组›」对应的 `sǐ gá`，再试 `chidongxi`。候选栏用「‹组›」标出自动组合，词典整词保持原样。浏览器测试同时检查内部组合标记和提交后的有序词条 ID。开发副本的查词和汉语反查经会话调用，网页继续负责菜单排序、学习存储、编辑历史和已提交词干的后缀菜单。主站及离线 HTML 的常规构建仍调用原接口。回退时直接使用原站点或常规构建产物。

![Chromium 中输入 chirou，候选 sǐ gá 上方显示「吃肉‹组›」](session-ov.png)

直接试验 IPA、后缀链、手写范围或会话内学习时，调用开发副本的 `core.openSession()`，可传入 `ipa-completions.tsv` 文本启用分方言 IPA 补全。每个编辑上下文使用自己的会话。提交时传入同一次查询返回的原候选对象。重新查询、重置、修改个人词组或成功提交后，旧菜单失效。

```js
const session = core.openSession()
const choices = session.query('gaf-bo-la', {learn: true})
const selected = choices.find(c => c.text === 'gá-bola')
if (selected) session.commit(selected)
session.close()
```

Swift 使用同一个 C 接口，显式启用时才编译 `InputSession`。默认 `TujiaDictionary()` 沿用原数据。实验需要从同一检出生成带动词宿主和词性注释的反查表，并传给 `TujiaDictionary(sessionGlosses:)`。

```sh
mkdir -p build/bizic-session
python3 keyboard/tools/session_glosses.py build/bizic-session/glosses.tsv
BIZIC_GLOSSES="$PWD/build/bizic-session/glosses.tsv" BIZIC_EXPERIMENT=1 \
  swift test -c release --package-path keyboard --scratch-path build/bizic-session/swift
```

`session-cases.tsv` 中的 14 个样例由 Swift 和 Web 同时执行。基准测试对 60 组固定输入逐键反查，预热一遍后默认重复三遍。冷加载从读取未压缩 JS 开始，到创建完词典和会话为止。时延含候选跨语言复制，峰值内存包含 Node 进程，不含页面绘制与真实按键调度。

```sh
gzip -dc site/keyboard/engine-data.js.gz > build/bizic-session/legacy.js
node keyboard/tools/web-demo/test-session.cjs build/bizic-session/keyboard/engine-data.js build/bizic-session/legacy.js
node keyboard/tools/web-demo/bench-session.cjs legacy build/bizic-session/legacy.js
node keyboard/tools/web-demo/bench-session.cjs session build/bizic-session/keyboard/engine-data.js
```

### Web 与 Swift 实测

在 Debian 13 x86_64、WASI SDK 25、Node v24.22.1、Swift 6.1.2 下，比较 PR #115 的 `f099983` 与独立实验构建。新分支默认构建的原始 WASM 和解压后的引擎包均与基线逐字节一致。实验构建只在开发目录生成，使用相同词表并增加词性标注。

|指标|#115 默认|实验会话|
|---|---:|---:|
|WASM 字节|441,865|558,142|
|引擎和数据包字节，gzip -9n|3,610,874|3,695,706|
|仅编译 WASM，墙钟秒|80.221|103.913|
|仅编译 WASM，用户加系统 CPU 秒|32.541|34.356|
|Node 冷载秒|26.198|21.957|
|首次反查毫秒|1.006|1.192|
|热反查 P50 / P95 / P99 毫秒|0.0147 / 0.441 / 4.826|0.0156 / 0.302 / 4.441|
|1,155 次热查询 CPU 毫秒|138.231|114.640|
|1,155 次热查询输出总行数|6,816|6,903|
|Node 进程峰值 KiB|247,844|251,544|

每个版本各用一个新进程。反查计时在最后一次混合输入排序调整前完成，大小、编译和前缀差分用调整后的构建复核。编译以 `time bash keyboard/tools/web-demo/build-core.sh build/bizic-session/core.wasm` 计时，实验版在末尾加 `--session`。4 核环境同时运行其他构建和模拟器。新分支默认编译相同字节就用了 115.886 墙钟秒和 26.542 CPU 秒，故单次运行无法证明提速。冷载是从磁盘读取未压缩引擎包、建立 WASM 实例与词库索引的耗时，页面首屏与移动设备首次弹出耗时仍需分别测量。

逐一比较 385 个反查前缀时，以输出词形、有序 ID、短释义和消费长度匹配，再检查汉义和末音节。原候选均可匹配，增加了 27 条组合、1 条整词与 1 条检索别名。原候选顺序变化出现在 `heshui`、`xiezi`、`xishou`，整词「喝水」「写字」「洗手」优先。三遍合计多 87 行。此覆盖集包含重复前缀，不能表示真实输入的首选命中率。

Linux Swift Release 基线和新分支默认各通过 12 个既有 XCTest。以 `BIZIC_EXPERIMENT=1` 运行时 13 个 XCTest 均通过，最终混合排序调整后增量复测 `--filter SessionTests` 通过。新增测试覆盖共享样例、南部 IPA、跨菜单提交保护、手写范围及个人词组。未在 iOS 真机验收。旧引擎的离线 HTML 在 onnxruntime-web 1.20.0、jsdom 26 上通过 `test-offline.cjs` 和 `test-dom.cjs`。主站的 `scripts/test-web-keyboard-chinese.cjs` 在高负载下曾超时，降低并发后原脚本通过嵌入、桌面和触屏三组检查。开发网页在 Chromium 中通过 `test-session-browser.cjs`，复核了组合和整词的显示与上屏历史。

另在开发副本运行 `scripts/test-keyboard-backspace.cjs`，Chromium 桌面 28 项、触屏 28 项均通过，包含退格、光标、选区、组合符号、手写与实体键盘。原测试在并发构建时曾发生页面加载超时。复测仅在临时副本中将 Playwright 默认等待上限从 5 秒调到 30 秒，引擎等待从 30 秒调到 90 秒，保留全部断言。仓库测试时限未改动。此轮发生在最后一次混合输入排序调整前，开发网页走独立的查词和反查入口。最后另在新构建上复测 Chromium 宾动上屏与截图，结果一致。

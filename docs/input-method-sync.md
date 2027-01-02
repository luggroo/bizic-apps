# 输入法和词库怎么一起改？

[Dictionary](https://github.com/luggroo/bizic-dictionary/blob/main/docs/input-method-sync.md) 维护词形、释义、候选表和记音依据。Apps 维护输入引擎、排序、平台接口和界面。`make fetch-data` 会按 [dictionary.lock.json](../dictionary.lock.json) 恢复词表和数据文件。直接改这些副本，下次取数就会丢。

## 改候选或读音

1. 在 Dictionary 修订原记录和候选差异，生成受影响的词表，检查网页和读本。
2. 在 Apps [更新词库版本](content-ownership.md)。`site/ipa-normalize.js` 等程序在两仓仍各有一份。改 `LONGSHAN_IPA` 或转换逻辑时，同时核对两边的实现和测试，单改锁不会同步程序。
3. 运行 `make check-sync` 和 `bash keyboard/rime/test.sh`。`make lexicon`、`make language-rules`、`make default-ipa`、`make wasm` 会写入生成文件，适合在独立工作区复核结果。词表和预编译语言数据由 Dictionary 维护。Apps 维护浏览器的 WASM 程序 `web-engine/core.wasm`、模板、测试和版本清单；网页构建时只替换锁定词库包中的 WASM 字段，不改变语言数据。

## 从同一次检出构建

| 命令 | 产物或检查 |
| --- | --- |
| `make data` | 在 `build/data/` 准备词条、索引、来源和译者数据契约 |
| `make lexicon` | 从词典、调查材料、键盘汉字选择和已审候选生成北部词表 |
| `make language-rules` | 从审订记音、后缀和键码配置、词表及宾动框架重新生成平台规则与 C++ 索引 |
| `make test-session` | 验证独立 C++ 会话以及 Java、Web 与 C++ 规则投影 |
| `make wasm` | 用 WASI SDK 25 及 C++17 源码重建浏览器输入引擎；设置 `WASI_SDK_PATH` |
| `make web` | 在 `build/web/` 生成可部署站点、两种语言的静态页面及站点地图 |
| `make offline` | 在 `keyboard/build/platform-reader/` 生成 Android 专用 ZIP 及 SHA-256 |
| `make android` | 从 `keyboard/` 构建辞谱手写版及打字版；独立键盘使用同一 Gradle 任务加 `-PkeyboardOnly=true` |
| `make test` | 检查本地 C++/JNI、键盘资产和网站拼写规则 |
| `make check-sync` | 比较网站、Android 读本、候选表和引擎清单，复生成北部词表并逐字节比较 |

网站构建使用 Node、Python、Playwright 及 Chromium。可将 Playwright 1.58.2 安装在单独目录，将其 `node_modules` 加入 `NODE_PATH`。Android 使用 JDK 17、SDK 35、NDK 28.2.13676358、CMake 3.22.1。读本转译依赖由 pnpm 按 `scripts/mobile-compat/pnpm-lock.yaml` 安装。Gentium Plus 6.200 的下载和本地归档使用同一摘要校验；`scripts/export-offline.py --font-archive` 可指定缓存文件。

汉语输入的模糊音分类及默认选项统一写在 `site/keyboard/chinese-input-settings.js`。网页直接加载，Android 的资产任务把同一文件打包到各 APK；选项改动需重建并发布对应平台，已保存的个人设置继续保留。

## 默认 IPA

本仓程序读取 [site/ipa-normalize.js](../site/ipa-normalize.js) 的 `LONGSHAN_IPA`。调值列表的首项用于输出，其余为可接受的输入。改默认调值时将新值置于首位，保留原值作为别名。当前 f 调默认输出 ³⁵，兼容 ²⁴，v 调默认输出 ⁵³，兼容 ⁵¹。`symbols` 可按最长匹配替换音标，`suffixSeparator` 控制 IPA 词内连接。现在 gaf-liex 输出 ka³⁵liɛ⁵⁵，调号拼音仍为 gá-liē。

修改后运行 `make default-ipa`，一次生成转换器、词条代表音、Android 输入和手写候选、网页候选、C++ 转写表、示例、离线读本、同步清单与两个 Rime ZIP。Mac 安装包从同一版本源码构建。已经分发的客户端需要安装更新。原始记音、各调查点的调值和 IPA 直打中手动输入的数字各自保留。

新增组件请直接调用网页的 `longshanDisplayIPA`、Python 的 `default_ipa.candidate_ipa`，或读取 [转换表](../site/spelling-converter/rules.js) 的首选结果。保留原始数据和用户输入。按键输入的 24 仍得 ²⁴。新增产物须接入 [生成检查](../scripts/build-default-ipa.py) 与 [临时改值测试](../scripts/test-default-ipa.py)，后者在隔离副本里改动音标和调值，验证各端同时更新。运行 `make check-sync` 和 `bash keyboard/rime/test.sh` 检查结果。

[排序与读音底表](https://github.com/luggroo/bizic-dictionary/tree/main/keyboard/tools/data/ipa/)保留迁移前已审订的候选次序、调类、词形和汉义。更新词表时在 Dictionary 修改底表，再运行生成命令。直接修改打包后的文件会触发差异检查。新增输出不要从上次发布的 ZIP 取数据。

### 拼音互转

网页和 Android 离线「拼音互转」使用同一份 `site/spelling-converter/`。叶氏拼音 `gaf-liex`、调号拼音 `gá-liē` 和 Brassett 拼音 `ga2-lie1` 都转为 `ka³⁵liɛ⁵⁵`。反转得 `gafliex`，IPA 里没有保存原文的语素边界。

对 `gaf-lie` 和 `gá-lie` 这样的输入，转换表从 `verb-hosts.tsv` 读取动词，从 `site/keyboard/verb-endings.js` 读取后缀首选拼法和可接的后缀。明确写出的声调优先，如 `gaf-lier` 得 `ka³⁵liɛ²¹`。单独的 `lie`、未识别词或不适用的后缀保留原文，提示核对。运行 `node scripts/test-spelling-converter.cjs` 和 `node scripts/test-spelling-converter-copy.cjs` 可验证互转方向、界面显示和复制结果。

拼音互转的网页版使用共享字体配置：土家语拼音用 Gentium Plus，IPA 用 Charis SIL，汉字优先本机宋体。原生转换器未加载共享字体时仍使用系统字体。此项仅影响显示，不改转换结果。

## 数据责任

保留 `keyboard/shared/bundle/Assets/words.tsv`、声调、字频、手写、汉读和 `keyboard/app/src/main/assets/ipa-completions.tsv` 中现有的键盘专用审订。北部词表从来源词条生成。同一辞谱条目可含多个文献义项；候选卡片沿用各自的汉字、释义及顺序。`keyboard/tools/data/northern-candidate-reviews.json` 保存已发行候选与生成值的逐字段差异。来源字段变更时，生成器报告冲突的词条和字段，供复核。

Android 的 IPA 候选长按预览按实际见证的方言、读音和释义匹配词条；北部调值沿用统一显示规则，南部保留原调值。一个候选匹配多个词条时保留各自的词条链接，优先显示已有核心键盘拼写，其余按词条 ID 排列。只有拼写对应读音一致时才显示拼写。预览不改变候选排序、输入或词库记录。用 `python3 keyboard/qa/test_keyboard_assets.py` 检查手写和打字版的预览、来源歧义以及无证据的候选。

Android APK 的构建末段会根据同一份已编译的 BZI 对 `candidate-previews` 去重：只有词条 ID 对应的调号、叶式、推荐汉字和完整释义逐字段相等时，才写入原生词条引用；原预览的词典链接、IPA、义项和顺序保持不变。预览解码仅在打开候选详情时运行，联网签名资料包仍用旧预览格式。用 `python3 keyboard/qa/test_compact_previews.py` 和 `keyboard/qa/verify-apk.py` 核对还原及 APK 打包。

Swift Package 和 Android、浏览器的候选均使用 `keyboard/shared/` 的 C++17 引擎。浏览器 DOM、Android InputConnection、iOS textDocumentProxy、系统设置及用户词库分别由端侧适配器管理。`make wasm` 同时重建 Apps 的 WASM 程序、浏览器紧凑词表并复制共享运行时。网页使用与安卓 TSV 路径相同的紧凑前缀索引，不启用实验会话接口。核对 `scripts/check-keyboard-sync.py` 的内容检查后，可带 `--write` 更新 `site/keyboard/sync-manifest.json`。

## 实验分支的语言规则

在 Dictionary 修改 `keyboard/tools/data/language-rules.json`、后缀资格、`ov-frames.tsv`、记音或词条后，先更新受影响的词表，再运行 `make language-rules`。生成器会写入标定的 Java 和 JS 区块以及 C++ 头文件。标准 Rime 构建从相同配置生成 Lua 和 YAML，标准版和可选的 C++ 版都通过 `default_ipa.converter_rules()` 读取同一份拼音互转表。网页和两种 Rime 共用 `language-rules.json` 的音标键位。修改规则后运行 `make default-ipa`，更新拼音互转和衍生文件。修改后的规则要连同生成文件一起审查。同步检查使用两个生成器的 `--check`，最后再核对清单、候选词表和音节对。

本分支的会话接口只在开发构建中启用。[实验说明和兼容性矩阵](../keyboard/experiment/README.md)列出 JNI、Swift、WASM 及两种 Rime 的入口。实验 WASM 输出到隔离目录。普通构建仍用原引擎。更改生成的组合索引后要重新编译实验程序，内容增量只替换数据。实测见[对比报告](../keyboard/experiment/REPORT.md)。

## 读本、发布与回退

Android 打包时保留原 v1 候选索引的每个字节，将 `lexicon.bzi` 压缩进 APK，并生成长度和 SHA-256 清单。首次在输入法设置中后台解压（直接启用时首次载入解压），此后使用私有文件 mmap；联网下载的索引格式与更新流程不变。运行 `bash keyboard/tools/test-bundled-lexicon.sh` 验证文件准备、并发、校验与恢复，`keyboard/qa/verify-apk.py` 会独立重建词库并逐字节核对 APK。

运行 `make offline` 导出读本。清单也跟踪 `site/homophones.js`。调整同音词索引加载时机后，使用本次构建的读本核对清单，检查差异是否只涉及预期脚本。`make check-sync` 比较候选表、索引、读本及清单。核对打包内容见[离线读本](offline-reader.md)，资料版本和故障处理见 [Android 更新](offline-data-updates.md)。网站部署见 [Pages](../GITHUB_PAGES.md)。

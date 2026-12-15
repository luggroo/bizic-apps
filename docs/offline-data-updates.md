# 离线资料与拼音规则更新

毕兹学堂从签名 APK 读取学习资料和键盘词表。维护者可以在两份本地 Git 仓库中更新来源、重建资料、对照新旧拼写，再发布应用。手机无需联网。发布清单放在构建报告中，记录一份学习 ZIP、两份键盘 TSV 和它们的来源。个人词库、使用次数、笔记和设置不在这些输入或输出路径内。

## 每个版本号回答什么问题

| 字段或输入 | 用途 |
| --- | --- |
| `dictionaryRevision` | ZIP 内 `offline-manifest.json` 声明的词典 Git 提交。核验相关工作树文件与提交对象的字节，排除暂存及未跟踪的发布输入。 |
| `contentVersion` | 网站准备程序对词条、语料及索引计算的 16 位十六进制摘要。两种语言首页版本、搜索 ID、完整词条、别名、文献和语料计数均须相符。首页样式可以单独改版。 |
| `spellingRulesVersion` | 带路径的 SHA-256，分别列出 `spellingEvidence` 中的映射/校勘资料和 `spellingPrograms` 中的转换程序。其他网站构建代码、键盘导入程序、C++ 输入核心各有分组摘要。运行时程序和表格的归属可以分别比较。 |
| `witnesses` | 分别对每条词的完整来源见证数组和记音记录计算摘要，再按词条 ID 汇总。地点、页码、原文、异写、调值、审订说明、推导方法及新增字段均参与散列。|
| `keyboardInputRevision`、`jointInputVersion` | 键盘仓库的输入提交，以及学习 ZIP、带表头 `words.tsv`、无表头 `northern-words.tsv` 三者的联合 SHA-256。两表同用 15 列顺序，`id` 标识候选，`word`、`diacritic` 分别保留叶氏和调符拼写。长按资料索引由这三份输入在构建时生成。 |
| `sharedSpellingAudit` | 只比较 `tujia`、`phonetic` 行中 ID 与 ZIP 搜索词条直接相符的两套拼写。记录完全一致、仅大小写有别、至少一种形式有别和无直接 ID。两边均保留原样。方言、异读、复合候选、借词和缺少书证的情况须分别解释。 |

`archiveSha256` 固定整份 ZIP 的精确字节。Git 提交可以停在不带该报告的上一提交，只要受检输入一字未变即可再次核验。摘要用来辨认和比较版本；首次采用一个新摘要时，需要可信来源的清单或独立重建。批准的历史输入组合可以复核；仅凭组合摘要无法证明两份 TSV 源自同一次词典生成，也无法裁定哪种拼写正确。

## 来源与转换

词典以 `site/data.json.gz`、`site/dictionary.json.gz`、标注文献和各调查点资料为依据。发布流水线先应用 `gloss-reviews.json` 的审订，再重算标为推导的 Brassett IPA、规范 IPA 显示，最后准备网站与离线索引。`scripts/test-offline-parity.py` 能把每一条打包词条、语料和文献原文与独立准备的网站逐字比对。检索索引和键盘的规范化字段用于查找；校勘时查看完整词条的 `attestations`、`notations` 和原页。

`site/xu-ipa-site-mapping.json` 的适用范围是《土家语语法标注文本》龙山资料。该表保留原书拼音、原音、条件、例词锚点、来源观察和限制。文件和说明须与 Git 原件逐字相同。改变其中的示例或表格后，还要核对实际执行 `xuSiteSpelling` 的 `longshan-texts.js`。Brassett 的不同来源有各自的数字调号，田氏资料含未定调和并列读法，南部资料按调查点处理。修订时保留来源 ID、方言、定位信息及原拼写，另记建议读法、证据和适用条件。不确定的分析继续保持不确定。

键盘构建的 `tools/site_spellings.cjs` 直接载入词典的 `notation-ui.js`、`notation-profiles.js`、`southern-notation.js`、`longshan-texts.js` 等模块，调用 `completeSpellings`、`yeToAccent` 和 `xuSiteSpelling`。`import_northern_words.py` 在混合方言词中选取有北部见证的形式。汉字候选和输入简码另有 `tools/data/orthography-*.{tsv,json}` 等编辑资料。新增拼音对应应先改适用的词典来源和规则，再用键盘适配器生成；汉字候选、排序和用户学习各有自己的依据。

## 在本地生成并验收

`DICTIONARY` 指向所选发布提交的干净词典工作副本。`KEYBOARD`、`REPORTS` 和 `FONT_ZIP` 分别指向键盘仓库、报告目录和已缓存的官方 Gentium Plus 6.200 字体 ZIP。所需 Node 包须已缓存在本机。既有准备程序从工作树读取文件，复现发布包时需使用相同的 Python、Node、pnpm、gzip 和字体版本。

```sh
set -eu
mkdir -p "$REPORTS"
cd "$DICTIONARY"
pnpm --dir scripts/mobile-compat --ignore-workspace install --offline --frozen-lockfile --ignore-scripts
python3 scripts/export-offline.py "$REPORTS/learning.zip" --font-archive "$FONT_ZIP"
python3 scripts/export-offline.py "$REPORTS/repeat.zip" --font-archive "$FONT_ZIP"
cmp "$REPORTS/learning.zip" "$REPORTS/repeat.zip"
sha256sum "$REPORTS/learning.zip"
```

审核词典导出及 TSV 差异后，把导出复制至键盘仓库的 `learning-content/learning.zip`，将 64 位 SHA-256 单独一行写入 `learning-content/learning.sha256`，与选定的两份 TSV 和索引生成器一起固定到 Git 提交。随后运行下列命令。生成和核验均检查 ZIP 每个文件的长度及 SHA-256，并核对原始资料、规则和 TSV。两者只读取这两个仓库；输出仅写入指定的报告路径。

```sh
UPDATE_TOOL="${UPDATE_TOOLS:-$DICTIONARY}/scripts/offline-update-lock.py"
DICT_REV=$(python3 -c 'import json, sys, zipfile; print(json.loads(zipfile.ZipFile(sys.argv[1]).read("offline-manifest.json"))["sourceRevision"])' "$KEYBOARD/learning-content/learning.zip")
test "$DICT_REV" = "$(git -C "$DICTIONARY" rev-parse HEAD)"
python3 "$UPDATE_TOOL" create --dictionary "$DICTIONARY" --keyboard "$KEYBOARD" \
  --dictionary-revision "$DICT_REV" --out "$REPORTS/offline-update-lock.json"
python3 "$UPDATE_TOOL" verify --dictionary "$DICTIONARY" --keyboard "$KEYBOARD" --lock "$REPORTS/offline-update-lock.json"
python3 "$UPDATE_TOOL" spellings --lock "$REPORTS/offline-update-lock.json" \
  --out "$REPORTS/spelling-differences.json"
python3 "$UPDATE_TOOL" compare "$PREVIOUS_LOCK" "$REPORTS/offline-update-lock.json" --review-spellings
```

最后一步逐项列出来源、程序、资源和词表变化。它会列出新出现、形式改变、已解决和失去可比性的拼写差异。新增差异、原差异失去对应，或新增无直接 ID 的词形会以非零退出码提示编辑复核。根据来源审校后，可以保留有依据的不同表示并批准新的完整清单。完整 ZIP 含 JavaScript、HTML 和 SVG；本版所有资料和程序都随 APK 更新。

`threeInputBytesChanged` 表示学习 ZIP 或两份键盘 TSV 的字节发生变化。`indexBuildCodeChanged` 表示生成长按资料索引的程序或构建入口发生变化。修订来源判定逻辑时，三个输入即使相同，也可能生成不同的索引。交付的实际索引字节需要再从 APK 逐项核对。

核验既有出货版本时，可把 `UPDATE_TOOLS` 指向较新的维护工具工作副本，同时让 `DICTIONARY` 对应 ZIP 中的发布提交。例如，本次学习 ZIP 固定于 `9a73174350c3daeffa89ff237690b0431a37e4f4`。后续工具和文档的提交只用于生成报告，已签 APK 的词典来源和原清单可继续按原提交核验。

### 重新生成键盘词表

在独立的键盘工作副本中操作，保存当前两份 TSV 作对照。`DEMO_DIST` 是已核验的本地演示词表目录，至少含 `words.js` 和 `dialect-data-LICENSE.txt`。保留使用的故事词表、汉语读音、原始授权和任何明确批准的词频覆盖。完整导入器使用这些资料以及词典的同一 Git 提交。程序记录实际 `sourceRevision`、读取文件的 SHA-256 和核心 TSV 的输出 SHA-256。对于脱离 Git 的资料副本，用 `--dictionary-git "$DICTIONARY" --dictionary-revision "$DICT_REV"` 逐字核对。缺少 Git 见证的快照会明确留下空提交号。

```sh
cd "$KEYBOARD_BUILD_COPY"
ASSETS=shared/bundle/Assets
python3 tools/import_words.py "$DEMO_DIST" --dictionary-site "$DICTIONARY/site" \
  --dictionary-revision "$DICT_REV" --out "$ASSETS" --web "$DEMO_DIST/ranking.js"
python3 tools/import_northern_words.py "$DICTIONARY/site"
git diff --stat -- "$ASSETS/words.tsv" "$ASSETS/northern-words.tsv"
git diff -- "$ASSETS/words.tsv" "$ASSETS/northern-words.tsv" > "$REPORTS/keyboard-regeneration.diff"
```

先对照 ID、词形、调符、义项、候选和词频，再决定哪些变化可以入库。对两份新生成的正式 TSV，还可将独立生成结果、相同输入及 `licenses/tujia-frequencies.json` 交给 `verify --rebuilt-lexicons "$KEYBOARD_BUILD_COPY/shared/bundle/Assets"`，核对词典提交、输入摘要和两表字节。只有实际从另一干净副本运行生成程序，才构成独立重建。既有核准词表保留原文件、历史来源记录和差异，避免以一次重跑覆盖编辑或频率调整。

### 已有黄金样例

在词典仓库运行下列七组本地测试。它们分别覆盖北部拼写边界、各调查点的原记音对应、南部韵母对立与异读、田氏未定调、Brassett 原始声调及 IPA 规范化。

```sh
cd "$DICTIONARY"
for suite in spelling-boundaries notation-pairs southern-notation southern-source-rimes tian-notation brassett-ipa ipa-normalize; do
  node "scripts/test-$suite.cjs" || exit 1
done
python3 scripts/test-offline-update-lock.py
python3 scripts/test-offline-parity.py "$PREPARED_SITE" "$REPORTS/learning.zip"
cd "$KEYBOARD"
python3 tools/test_import_words_provenance.py
bash tools/test-core.sh words
```

`tools/test-site-spellings.py "$DICTIONARY/site" "$DEMO_DIST"` 还对照网站转换函数、键盘叶氏/调符拼写、山歌和故事选词。它需要与被测两表同版的 `words.js`、`story-words.js` 和 `ranking.js`；演示目录来源不同会在词频或故事本字阶段报错。打包验收应另在两种实际 APK 上运行键盘仓库的 `qa/verify-apk.py`、长按资料回归和断网设备测试。

## 已出货基线

词典 `7ca9e447a2ec8d249c566501da80913680499729`、键盘上次可执行源码 `cbbb34e177dff46883ddfd12cf92c4e18a915e98`，后续 `ec1ae0d79240f2d0a7c1d4742d9577540b29d94f` 只改 QA。学习 ZIP 的 SHA-256 为 `09bf220b30dceda31224d6328c16182dbfacb277964667b378c41cf06e55cf39`。共有 16,577 个词条、29,102 条来源见证。核心表 37,694 行，补充表 14,640 行。

| 同 ID 的叶氏与调符拼写 | 完全一致 | 仅大小写不同 | 至少一种不同，待按来源复核 | 无直接 ID |
| --- | ---: | ---: | ---: | ---: |
| 核心表的 526 个土家语候选 | 350 | 0 | 0 | 176 |
| 北部补充表 | 12,118 | 41 | 247 | 2,234 |

逐条报告可用 `spellings` 从清单再生。例如 `stedt-rn-127225` 的键盘形式为 `angxbixtax / āngbītā`，读本显示 `anxbixtax / ānbītā`。二者有可追溯的记录。对无直接 ID 的扩展词、派生候选、复合输入不做显示词相似度联结。

使用仓库内现存演示词形、许可及默认输入重跑旧导入器，北部补充表逐字节相同。核心表有 49 行在候选字、别名、字频、推荐字或字单元上不同，词形和调符拼写相同。旧词频文件也保留了更早的来源 URL，当中的 `words.js`、`story-words.tsv`、`mandarin-reading-aliases.tsv` 哈希与现存本地输入不同。该基线是批准保留的历史词表；完整同源生成仍有这些差异待核实。

## Android 联网自动更新版

默认构建的四种 APK 共用既有包名 `biz.tujia.ime`。构建时加 `-PautoUpdate=true` 选择联网源码和权限清单，配合 `-PkeyboardOnly=true` 构建独立输入法。联网包名为 `biz.tujia.ime.online.{academy,keyboard}.{handwriting,typing}`。每个包使用自己的应用 UID 和私有文件目录。发布作业用 aapt 检查最终包名、网络权限、服务，并扫描 DEX 确认下载组件仅进入联网版。

联网版优先从 Gitee 的 `luggroo/bizic-dictionary` 下载 `language-data-v1` Release。连接失败、缺少附件、清单或 ZIP 校验失败时，转到 GitHub 同名仓库重新取清单并验签。Gitee 清单有效且设备已是最新时即结束检查。若镜像发布时间晚于 GitHub，设备要等镜像同步后才能看到新版本。主分支相关输入变化后，发布作业使用 Android 读本快照、候选词表投影及长按索引生成器生成四份 ZIP。签名清单绑定渠道、资料序号、压缩大小和 SHA-256。联网包内置经 SHA-256 指纹核对的正式发布证书，使用其公钥验证清单。资料序号取完整仓库当前提交的第一父链长度，正式联网构建使用完整克隆。改变文件格式、原生引擎或网页程序时需发布兼容的 APK，格式不兼容时使用新的资料渠道。

后台任务只发送下载请求。学堂页面继续使用本地 WebView 来源，词库、例句、长按索引和参考语法使用同一 ZIP。构建时将语法脚本中的章节、例句及译文导出为 JSON；客户端按内置变量名读取数据。Android 任务验证签名、序号、大小、摘要和文件类型后，在应用私有目录原子替换 ZIP。现有进程持有已打开的版本，避免一次输入或阅读过程中混用索引。个人词库和诊断记录单独存储。

验证联网 APK 时，在既有的 `keyboard/qa/verify-apk.py` 参数中加 `--online`，并提供 `--aapt`。验证送审 APK 时使用默认的离线检查；送审件的包名应为 `biz.tujia.ime`。外部文献链接沿用确认后交给系统浏览器打开的行为。

### Gitee 镜像发布

目标仓库须公开。首次发布时，如果仓库为空，作业会创建仅含说明文件的 `android-language-data` 分支，以便创建 Release 标签。在 GitHub 的 `android-release` 环境中设置有目标仓库写入和 Release 发布权限的 `GITEE_RELEASE_TOKEN`。发布工作流先完成 GitHub Release，再把相同的四个 ZIP、可选补丁、Gitee 续传分片和签名清单上传至 Gitee，逐个用公开下载地址核对大小和 SHA-256。缺少令牌时，工作流记录警告；GitHub 渠道仍可用。令牌仅用于发布作业。

### 增量下载和故障排查

发布作业只比较同渠道上一次发布的 ZIP。对压缩数据逐文件计算 SHA-256，将相同内容的偏移和长度、新内容以及原始 ZIP 头和目录合成一份 `.delta`。只要存在有效的上一版就生成补丁。设备已有对应基准且补丁通过验签时，优先取补丁，即使它比整包大。已开始的整包回退下载继续续传。旧清单的 `record`、`signature` 保持原格式。可选的 `delta` 包含基准序号、字节数、SHA-256，`deltaSignature` 对 `record + " " + delta` 验签。旧客户端忽略这两个字段。镜像先上传并核对 ZIP、补丁和分片，最后更新清单。

联网 APK 使用发布工具生成同一格式的 `assets/content-v1.zip`，外层按 ZIP_STORED 存储。`content-v1.idx` 只记录文件名和偏移。进程直接从 APK 定位并解压所需条目，不在私有目录复制初始包。词库、候选预览、词典索引、读本数据及已转换的语法脚本均只打包一次。自动刷新离线读本的提交沿用其父提交的资料序号和已验证快照。

首次更新可直接用内置 ZIP 应用对应补丁。若私有目录有更新的版本，则以该版本为基准。跨过基准版本、缺少可用补丁或重建校验失败时才回退到完整 ZIP。正常更新只有清单和数据两次请求。清单里 `segments` 为 `"1"` 时，大于 1 MiB 的 ZIP 和补丁在 Gitee 还各有一套分片。首次传输按原文件连续写入。后台任务以 8 分钟为一轮，按签名摘要保留进度，请求系统按线性退避重新调度，实际间隔由系统决定。下一轮从第一个未完成的 1 MiB 块开始，可能重传上轮末尾不足一块的字节。已完成的块在同一版本中复用。每个分片请求都是普通 GET，不依赖 HTTP Range 或 GitHub。

`文件名.seg序号` 从 0 开始。前面是数据，后面是对 ASCII 前缀 `segment-v1 <整份文件的 SHA-256> <序号>\n` 加该段数据的签名。客户端按总长推算最后一段的长度，验签后才覆盖未完成的尾段。若一轮连一个分片都无法传完，可能需要更好的网络。旧清单或 GitHub 仍可按 HTTP 206 续传，若服务器忽略 Range 则重新下载。

联网版在学堂首页或独立输入法的更多设置页显示下载百分比。分母为本次实际选取的补丁或完整 ZIP 大小。暂停时只计入已保存的字节，校验和重建期间单独提示，成功后隐藏。进度文件只含状态和百分比，读本通过应用私有目录监听变化，无需额外联网。

补丁验签和下载校验通过后才读取复制指令。重建文件必须通过完整 ZIP 的签名摘要、版本、必备条目、路径及解压大小检查，才会原子替换当前文件。补丁失败时可能多传一次补丁。应用启动、查词和键盘输入不等待更新。

- 运行 `python3 keyboard/qa/test_content_delta.py` 在 JDK 17 或更新版本上做本地自测。比较真实发布包时，先执行 `python3 keyboard/tools/content_delta.py previous dist`，再执行 `python3 keyboard/qa/test_content_delta.py previous dist`。两个目录分别放同名旧、新 ZIP。发布作业会用客户端代码逐字节核对每个补丁的还原结果。
- 用 `adb logcat -s ContentUpdates` 查看所选渠道、补丁基准、传输大小和回退原因。先核对清单的版本和摘要，再检查镜像是否缺附件或返回错误区间。签名失败时保留原有证书校验。
- 需要临时关闭增量发布时，将 GitHub Actions 仓库变量 `DISABLE_CONTENT_DELTAS` 设为 `true`，重新运行语言资料发布作业。清单不再列出补丁，已有附件也不会被选用。删除变量即可恢复。

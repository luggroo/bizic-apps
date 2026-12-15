# Bizic 单仓迁移核验记录

迁移在词典仓库的 `migration/bizic-platform` 分支进行。成果和发布状态分别记录。网站域名、旧版 APK 和历史 Git 提交都是可独立恢复的基准。[迁移 PR #20](https://github.com/luggroo/bizic-dictionary/pull/20) · [公开站点](https://tujia.biz/) · [0.4.6 历史下载](https://github.com/luggroo/bizic-keyboard/releases/tag/v0.4.6)

## 代码和数据的归属

| 路径 | 责任与构建产物 |
| --- | --- |
| `site/`、`scripts/` | 词典、语料、书目、南北部记音和审订规则。网站索引、译者契约及离线读本共享数据准备步骤 |
| `site/spelling-converter/` | 转换器的 engine.js、rules.js、ui.js、ui.css 唯一源。Android 构建直接取这四个文件；原有 HTML 和原生桥接负责本地 WebView |
| `keyboard/shared/` | C++17 候选引擎。Gradle 构建 JNI，Swift Package 提供 iOS 接口，WASI SDK 25 构建浏览器 WASM |
| `keyboard/app/`、`keyboard/shared/bundle/AppleKeyboard.swift`、`site/keyboard/` | Android InputConnection、手写和输入法生命周期，iOS 的 textDocumentProxy，以及浏览器的 DOM 事件与编辑器，各由对应平台处理 |
| `keyboard/tools/`、`keyboard/shared/bundle/Assets/` | 从来源数据及审订差异生成北部紧凑候选。保留输入法专属的汉字、词频、预测、手写、词形与短释义 |
| `offline/`、`scripts/export-offline.py`、`keyboard/gradle/` | 由当前前端源码生成 Android 读本，进行转译、清单、哈希和文件路径核验。保留本机导航及受限来源，排除 PDF 和出版物全文 |
| `.github/workflows/`、`Makefile` | 词典、网站、输入引擎、浏览器、Swift、四种 Android 包、升级及正式签名独立运行 |

迁移删去了 Android 中四个转换器文件的副本和修改旧 ZIP 内 JavaScript 的脚本。公开转换器目录、Swift Package 与 Gradle 目录均保留原路径。离线恢复构建使用发布版 0.4.6 快照；普通构建从当前源码导出。[构建及恢复命令](../input-method-sync.md)

## 提交、数据和开放 PR

- `44c665f` 保存首次取样。非压缩合并 `f292a2f` 导入键盘历史，导入时 `keyboard/` 树与原仓库根树相等。词典后来加入龙山归并；`95b70e3` 和 `dbfcfff` 分别纳入最新网站缓存和键盘快照提交。龙山归并核验时的主分支分别是词典 `4716a56`、键盘 `38e6cf5`、译者 `f61d2da`。[原始基线](baseline.json) · [龙山归并后基线](longshan-baseline.json)
- `8e3d327` 纳入词典离线分发 PR #12 的提交历史。键盘 PR #76 的实验语音输入保持独立。[词典 #12](https://github.com/luggroo/bizic-dictionary/pull/12) · [键盘 #76](https://github.com/luggroo/bizic-keyboard/pull/76)
- `5987110` 统一转换器，`7ab8140`、`b4ed2e2` 生成并复核输入候选，`c7007a2`、`1971ca8`、`d354dae` 将网站、离线及 APK 构建接入同一检出。工作流从 `8a2c88a` 起分离；`ee476d5` 加入跨版本系统状态检查。
- 网站有 25,129 个规范词条、26,614 个别名、501 条语料和 154 个来源。迁移开始时有 34,696 个规范词条和 17,047 个别名。逐一追踪龙山归并后的指向，原有 51,729 条展开文献记录和 9,034 个例句关联都能在相应目标词条找到。
- 北部输入词表 36,660 行逐字节复现。源词条下的不同文献可有各自的候选汉字和释义。已记录 5,378 处行级覆盖、22 行补充和四行排除。Swift 检查分别核对词表推荐字和已审候选归并，例如 w958 推荐「迹」，0.4.6 中输入 jir 后与 w957 合为「及」。`76027e2` 将这两项行为纳入测试。
- 译者仍为独立仓库。静态导出通过 schema v1 身份与来源检查，共 31,364 个原始条目、42,204 条原始文献记录、765 个分片、209,509 行查询索引。独立的测试修订用既有契约逐一验证旧分片中的身份与归属。原固定快照与当前词典均已通过；全套 128 项通过，3 项跳过。[译者 PR #5](https://github.com/luggroo/bizic-translator/pull/5)

词典主分支 `5e69261` 已合并 #21，将保靖阳朝、碗米坡的两条 dāhā「打架」（ta⁵⁵xa⁵⁵）词源判断改为未分类，移除了半借标记和相应注释。原记音、调查记录和键盘候选仍在。旧键盘 #84 由提交树完全相同的 #85 接替；键盘主分支 `4342202` 已合并 #85。迁移分支纳入词典和键盘两边的提交历史，读本从前端源码重建。借词审订测试通过，36,660 行紧凑候选仍逐字节相同。更正后两端数据版本为 `4226a8f7dae22e7c`。[词典 #21](https://github.com/luggroo/bizic-dictionary/pull/21) · [键盘 #85](https://github.com/luggroo/bizic-keyboard/pull/85)

## 构建及运行验证

| 检查 | 实测结果 |
| --- | --- |
| 网站与 Android 读本 | 龙山基线通过 630,500 项对照；dāhā 更正后通过 630,496 项对照，涵盖 IPA、拼写、借词、语义标签、查询和词性过滤。126 批词条、224 个包内文件通过核验 |
| 同输入重复导出 | `1a879db` 的两次读本 ZIP 逐字节一致，SHA-256 为 `c8b1d8eaa36ae38b93db4cbedbf9f28a89b526040a9adb8f93a52ed7bebe23b1`。后续提交号进入 manifest，跨提交产物可能不同 |
| C++17、JNI、WASM 和 Swift | 本地原生引擎测试通过；WASM 字节与 0.4.6 相同，SHA-256 为 `ac1b5638b3cb403247ca3d1af1698c076faac31644b8269be4c371de4b890f92`。完整解压浏览器包一致。Swift 12 项在 Linux 和 macOS 通过 |
| 网站界面 | 静态读取、站点地图 13,192 个链接、移动导航、Web 键盘及转换器均有通过记录。词条 w1392 的 390px 和 1280px 弹窗分别与归并后的上游截图逐像素一致。桌面整屏背景在基线的连续截图之间也会变化 |
| Android 构建 | 四个 release 变体在本地构建，包体、模型、原生库、启动入口及权限已核对。托管 APK、lint、读本与浏览器引擎作业通过；33 项 Python 资产和数据测试通过 |
| Android 升级 | API 28 和 35 用同一张临时测试证书从 0.4.6 源码构建的旧版覆盖升级至候选。验证用户词频、偏好、诊断记录，以及系统启用并选中的 IME。API 28 和 35 还通过真实键盘界面学习了自造词，升级后可继续选词并打出保存的叶氏拼音。正式签名包升级须由受信任发布作业验证 |
| Android 输入流程 | API 24、28、35 安装成功并能实际编辑。旧测试预期手写「三」自动输出 sangx，设备输出 sanx。发行版的手写声调表列出 sanx、sanv、sanr、sanf；在 API 28 上，已签名的 0.4.6 公开 APK 也实际输出 sanx，复现了同一个旧断言失败 |

[升级后实际输入与个人词库](https://github.com/luggroo/bizic-dictionary/actions/runs/46941652415) · [跨平台构建及升级记录](https://github.com/luggroo/bizic-dictionary/actions/runs/46934834301) · [原版 APK 对照](https://github.com/luggroo/bizic-dictionary/actions/runs/46935134248) · [更新后设备测试](https://github.com/luggroo/bizic-dictionary/actions/runs/46935246725)

66 个网站准备及测试步骤也在迁移前后进行了对照。补充脚本仍有既有失败，涉及旧 VM/DOM 测试环境（cleanup-equivalence、grammar-pages、share-links）、旧 Chromium 启动测试的等待超时，以及 han-tujia-import、loanword-browser、loanword-spelling-browser、spelling-display、typography 的断言。后者中包括借词分类 mixed/whole、wótú/wótū 的拼写及 9/7 个排版元素。独立的 Playwright 语法滚动已通过。龙山版本的通用离线读本在 Chromium 中完成全套导航、读词、语法、语料、记音和设置测试，共加载 138 个本地资源，外部请求、缺失文件、JS 和 CSP 错误均为零。上述失败继续单列，语言审订保持原样。

词典 #22 将南部 Tian 86 来源中相应的记号统一显示为 ħ，并保留原始记音。网站和 Android 的 IPA 补全表逐字节相同。迁移分支已用更新后的数据重新生成学堂读本并通过同步检查。旧键盘配套分支的手写版和打字版 release 构建均已通过。[词典 #22](https://github.com/luggroo/bizic-dictionary/pull/22) · [键盘 #89](https://github.com/luggroo/bizic-keyboard/pull/89)

## APK、签名及发布

下表以字节计。0.4.6 为从公开发行页下载的签名包，0.4.7 为 `5a2c1e5` 本地构建的未签名候选（versionCode 22，上一版为 21）。签名及打包元数据影响最终下载大小。

| 版本 | 0.4.6 已签名 | 0.4.7 未签名 | 差值 |
| --- | ---: | ---: | ---: |
| 学堂＋键盘，手写 | 86,757,149 | 86,945,004 | +187,855 |
| 学堂＋键盘，打字 | 20,044,177 | 20,236,604 | +192,427 |
| 独立键盘，手写 | 71,357,214 | 71,341,791 | −15,423 |
| 独立键盘，打字 | 4,644,242 | 4,633,391 | −10,851 |

四个历史 APK 都通过发行 SHA-256 与 apksigner 检验。共同证书 SHA-256 为 `76a10e80a87bd4a6e5eab23767a303e5c8f7652eaaaa741df10f4c905f20773b`。四包证书的 subject 均为 `CN=Android Debug, O=Android, C=US`，正式签名校验固定上述完整 SHA-256 指纹。候选保留 `biz.tujia.ime/.TujiaIme`、minSdk 24、受限 WebView 和独立 `:learning` 进程。四个变体均无 INTERNET 权限；打字版排除手写模型，独立键盘排除学堂读本。

旧键盘仓库保留原签名密钥，四项签名凭据也已写入词典仓库的 `android-release` 环境。该环境只允许 `main` 分支。词典仓库已用这些凭据签署临时 JAR，签名证书的 SHA-256 与 0.4.6 四个公开 APK 完全一致。[凭据复制记录](https://github.com/luggroo/bizic-keyboard/actions/runs/46946812254) · [目标仓库验签记录](https://github.com/luggroo/bizic-dictionary/actions/runs/46947208862)

0.4.7 的四种 APK 均使用原证书签名，已在 API 28 和 35 上验证覆盖升级，并在原键盘发行页公开。发版工作流把签名、升级验证和附件校验集中到一次运行。它可用 `BIZIC_KEYBOARD_RELEASE_TOKEN` 发布经校验的附件，也可供维护者下载后上传。0.4.6 和既有网站部署分别作为回退点。[0.4.7 发行](https://github.com/luggroo/bizic-keyboard/releases/tag/v0.4.7) · [签名和升级记录](https://github.com/luggroo/bizic-dictionary/actions/runs/46991159291) · [签名工作流](../../.github/workflows/sign-android.yml)

上游词典主分支 `4716a56` 的 Pages 部署成功。线上契约 `data_version=f8e8b9f0d1c2a9b2`，公开词条 w1392 返回 HTTP 200。这次部署来自原主分支。迁移 PR 仍待合并。[Pages 部署](https://github.com/luggroo/bizic-dictionary/actions/runs/46935065128) · [线上契约](https://tujia.biz/text/contract.json) · [词条 w1392](https://tujia.biz/text/entry/w1392.html)

API 24、28、35 的真实 WebView 均已在飞行模式下运行学堂，检查首次隐私披露、字典搜索、原生设置、语法和语料。API 35 发现原生层偶尔在新文档出现前查询主题，产生 JavaScript 异常。`a837e0c` 将此时的主题和语言回退至系统值。三个 API 的学堂测试在该修复后全部通过。API 28、35 的 IPA 设备回归也已通过。核心输入流程中，旧断言假定输入 ga 时「夹」排第二，实际第二张卡为「嫁／坡」。在公开签名 0.4.6 和迁移 APK 上独立复现。更新了排序测试，将「夹」的词义核对移到它实际出现的候选页。该场景中纯汉语候选的前两项「加、肉」也已在两版上独立核实。[原版纯汉语候选测试](https://github.com/luggroo/bizic-dictionary/actions/runs/46941320403)[已签名版本对照](https://github.com/luggroo/bizic-dictionary/actions/runs/46937241406) · [核心输入复测](https://github.com/luggroo/bizic-dictionary/actions/runs/46938767904) · [IPA 设备检查](https://github.com/luggroo/bizic-dictionary/actions/runs/46937276571)[学堂和输入法日志](https://github.com/luggroo/bizic-dictionary/actions/runs/46935630920) · [修复后重测](https://github.com/luggroo/bizic-dictionary/actions/runs/46936644468)

## 大文件与后续切换

| 类别 | 处理 |
| --- | --- |
| 语言资料与人工审订 | 保留原始压缩词典和语料、释义审订、词形归并、键盘专用汉字及读音。译者原始条目和读本规范词条属于不同统计层次 |
| 模型和第三方依赖 | 保留两个各 8,314,280 字节的 ONNX 模型分片，清单固定模型与字符映射摘要；手写、方言数据、ONNX Runtime、OpenCC 和 pako 的许可说明仍在相应目录 |
| 可再生资源 | 读本和索引从源码生成；保留一个 16,819,189 字节的已发行恢复 ZIP。紧凑词表与浏览器资产仍可离线使用，CI 核对其内容及来源 |
| 发行包和 QA 证据 | APK 保存在原发行端点，调试及设备证据由 Actions 提供。原有翻译实验压缩包、评估及手写对照保留其历史记录 |
| 预测数据 | 已复现发行版音节二元表。重新训练的预测样本产生不同的排序，原有排序与人工数据继续随版本固定。完整替换依赖历史示例数据的导入器、采用新一轮训练结果，需要单独核对预测质量 |
| 切换 | 词典主分支继续独立部署 tujia.biz，迁移分支尚未部署。合并、原证书发行、仓库更名及旧键盘 README 和工作流切换均须在相应关键验证成功后执行。更名时须核对 Pages 自定义域名、译者定时任务中的仓库/API 地址、原始文件地址和发布凭据；保留原仓库名的 GitHub 重定向。当前名称可用性检查未找到公开的 luggroo/bizic-platform 仓库，更名前应复查；仓库所有者也可在 Settings → General → Repository name 中输入 bizic-platform 并选择 Rename |


0.4.7 的四种 APK 已从原地址下载并通过校验。新平台完成生产切换后，合并旧仓库的退役 PR。`bizic-keyboard` 默认分支将保留指向 Releases 和开发仓库的 README，后续版本由主项目发布到同一地址。Git 历史、标签、已发布附件和实验语音分支继续保留。[旧仓库退役 PR #88](https://github.com/luggroo/bizic-keyboard/pull/88)

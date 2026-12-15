# 与已合入 #115 的主线做集成测试

本次使用 [main 的 1eac350](https://github.com/luggroo/bizic-dictionary/commit/1eac3500831588eb91d71ea1f5c970f3cb470351) 和 [实验提交 878b70d](https://github.com/luggroo/bizic-dictionary/commit/878b70dac50dea655702f82f17ce01ea6cadcf7e)。原 [#116](https://github.com/luggroo/bizic-dictionary/pull/116) 仍基于 #115 的开发分支。直接将实验头与主线做三方合并会得到 14 个冲突文件。用初始基点 `f099983` 提取实验增量再套到主线，剩下 6 个 Rime 文件冲突。本分支包含解决后的代码，保留主线的新词条依据、许可文件和离线快照。没有修改主线或工作流。

## 合入前应考虑的差异

1. 正式 Android 构建仍用原引擎。新会话只对显式开启实验的 Debug 构建生效。默认 Web 引擎重建后解压内容与主线逐字节一致。
2. “吃糖”会排在“池塘”等已收录的同音项后。原生和标准包都能翻页选到所有 480 个输入的目标。标准包有 3 个键串的目标没进前六项，分别为 `chitang`、`naxie`、`zhaoji`。原生适配和独立核心还包括 `duxin`、`yangyang`。回放先检查首屏，再用独立进程枚举全菜单，不把后页结果算作首屏命中。
3. 与原实验 4,364 个样本逐项对照，所有原始输入仍在。原 122 个宾动输入中，`maimi` 的“米”按 #115 最终采用的词条 w2706 从 `mì` 变为 `zǐhxě`。另有一项无调词形退到第二页。输入 `qima` 时，前六项都对应“骑马”，w1795 的 `qímā`（怎么）由第 2 位降到原生第 10 位、标准包第 7 位。此次保留主线整词顺序。
4. 以最初的旧 Lexicon 为基准，独立核心有 32 项无调排序回归，标准包有 70 项回归，其中 4 项来自人工样本。这些回归在初版实验已有。独立核心仍有 3,835 项差异未验证优劣。建议继续保留原引擎默认路径。

## 实测结果

[四路回放的统计](diff/integration-summary.json)来自同次检出的 4,753 条输入。构建与其他测试并行执行，计时仅用于诊断。请勿把这次的并行计时与单独运行的性能数据直接比较。

| 检查 | 结果 |
| --- | --- |
| 固定提交与注释 | 桌面和 iOS 兼容包、原生适配各 99/99，含初版 68 项 |
| 宾动目标全部可选 | 独立核心、标准 Lua 和原生适配各 480/480，包含原 122 个输入串 |
| 宾动首选 / 前六项 | 独立核心与原生 457 / 475，标准 Lua 458 / 477，分母均为 480 |
| 宾动后接“了” | 预览词表、标准 Lua、原生适配各 418/418 |
| 独立核心与原生适配首屏和提交 | 4,753/4,753 一致，其中含固定 60 组基线、18 个人工样本、2,048 个全调和 2,048 个无调样本 |
| 旧引擎与会话专用接口元数据 | 18 组、389 个候选无差异 |
| C++ 与 Android | 默认和实验 JNI、537 个词条、33 项 Python 检查通过。默认手写模型 3,565 字形检查通过 |
| Web 和 Swift | WASM、Chromium 选词、385 个前缀核对、14 项共享样例、Linux Swift 13 个测试通过 |
| 离线读本 | 30,801 词、27,087 个别名、5,240 条语料，797,573 项比对通过 |
| 规则投影 | 初始与最终 #115 基准各完成 573 次后缀查询、13 项 IPA 核对。原有两处 Android IPA 差异保留 |

主线给整词附加的分解信息现在只用于核对后缀宿主。例如 `chifan-lie` 保留“吃饭”整词 ID，使用 w684 判定后缀。推测组合继续按宾语、动词顺序保存两个 ID。多义连打 `mairoulie` 可选择买肉和卖肉。候选注释中只显示简释、必要的 ‹组› 和后缀释义。

## Android 覆盖安装预检

下载并核验了四个已发布的 0.4.13 离线包。包名均为 `biz.tujia.ime`，versionCode 为 28，证书 SHA-256 为 `76a10e80a87bd4a6e5eab23767a303e5c8f7652eaaaa741df10f4c905f20773b`。

用 Gradle 的本地初始化脚本在本轮试构建中将 versionName 临时设为 0.4.14，versionCode 临时设为 29。四种离线 Release 均通过 `verify-apk.py` 及 16 KiB 对齐检查。使用离线 Gradle 缓存和 `package*Release` 任务，未验证 Android Lint。集成测试通过后，签名候选构建采用 0.4.14 / 29。

| 未签名试构建 | 纯输入法 | 学堂 |
| --- | ---: | ---: |
| 无手写 | 7.47 MiB | 29.82 MiB |
| 手写 | 71.08 MiB | 93.44 MiB |

上述试构建只检查包内容。正式签名和覆盖安装结果由独立的签名工作流记录。测试证书不能覆盖正式版。不要为试包卸载已安装的正式版。

仓库的 `android-release` 环境只允许 main，`sign-android.yml` 要求 versionCode 高于已发布版本。手动签名工作流的 `publish=false` 只控制 APK 发布。推送本次改动到 main 还会触发独立的 Pages、语言数据发布及快照刷新流程。本次只在隔离分支测试，没有触发这些流程。

## 复现

在 [实验说明](README.md) 中按最终 #115 快照检验规则。旧引擎继续固定在 `f099983`。运行以下命令时，使用同一检出、WASI SDK 25、真实 librime 和 librime-lua。

```sh
make test
make test-session
BIZIC_EXPERIMENT=1 bash keyboard/tools/test-core.sh words
bash keyboard/rime/test.sh
bash keyboard/rime/native/test.sh
BIZIC_PACKED=1 bash keyboard/rime/native/test.sh
python3 -B keyboard/experiment/diff/run.py "$(mktemp -d)/replay"
make check-sync
python3 scripts/test-offline-parity.py build/data keyboard/build/platform-reader/learning.zip
bash keyboard/tools/web-demo/build-session.sh
node keyboard/tools/web-demo/test-session-browser.cjs build/bizic-session/ov.png
```

测试时先生成 data 和 offline，更新同步清单后复用了已生成的两套输入执行校验。回退时保留 main 原检出，跳过本分支即可。

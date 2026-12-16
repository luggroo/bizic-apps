# 龙山福石土家语离线合成 · Kokoro 云希

从仓库根目录先运行 `make fetch-data`，准备词库和记音资料。模型与声音文件另按下文安装。

用词条 ID、带调叶氏拼音、标调拼音、Brassett 拼写或 IPA 生成 24 kHz 单声道 WAV。每个 WAV 旁边有一份同名 JSON，记录原始输入、词界、规范 IPA、模型符号与输入 ID、近似映射、时长、音高测量和音频 SHA-256。程序只在本地运行，不接管词典网页的播放按钮。

## 从仓库根目录开始

需要保留同一份仓库里的 `site/` 脚本和读音表。仅检查拼写时，安装 Node.js 18 或更新版本并运行 `node tts/kokoro/test-frontend.cjs` 即可。合成使用 Python 3.12 和 ONNX Runtime CPU。以下为 Linux 或 macOS 命令。

```bash
cd tts/kokoro
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r build-requirements.txt
python prepare.py --download
python check.py --audio
python say.py "ngaf，hxix sir" -o output/example.wav
python say.py --notation ipa "ŋa²⁴" -o output/ipa.wav
```

首次安装和下载需要联网。准备脚本校验上游文件，重建三张 ONNX 图，核对其 SHA-256，再写出 `assets.json`。完成后可离线运行 `python say.py`。已有环境也可使用 `./run.sh` 或 `run.cmd` 调用。保留 `r5/` 中全部图和原文件名，编码器与响度图直接引用主图中的张量。请使用普通 Python 模式，`-O` 会禁用断言检查。

## 按词条合成

在仓库根目录另外运行一次 `make data`，生成阅读器使用的 `build/data/prepared/core.json.gz`。词典更新后重新生成。下列命令在已激活上述虚拟环境的仓库根目录运行。

```bash
make data
node tts/kokoro/test-frontend.cjs --entries
python tts/kokoro/say.py --entry w2306 -o tts/kokoro/output/money.wav
python tts/kokoro/say.py --entry w2 --form biev -o tts/kokoro/output/biev.wav
```

`entry.cjs` 用阅读器的方言分类和合并 ID 索引查找龙山词条，从审订显示层选择可独立朗读的叶氏拼音。有多种词形时程序列出候选，需用 `--form` 指定。无法解析的读法会报错。此入口按显示拼写合成，不还原原始文献录音。方言资料和引文原记音保持原样。

## 文本和韵律

以下命令在 `tts/kokoro/` 中运行。

```bash
python say.py --notation accent "ngá"
python say.py --notation brassett "ga2-lie1"
python say.py "laiv biev gir" --biev-ms 75 --speed 1.0
python say.py "genvgenv | *suxqir ~hxer" --gap-ms 200
python say.py --help
```

- 用空格分词，标点或 `|` 分句。`*` 和 `~` 放词首分别表示加强和减弱。单独成词的 `biev` 紧接前词，默认给元音增加 75 毫秒。分句边界阻止附着。
- `frontend.cjs` 复用[词典拼写转换器](../../site/spelling-converter/engine.js)和[龙山默认 IPA](../../site/ipa-normalize.js)。不同文献的调值别名归入共享的四个调类。叶拼 `yix` 使用转换器的默认读法，需要区分 `i⁵⁵` 与 `ji⁵⁵` 时可直接输入 IPA。
- 遇到显式转换表以外的完整叶拼词形，例如 `hanf`，程序会调用[阅读器的龙山代表音](../../site/word-entry.js)。只接受所有音节均带已知调值的结果，使用这条路径的词在 JSON 中标为 `via: "entryRepresentative"`。代表音由规则推导，不能当作该词的田野记音。
- `f` 的试验音高曲线先降后升，`v` 在词尾或 `r` 前有较明显的下降，其他位置保持较高。`general/phrasing.py` 和 `general/transfer.py` 处理连续语流、四音节重复、介音时长和合成后音高反馈。调形控制只影响合成。
- 规范 IPA 与声学近似分开记录。例如 `hxix` 的目标音段为 `ɣɨ`，`sir` 的目标为 `sɿ`，后者在云希模型中暂借 `sɨ`。低元音鼻韵尝试向 `aŋ` 过渡。能编码不代表听感正确。
- `check.py --audio` 检查资源哈希、模型词表、文本规则和真实合成时长。`scripts/test-default-ipa.py` 从仓库根目录运行，检查修改共享 IPA 规范后本模块是否跟随变化。合成脚本使用进程级缓存并切换工作目录，批处理时请用独立进程调用。

## 预设和本地资源

默认 `rules` 使用公开的调形和时长规则，词性查表为空，不使用从真人录音拟合的回归参数。`--mode r81` 指合成流程。只有在本地加载已授权的原版 R8.1 参数包时才会使用 `r81-private` 预设，两个预设的音频会有差异。

根据已有资源选择一条命令替代首次运行中的 `python prepare.py --download`。准备脚本拒绝覆盖已经完成的安装，切换预设请另用干净的仓库副本。

| 已有资源 | 准备命令 |
|---|---|
| 本地上游模型目录 | `python prepare.py --assets /path/to/Kokoro` |
| 上游目录及原版 R8.1 参数 | `python prepare.py --assets /path/to/Kokoro --preset-pack /path/to/Yunxi-R8.1-local.zip` |
| 原版 R8.1 离线包 | `python prepare.py --offline-pack /path/to/Yunxi-R8.1-local.zip` |

上游目录需包含 `onnx/model_quantized.onnx`、`voices/zm_yunxi.bin` 和 `tokenizer.json`。`--preset-pack` 只读取参数，图由源码重建。`--offline-pack` 直接使用包中的图，依赖仅需 `requirements.txt`。两种方式均校验本地 ZIP 的 SHA-256。仓库不提供该 ZIP、权重、个人录音或拟合文件。

## 来源与许可

本仓库的原创代码及软件文档采用 [GPL-3.0-only](../../LICENSE)。词典数据、语料、音频和第三方材料分别适用其原有使用条款。

- [Kokoro 82M v1.0 ONNX 原版和云希音色](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/1939ad2a8e416c0acfeecc08a694d14ef25f2231) 的上游仓库标注 Apache-2.0。图修改记录与依赖许可见 [third_party](third_party/)。本地重建保留原始权重文件。
- 本模块供本地研究。分发音色、模型或合成音频前，需单独核对音色授权、训练材料和生成内容的使用范围。

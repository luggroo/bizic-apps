# 独立土家语核心与 Rime 适配实验

复现实验前先在仓库根目录运行 `make fetch-data`。各次报告使用的提交和测试样本见报告正文。

[主线集成测试](INTEGRATION.md)记录了 #115 完成后新增的宾动及后缀样本、四路回放、Android 覆盖条件和已知回归。

后续的[内存分项实验](memory/README.md)保留完整规则，给开发会话提供紧凑前缀表，并为 Linux 原生 Rime 增加可选的文件映射词库。

基线为 [PR #115](https://github.com/luggroo/bizic-dictionary/pull/115) 的 [f099983](https://github.com/luggroo/bizic-dictionary/commit/f099983b639a8e76c949a78e26cb5890f6dad0cd)。本分支只做对照实验。默认 APK、站点与 Swift 包继续调用原引擎。实验使用同一份词库和 C++17 源码。详见[中文测试报告与决策](REPORT.md)。

## 最小复现

在仓库根目录执行。C++ 核心只需 C++17 标准库。准备索引需要 Python 3.10+ 和 Node 18+，跨平台规则检查还会调用 JDK。生成文件已入库，首次试验无需改写源码。

```sh
bash keyboard/tools/test-session.sh
make test-session
cmake -S keyboard/shared -B build/session-core -DBIZIC_EXPERIMENT=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build/session-core
```

`test-session.sh` 单独跑 C++ 会话，`make test-session` 还会验证 Java、Web 和词库投影。要与未修改的实现比较，可在一个新的临时路径检出指定基线，再运行下列命令。Debian 的 librime 头文件、库、部署工具、默认方案和 Lua 扩展依赖见[原生构建](../rime/native/README.md)和[兼容包构建](../rime/BUILD.md)。

```sh
git fetch origin refs/pull/115/head
base=$(mktemp -d)
git worktree add --detach "$base/pr115" 340b0a6f6f6c75a4b1a13e0aec050bdb15176f0b
python3 -B keyboard/tools/test_language_rules.py --baseline "$base/pr115"
bash keyboard/rime/test.sh
bash keyboard/rime/native/test.sh
python3 -B keyboard/experiment/diff/run.py "$base/replay"
python3 -B keyboard/experiment/inventory.py
```

[四路差分](diff/README.md)会写逐例 JSONL 和汇总表。[Android](../docs/android-session.md)、[Web 与 Swift](../tools/web-demo/README.md)、[离线包与增量](offline/README.md)有各自的设备、SDK、实测脚本和回退说明。先 `make data` 再 `make test`，词形审订测试读取已准备的 JSON。按[同步流程](../../docs/input-method-sync.md)运行 `make check-sync`。

## 代码与数据的责任

| 范围 | 基线和重复点 | 实验处理 | 留在端侧的部分 |
|---|---|---|---|
| 词库和预测 | Lexicon 已有按声调、词义、字形和上下文建的索引，JNI、C API 共用。Web 还会为本地排序建索引 | 保留 Lexicon 和手写模型。Session 借用同一个只读实例，按 ID 取词、拼接和记录历史 | 端侧负责打开资产、线程、生命周期、撤销和持久化 |
| 记音 | 网站转换器使用审订后的记音配置。原 Rime 构建器截取 JS 赋值，独立切分 | 转换器导出 JSON，构建脚本和 C++ 最短可行音节切分以同一映射为输入。已有调号词形按词表保留 | 网站保留文献调值及调查点注释。Rime 词典规范升调 24，直打保留实际输入 |
| 后缀和快捷码 | Java 和 Web 各维护后缀表、可选调、后续限制。Lua 另写限制，Python 从 JS 提取表 | 一份 [language-rules.json](https://github.com/luggroo/bizic-dictionary/blob/main/keyboard/tools/data/language-rules.json) 生成 Java、JS、C++ 数据和 Lua 模块。独立会话处理显式链、词干连写和 IPA 直打 | 现有移动界面继续处理触键、连续上屏、用户后缀计数和四向选调 |
| 汉义和排序 | C++、Android、Web、Rime 各有去重或重排。Web 另做多音字证据、借词推断、生僻字分组 | Mixed 在合并前读取义项。先处理直接命中和宾动，再按借词标记、常用字、同义重复、学习排序，同形异义保留不同对象 | 现有 Web 多音证据、推测借词和中文多样性规则未全部迁入，Android 保留紧凑卡片和手写边界分组 |
| 宾动 | 原 Lua 包可查组合。旧 C++ 预览向临时 TSV 填入伪词条 | 共享 [ov_phrases.py](../tools/ov_phrases.py) 和 [ov-frames.tsv](https://github.com/luggroo/bizic-dictionary/blob/main/keyboard/tools/data/ov-frames.tsv)，生成按键、标签、来源和有序 ID 的小索引，无词形副本。普通包生成离线 Lua 词典分片 | 用户可见处可标“组合”。词典原文、词条 ID 和审订状态不变 |
| 方言和模糊输入 | 北部词表、IPA 方言位、汉语读音规则原有不同入口 | IPA 索引按 1 北部、2 南部、3 共有筛选和处理南部辅音变体。普通话、西南官话与模糊位继续委托 Lexicon | 南部缺少与北部同等的音节及宾动词表。不能把汉语西南官话开关用作土家语南部选择 |

### 数据流和维护

1. 词典、记音及审订证据从 `site/` 进入 `make data`、`make lexicon`。词频、借词标记、推荐汉字、汉字音节单元和键盘历史别名仍由原投影维护。实验没有更改来源词条、读本快照和 n-gram 训练数据。
2. 改动语言规则、词库或框架后运行 `make language-rules`。它更新指定源文件中的生成区块与两个索引头。单独修改词库还要按原流程重建输入资产和 WASM。同步检查的两项 `--check` 会拒绝与来源不一致的生成物。标准包构建调用 Node 取得结构化转换表，用户导入 ZIP 时无需 Node。
3. `session_glosses.py` 共用动词资格投影。实验给反查表追加按来源 ID 关联的词性，来源没有标注时保留空值。动词及性质动词的后缀资格来自现有 `verb-hosts.tsv`。组合的词性、末音节和后续资格指向末词。在线 APK 沿用原格式，不要求升级存量数据。
4. 二进制中的索引和运行时词库可以处于不同版本。组合必须能从当前词库完整取出全部成员，缺任一 ID 即跳过。新增组合、同一 ID 的改义、手工分类变化需再次生成和验证索引。当前增量更新不下发可执行逻辑。仓库同步检查只覆盖本次同源构建，不能替代跨版本语义校验。

### 查询、选择和编辑

[session.hpp](../shared/src/session.hpp) 定义借用 Lexicon 的 Session、请求及 Choice。Choice 扩展原 Candidate，不改变旧接口的布局。一个编辑上下文使用一个会话，词库生命周期覆盖全部查询。旧接口调用者仍可只链接原实现。

- `Mixed` 适用于整段键盘输入，接收叶式、部分标调和调号拼音。带调完整拼写优先。无调时使用字典频率，汉语首项频率比直接拼写高出 60 以上时允许优先反查。这是待校准的实验阈值。词库中的拼音匹配保留原有声调优先级，借词降权用于反查等候选。隐式切分的词干频率不高于匹配整词时，整词排在生成的后缀前。普通话默认使用精确读音。短前缀查询用已有前缀桶取最多四项，完整补全接口保留模糊拼写和上下文重排。连续输入先调用旧词段算法，有明确边界或末调时再尝试空格切分。
- `Lookup`、`Reverse`、`Handwritten`、`NextGlyph`、`Next`、`Syllable` 和 `Completion` 便于编辑器分步查询。原拼音卡片将多义合为一张时可能没有唯一 ID，兼容查询保留空值。需要逐义选择的宿主使用 Mixed。笔迹点、光标锚点、撤销栈、输入法窗口和选词后的标点间距仍由原接口和宿主处理。
- `start`、`end` 是原输入的 UTF-16 半开区间。手写按光标向前替换，普通输入从头消费，预测为零长度。多汉字共同对应一个音节的范围按候选文本计算。非法 UTF-8、代理对中间或组合符前的光标、超长输入返回空列表。宿主必须在移动光标或改变文本时使旧选项失效。
- 选择以原对象或当前菜单索引提交。以 `chirou` 为例，中文查询顺序是吃、肉，输出 `sǐ gá` 的 `lexemeIds` 是 `w2059 w684`。提交后末词 `w684` 是动词宿主。`chidongxi` 指向「吃食」单条记录，输入别名作为短释义保留。上下文最多 32 个已确认的 ID，计数仅在显式开启学习后影响排序。重置上下文保留本会话的个人词组和学习计数，销毁会话清除两者。旧产品继续使用本机用户存储。
- `Choice` 保存来源、候选次序及排序理由。兼容查询可返回原排序，未追溯到单个内部打分项。`fixedTone` 和 `allowedTones` 采用叶式末调字母，未固定的后缀保留可选集合。末音节提供一个具体读法，未定调输出要同时检查这两个字段。
- Web 和 Swift 可选用 [C 接口](../shared/include/tujia_session.h) 将当前菜单复制为 UTF-8 JSON，原对象留在 C++。JNI 直接构造 Java 对象。Rime 通过自定义 Candidate 保存 Choice，公开注释仅显示简释、补全提示和组合提示。适配器不从上屏字符串查回 ID。

## 兼容性和回退

| 能力 | A 原生 Rime | B 标准 Rime 兼容包 | Android、Web 与 Swift 实验 |
|---|---|---|---|
| 依赖 | 支持加载插件且 C++ ABI 匹配的 librime。Linux 已测 | 带 librime-lua 的客户端，使用原导入路径。没有自定义本机库 | JNI、WASM、Swift C 桥，无 librime |
| 四种键入方式 | 调号、叶式、词典 IPA、IPA 直打 | 同四种，未映射的词形留空 | 独立接口支持。已有移动 IPA 和词典模式仍按产品设置 |
| 宾动和后缀 | 动态解析、逐义候选和连续链 | 构建期投影、规则约束和有限链，按输出文字去重 | 编辑器按原有查询及上屏顺序，可单独调用完整会话 |
| 上下文与身份 | 选中对象保留多个 ID，支持进程内上下文、可选学习和配置词组 | Lua 分片和标准前端只传文字与可读注释，当前包没有可靠的跨提交 ID 协议、学习或预测生命周期 | Web、Swift 接口提供有序 ID 与历史，Android 仍从编辑器恢复历史 |
| 方言、模糊音 | 配置汉语读音位掩码。独立南部 IPA 补全表未装入插件 | 预建普通话和北部索引。没有按用户开关重算模糊候选 | 共享读音位和 IPA 接口，南部只覆盖有标注的 IPA 资料 |
| 手写、光标、撤销 | Rime 组合内分段、选词、退格和光标。无法读外部编辑器锚点 | 依赖宿主对按键、光标和候选栏的支持 | 宿主管理周边文字和撤销，沿用手写识别及替换范围 |
| 数据更新 | 手动更换本地资产，重启重建索引 | 手动导入新版 ZIP 并重新部署方案 | Android 沿用内置包、镜像和补丁校验，Web 与 Swift 随包构建 |
| 回退 | 关闭隔离客户端，移除自定义模块和独立方案，选择兼容方案 | 移除本次方案或恢复用户目录备份 | 去掉开发标志重新构建，Web 改回常规产物。测试设备以同一 Debug 证书覆盖安装，保留用户数据 |

Rime 通过已有 Processor、Segmentor、Context 通知和 Translator 扩展点接入。保留上游编辑及按键机制，不加按文字合并的 Filter。标准包的约束来自当前 Lua 数据格式、客户端可用扩展和宿主编辑权限。另写客户端或扩展协议可增加能力。Linux 测试不代表鼠须管、小狼毫、仓输入法或 iOS 内存限制已通过验收。

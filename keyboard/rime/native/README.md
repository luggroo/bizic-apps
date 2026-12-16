# librime 原生适配实验

运行独立脚本前，先在仓库根目录执行 `make fetch-data`。

通过开发者可加载的 C++ 模块调用共享 `tujia::Session`。Linux 测试使用 Debian 13、librime 1.13.1 和 C++17。模块与宿主的 librime C++ ABI、标准库及编译选项需要匹配。其余平台的二进制加载能力未验证。鼠须管、小狼毫和仓输入法的常规导入步骤见[标准兼容包](../README.md)。

## 构建和回退

从仓库根目录运行。Debian 需要 Python 3、g++、librime-dev、librime-bin、rime-prelude、libboost-dev、libgoogle-glog-dev 和 x11proto-dev。语言数据变化后先按[规则说明](../BUILD.md)更新生成物和 `keyboard/tools/generate_session_index.py` 的索引。

```sh
out=$(mktemp -d)
bash keyboard/rime/native/build.sh "$out"
bash keyboard/rime/native/test.sh "$out"
```

构建生成 `$out/librime-bizic.so` 与 `$out/user`。后者是隔离的测试用户目录，含原生四方案和一套共享 TSV。这里的 `default.custom.yaml` 会指定测试方案列表，勿覆盖已有客户配置。原生目录不含 Lua 索引。标准包不含此共享库。四种方案共用 [schemas.py](../schemas.py) 的按键、分段和菜单设置。

`test.sh` 省略路径时会自行在临时目录构建。脚本复用标准包的按键和字母候选断言，再检查同形不同词条、连选、多会话隔离、个性化、缺词库降级等。测试程序链接该库，指定 `RimeTraits.modules = {"default", "bizic", nullptr}`。支持上游动态加载器的 Linux 构建也可让宿主从其 librime 旁的 `rime-plugins/` 加载 `librime-bizic.so`。下文的桌面测试仅在临时目录进行此操作。退出隔离客户端即可回到原环境。更新资产后重启客户端以重建索引。

### 可选的只读映射词库

默认实验使用紧凑前缀和六张 TSV。以下为独立的 Linux 开发配置。构建时复用相同 TSV 解析器，输出的用户目录仅含 **一份** `bizic-assets/bizic.idx` 及方案，不再附带六张表。构建目录必须是新路径。插件和索引请成套保留。

```sh
mapped=$(mktemp -d)
BIZIC_PACKED=1 bash keyboard/rime/native/build.sh "$mapped"
bash keyboard/rime/native/test.sh "$mapped"
```

该文件只接受本地可信构建。加载核对版本、长度和 CRC，发现缺失或损坏后保留原输入。校验不能认证来源。更新时切换整组文件并重启测试客户端，禁止原地截断已映射文件。回退时切回先前保存的目录或重新构建默认 TSV 插件。无需更改标准客户端。详见[分项内存、安装及更新成本](../../experiment/memory/README.md)。

## 从按键到提交

1. 复用上游 Processor（speller、selector、navigator、express_editor 等）处理输入、选词、光标和退格。Segmentor 产生 `abc` 段。此处仅接收 ASCII 键串，字节偏移等于 UTF-16 偏移。候选消费区间按段起点换成 Rime 的绝对坐标。段内输入以外的替换、零消费联想及手写替换不经过这个接口。
2. [adapter.cc](adapter.cc) 用 `RIME_REGISTER_MODULE` 注册 Translator，按注册表生命周期延迟加载一份只读 Lexicon。每个 Translator 有独立 Session。四方案分别请求调号、叶式、词典 IPA 和逐键 IPA。用 FifoTranslation 保留核心排序，避免按显示文字合并义项的 Filter。
3. [Candidate](candidate.hpp) 保存整个 Choice。生成组合在简释后加「‹组›」，如「买肉‹组›」。整词和别名不加标记。补全沿用箭头。Rime C API 客户端能读取字符串和注释，完整词条、历史、边界和排序信息留在进程内 C++ 对象。切勿据此假设每个客户端都能向编辑器暴露内部对象。
4. Context 发出提交信号时才顺序读取选中项，保留多词 ID。取消、仅高亮不会学习。切换方案销毁旧连接和会话，未被 Rime 接管的导航键使历史失效。客户端若未转发送往外部编辑器的操作，插件无法自动感知光标位置。缺少索引文件时让编辑器保留原输入。

可在隔离目录写入 `bizic_native.custom.yaml` 测试个性化。下例开启会话内词频学习并定义个人短语。切换方案即清空学习计数，插件不持久化使用记录。汉语反查的可选位掩码 `bizic/chinese_input` 见 [ChineseInput](../../shared/src/lexicon.hpp)。

```yaml
patch:
  "bizic/learn": true
  "bizic/phrases":
    qwerty: "ngá gá"
```

原生插件使用北部词表。未接入 Android 的手写界面、编辑器周边字符、独立南部 IPA 补全索引或已有个人数据库。桌面试验仅验证 Rime 可表达的输入和会话行为。

## Linux 桌面复现

额外安装 Node.js 18+、librime-plugin-lua、unzip、fcitx5-rime、fcitx5-frontend-gtk3、mousepad、xvfb、xauth、xdotool、xclip、dbus-daemon、imagemagick 和 fonts-noto-cjk。非系统路径可指定 `RIME_DATA_DIR`、`RIME_PLUGIN_DIR`，后者的上级目录应包含 `librime.so.1`。沿用上文的临时目录。

```sh
python3 keyboard/rime/package.py "$out"
bash keyboard/rime/native/desktop.sh "$out" "$out/Bizic-Desktop-0.1.2.zip" "$out/shots"
```

脚本为每种方案独立启动 Xvfb、D-Bus、Fcitx 5 和 Mousepad。先输入 `chidongxi` 确认首选，再输入 `mairou` 选第二项，最后输入 `gaf-bo-la` 确认首选。截图保留候选和提交状态，测试从虚拟显示中的临时剪贴板回读编辑器全文并断言三行内容。输入建议的语言适切性仍需独立核验。

| 方案 | 同音候选 | 三次提交 |
| --- | --- | --- |
| 兼容 | [买肉和卖肉](shots/bizic-candidates.png) | [编辑器内容](shots/bizic-commit.png) |
| 原生 | [买肉和卖肉](shots/bizic_native-candidates.png) | [编辑器内容](shots/bizic_native-commit.png) |

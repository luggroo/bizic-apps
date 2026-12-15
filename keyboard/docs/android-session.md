# Android 实验版

## 构建和回退

在 `keyboard/` 下运行。这里选用同一份已校验离线快照，使两次测量使用同一个读本。需要重新导出读本时遵循[数据同步说明](../../docs/input-method-sync.md)。

```sh
# 普通 Debug 和 JNI 基线
./gradlew -PpinnedReader=true :app:assembleTypingOnlyDebug :app:assembleHandwritingDebug
BIZIC_BENCHMARK=1 bash tools/test-core.sh

# 实验 Debug 和 JNI 对照
./gradlew -PpinnedReader=true -PbizicExperiment=true :app:assembleTypingOnlyDebug :app:assembleHandwritingDebug
BIZIC_EXPERIMENT=1 BIZIC_BENCHMARK=1 bash tools/test-core.sh

python3 qa/verify-apk.py app/build/outputs/apk/typingOnly/debug/app-typingOnly-debug.apk \
  --typing-only --reader learning-content --bizic-experiment --aapt "$ANDROID_HOME/build-tools/35.0.0/aapt"
python3 qa/verify-apk.py app/build/outputs/apk/handwriting/debug/app-handwriting-debug.apk \
  --reader learning-content --bizic-experiment --aapt "$ANDROID_HOME/build-tools/35.0.0/aapt"
```

实验构建没有新的设置项，开关仅供开发测试。Gradle 的 Release 始终传 OFF，CMake 再检查构建类型为 Debug。省略 `-PbizicExperiment=true` 重新构建即可恢复默认引擎。两次构建的 APK 输出位置相同，测量前需分别留存。离线版沿用应用 ID，测试应在独立设备或模拟器中完成。用相同 Debug 证书的旧引擎版本覆盖测试安装即可回退，无需清除数据。不要卸载正式版来安装 Debug 包。

## 各层的职责

- `LexiconStore` 在进程中持有一份词库。JNI 从传入的词条历史恢复轻量会话，查询结束后丢弃会话。重新打开编辑器、撤销、移动光标、输入密码等仍由 Android 的状态机决定上下文。Android 原有词频、个人词组和后缀学习继续由端侧存储，实验没有增加第二套持久化。
- `TujiaIme` 继续处理按键、手势、候选条、选择、回退和 `InputConnection`。拼写与汉语反查的合并移至 `CandidateEngine.typingMatches`，由输入设置决定是否调用反查。实验经 JNI 分别查 `Lookup` 和 `Reverse`，保留前缀消费、拼写原文、同音义项、汉字候选与现有排序。Rime 的整段输入走 `Mixed`。Android 选择宿主后，按同源生成的规则提供后缀，继续使用本机学习分数和编辑器边界。
- 实验 JNI 也转发手写替换、扩展、后继字、词和音节预测、拼写补全。笔画识别、单字手写读音和空格切词沿用共享引擎原接口。IPA 候选继续由现有移动端读音表呈现，保留原标调。
- `Candidate` 保留原字段。额外的 `SessionInfo` 包含查询历史、来源、词性、方言、排序、词形边界、借词、声调和后缀信息。投影为 IPA 和手写追加候选时保留原始查询元数据。范围以传给核心的输入为坐标系，写回以当前编辑器锚点和 `consumed` 为准。旧拼写卡片合并多个义项后可能没有唯一 ID，保留空值。宾动组合按宾语、动词顺序携带真实 ID。
- 离线实验仅向过滤后的 `gloss-pinyin.tsv` 加词性标签，原有词条过滤仍然生效。在线构建保留更新所需的既有词库和签名清单，词性标签可能缺失。两种构建共用原来的资源读取路径。

## 手写识别内存实验

打开同一 Debug 开关后，手写版将两份 ONNX 模型分片连续读入直接缓冲区，并关闭 ONNX Runtime 的 CPU 内存池。打字版不加载该模型。默认和 Release 继续使用原来的字节数组加载。只有首次写入笔迹时才创建识别器，笔画模板、候选处理和现有 Android 用户学习保持不变。

[功能内存表和复现脚本](../experiment/memory/extras/README.md)分别测量手写、笔画模板、南北部 IPA 补全和会话学习。手写数据以未加载主词库的 Linux JVM 为基线，不计入下方词库 JNI 计时或桌面插件内存。

## 测量说明

`BIZIC_BENCHMARK=1` 在独立宿主 JVM 里计时，逐键调用拼写补全和拼写加反查，包含 JNI 编解码。使用 14 个固定输入的全部前缀，预热 3 轮，再测 10 轮。按最邻近上秩计算 P50、P95、P99。该数字不包含图形绘制和编辑器交互。真机端可使用现有 `qa/measure-android.sh`，设备界面回归见 `device-test/run.sh`。

## 本次实测

### Debug 包与资源

基线取自 #115 的 `f099983b`，实验为同一快照上的 Debug 开关。两边均使用 Android SDK 35、NDK 28.2.13676358、CMake 3.22.1、Gradle 8.10.2、JDK 21，包含 arm64-v8a、armeabi-v7a、x86_64。表中单位为字节。

|项目|#115|实验|差值|
|---|---:|---:|---:|
|打字 APK|32,293,530|32,919,566|+626,036（1.94%）|
|手写 APK|99,216,856|99,842,888|+626,032（0.63%）|
|三种 ABI 的 libtujia_core.so 合计|2,246,828|2,833,136|+586,308|
|三张词表解压后合计|7,100,660|7,259,397|+158,737|
|三张词表在包内压缩合计|2,659,225|2,692,147|+32,922|

打字和手写的资源数分别为 415 和 427。核对了包名、权限、组件图标、原生库清单与每项资源。两版仅 `assets/gloss-pinyin.tsv` 尾部相差 7,549 条 `@pos/` 记录。这张表和 `words.tsv`、`northern-words.tsv` 各一份，词表小计未计入读本、笔迹模型等其他资源。实验没有新增 Android 运行依赖。发现增量打包的 ZIP 空隙会抬高体积约 1 MiB，表中用移走旧 APK 后重新生成的包，差值主要来自三种 ABI 的会话和规则代码。

打字与手写一起首次构建的墙钟耗时分别为 682.73 秒、805.84 秒。首次基线构建含依赖预热，实验首轮与模拟器和其他任务并行，且仍在改源码。后续增量链接遇到一个旧 arm64 对象文件缺少新符号，移走该对象重编通过。最终源码增量编译并重新打包耗时 66.20 秒。缓存、负载和增量比例不同，这些记录不能用于判断构建时间的净变化。

### 宿主和设备验证

`tools/test-core.sh` 的 JNI 检查覆盖 537 个词汇语法项、1,232 个音节读音、35,925 个普通话读音及 3,565 字手写模型。两条路径均验证原生开关、手写前缀和联写字边界。实验另验 `chirou` 的 `w2059 w684` 顺序、历史、词性、宿主和可用后缀，含扩展区汉字的 UTF-16 替换范围、预测时零长度消费、关闭普通话和关闭反查。差分中 `chidongxi` 旧版为空，实验取有词典 ID 的“吃食”别名“吃东西”。两边都要求 `chidongxizzz` 无匹配，避免误用短串。

设备测试夹具和性能测试 APK 均成功构建。Linux 环境没有 `/dev/kvm`，API 28 x86_64 模拟器软件仿真首次启动设备耗时 1,221,829 毫秒，系统自带键盘、锁屏和电话服务在被测应用安装前已经多次 ANR。安装夹具等待超过 150 秒仍未完成后结束了该次仿真。没有得到 Android 应用冷启动、首次弹键、设备按键时延、设备内存、UI 端到端验收或键盘截图。主机结果仅证明模型、桥接和部分编辑语义，保留实际设备回归作为上线前条件。

### 使用 APK 资源复测宿主 JNI

`tools/test-core.sh` 的快速计时采用共享原始词库。下表则使用打包时过滤后的两份离线手写 APK 资产，含通用词表、北部词表、上下文、手写读音与反查词表。Android 专用 IPA 和音节预测资产未加载。用同一个实验分支的 Java 代码分别调用默认及开启会话的宿主 C++ 库，计时不包含 APK 解压、建库或 JVM 启动。每次测量重开 JVM，峰值 RSS 包含加载和预热。依次运行旧、新、新、旧、旧、新，每组取三次中位数，每次 860 键。Linux 需要 JDK、C++17 编译器、Python 3 和 GNU time。

```sh
bash tests/benchmark-android-jni.sh /path/to/legacy-handwriting.apk /path/to/session-handwriting.apk
```

|指标|默认，并行模拟器|实验，并行模拟器|默认，关闭模拟器|实验，关闭模拟器|
|---|---:|---:|---:|---:|
|P50（ms）|0.454|0.593|0.277|0.655|
|P95（ms）|13.214|15.720|1.985|3.788|
|P99（ms）|33.566|31.593|14.142|20.065|
|进程峰值 RSS（KiB）|289,680|294,476|289,652|294,500|

容器共享 4 核配额。首轮从打包资源目录直接读取，复测时脚本从 APK 中解出相同内容。两轮都与其他编译任务同时运行，只有首轮还运行了软件模拟器。第二轮旧、新引擎三次 P50 范围分别为 0.277 至 0.629 ms 和 0.387 至 0.738 ms。两轮 P50、P95 和 RSS 均升高，P99 变化方向不同。实验比旧版多做候选标注、构造 Java 字符串和数组等工作。需要进一步在稳定负载设备上做分阶段剖析，再考虑按需传输后续后缀等优化。现阶段保持默认引擎。

在其他构建和模拟器都已停止后，又用相同命令和最终 APK 各启动三个新 JVM。此轮旧版与实验的 P50 中位分别为 0.363 和 0.383 ms，P95 为 2.133 和 2.116 ms，P99 为 3.389 和 5.681 ms，峰值 RSS 为 289,668 和 295,024 KiB。P95 差距缩小并换向。三轮都能看到新增的进程内存开销，尾延迟的大小仍需实机复核。

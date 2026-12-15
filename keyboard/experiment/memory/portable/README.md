# TSV 实验引擎的补全索引

保留五种前缀检索，合计从 **80.503 MiB 降到 19.363 MiB**，少用 75.9%。这一组比较只涉及 `BIZIC_EXPERIMENT=1` 且未定义 `BIZIC_PACKED` 的 C++ 词库，适用于仍用 TSV 的实验构建。原生 Rime 映射索引另行测量。

| 前缀表 | [原版 #116](https://github.com/luggroo/bizic-dictionary/commit/0d91b2988f8dca7562a95b90dbeeb46a8d043e6e) MiB | 优化后 MiB | 减少 MiB |
|---|---:|---:|---:|
| 普通拼写 | 29.951 | 3.050 | 26.901 |
| 调号拼写 | 16.796 | 1.914 | 14.882 |
| 普通拼写变体 | 16.828 | 7.038 | 9.790 |
| 调号拼写变体 | 9.510 | 3.635 | 5.875 |
| 叶式可选调 | 7.417 | 3.726 | 3.691 |
| 五表小计 | 80.503 | 19.363 | 61.140 |
| 六份 TSV 加载后的整个词库 | 199.355 | 138.214 | 61.141 |

用 [同一套堆探针](../features/measure.cpp) 在独立 Linux x86-64 进程中逐项释放成员，以 `malloc_usable_size` 计在用的 C++ 分配块。表中每项独立四舍五入。小计已包含在最后一行。RSS 还受分配器、动态库和文件映射影响。这里没有测 Android 进程、WebAssembly 线性内存或 iOS 设备。

## 速度和空间的取舍

- 1 至 2 字节的高频短前缀仍有直接索引。更长的普通与调号输入通过排序的原词键指针定位匹配范围，排除等长词并去重。原词表随词库存在，指针不跨词库重载。
- 三种变体的归一化结果会随输入长度变化。长前缀仅保存哈希、词形序号和截断点。查询时重建完整键并校验模式，哈希相同不能直接命中。较长输入会多做查找与比较。
- 原有排序及候选构造继续生效。脚本按固定上下文 `w1585 w2548` 检查叶式、调号和汉字三种输出，逐项比较完整有序的 `Candidate` 字段，包括释义、词条 ID、UTF-16 长度和汉字边界。

## 复验

在仓库根目录执行以下命令。需要能读取上述 Git 提交。测试环境为 GCC 14.2、glibc 2.41 和 Python 3.12。无需安装 librime。

```sh
work=$(mktemp -d)
python3 -B keyboard/rime/native/stage.py "$work/profile"
assets="$work/profile/bizic-assets"
python3 -B keyboard/tools/session_glosses.py "$assets/gloss-pinyin.tsv"
python3 keyboard/experiment/memory/portable/check.py "$assets" > "$work/result.json"
diff -u keyboard/experiment/memory/portable/summary.json "$work/result.json"
```

脚本分别复制原版和当前工作区的共享核心到临时目录，两个版本读取相同数据。它从词表抽取 3,000 个前缀，加入 26 个拉丁字母和 22 个手选输入，含空串、组合调号及混合输入。3,048 次输入有 3,047 个不同字符串，字母 `i` 同时出现在抽样与字母表中。共比较 **9,144** 个菜单，7,593 个非空，差异 **0**。这是与旧版一致性的检查，不能证明每个首选都正确。

[原始结果](summary.json) 记录六份输入数据、前缀和菜单的 SHA-256，以及各表的在用字节数。词库或 Python 抽样变化时先核对输入哈希。分配器和标准库版本也会影响字节数。工作区版与原版在同一轮出现菜单差异时脚本会返回失败。

# Android 怎样拿到新词？

离线版随 APK 更新资料。联网版也自带词库。用户同意联网后，应用优先向 Gitee 查询 Dictionary 的签名清单，连接或校验失败时再试 GitHub。已打开的键盘和读本进程继续使用原来的资料。

## 本地构建

```sh
make fetch-data
make offline
make check-sync
python3 scripts/test-offline-parity.py build/data keyboard/build/platform-reader/learning.zip
```

[数据锁](../dictionary.lock.json)的 `commit` 指向 Dictionary 的提交，`contentRevision` 是联网版内置的更新序号。`offline-manifest.json` 里的 `contentVersion` 用来比较读本内容。APK 用 `versionCode` 比较软件版本。

| 构建方式 | 读本从哪里来 |
| --- | --- |
| 离线学习版 | 默认从 Apps 当前模板及锁定数据导出。`-PpinnedReader=true` 或 Gradle 离线模式可使用锁定快照 |
| 联网学习版 | `refreshed` 为真时使用锁定快照。否则按 `pinnedReader` 和 Gradle 离线设置选择 |
| 独立输入法 | 只打包键盘所需资源 |

`keyboard/learning-content/learning.zip` 和 `learning.sha256` 由 `make fetch-data` 从 Dictionary 恢复。`keyboard/build/platform-reader/` 是本地导出目录。调试还没提交的读本模板时，用离线学习版，加 `-PpinnedReader=false` 后重新构建。

## 0.5.0 起的词库与增量更新

内置候选表保持 v1 `lexicon.bzi` 格式。APK 压缩该资源，并附带长度与 SHA-256 清单。首次进入输入法设置时后台流式解压到应用私有的 no-backup 目录；如果直接从系统设置启用输入法，也会在首次载入时完成。校验成功后以原子重命名发布，后续直接 mmap，不重复解压或重新计算全文件摘要。 若原生索引载入失败，仅此时才在文件锁内复核对应内置索引的 SHA-256，损坏则原子重建并重试一次。设备需同时保留 APK 内的压缩资源与解压文件，因而安装后约增加压缩资源大小的磁盘占用。新 APK 的词谱摘要变化时重建，成功后清理旧副本。已下载的联网资料索引仍按原序号优先，独立于内置词谱目录。APK 内的 `content-v1.zip` 只保留其他资料。没有下载过新版资料时，内置 ZIP 缺少生成旧式字节补丁所需的压缩 TSV，因此首次更新下载完整的签名资料包。已有同序号下载基包时，仍按签名清单优先取增量。 APK 内置预览允许引用同 APK 的原生词条；签名更新包保留完整预览数组，旧版本仍可读取。预览资料和 BZI 在进程内选择同一资料版本，不能跨版本混用。

下载与验签沿用 data-v1。更新进程在私有目录生成同序号索引，先原子替换索引，最后切换资料包。转换中断时保留旧版，已打开的进程继续使用固定的文件描述符。升级前已下载且比内置版本新的 ZIP 可以离线补建索引。在补建完成前使用内置数据，下次打开进程会读取已生成的版本。

## 手机上还是旧词时怎么查？

1. 分清离线版和联网版，再核对学习版或独立键盘、手写或打字。安装包选择见 [Android README](../keyboard/README.md)。
2. 离线版查打包时的词库提交。联网版用 `adb logcat -s ContentUpdates` 查看通道、序号、下载和校验情况。Gitee 清单有效且与设备同版时，客户端会结束检查。遇到镜像延迟，先看两边清单是否相同。
3. [下载代码](../keyboard/app/src/online/java/biz/tujia/ime/ContentDownload.java)读取 `luggroo/bizic-dictionary/releases/download/language-data-v1/`。补丁要求基准序号相同。跨版本的设备走全量下载。应用验签并核对重建后的 ZIP，失败时保留可用资料。
4. 调试客户端时运行 `python3 keyboard/qa/test_content_delta.py`。需要查实际签名、发布、增量包和 Gitee 同步时，查看 [Dictionary 发布手册](https://github.com/luggroo/bizic-dictionary/blob/main/docs/offline-data-updates.md)。

改应用版本用[本仓的构建流程](../keyboard/README.md#构建安卓安装包)。改词库内容用[更新词库版本](content-ownership.md)。[旧双仓审计记录](https://github.com/luggroo/bizic-apps/blob/3dac8146e57623a27cc2bb1a19c0816e05275a9e/docs/offline-data-updates.md)保留早期安装包的来源摘要与拼写比较。

# 第一阶段应用迁移

本文记录旧基线。当前按[三仓取数约定](content-ownership.md)恢复语法、展示与专项测试输入。

## 数据边界

基线为 [1ace561](https://github.com/luggroo/bizic-dictionary/commit/1ace561ee01f164c1847a12ce568cb65cd71c6e3)。dictionary.lock.json 记录完整 SHA、上游联网内容版本、快照标志和精确文件名。tools/dictionary.py 从固定 Git 远端按提交浅取，缓存到 .cache/dictionary/。每次按该 Git 树校验文件内容，缺失或不同的受管文件会被恢复。所有受管路径都须被 Git 忽略。请勿在这些路径直接校订或强制加入索引。

兼容层还原压缩数据、语保分片、语法和校订 JS、候选表、构建所需的研究资料、WASM 数据及离线快照。scripts/platform_data.py 把锁定路径和 git ls-files 结果合并，只将 site/ 输入送入网页构建。离线导出和 Gradle 的增量输入也包含受管文件。缓存命中仍需要其他构建依赖，例如 Gentium Plus、pnpm 和 Gradle。站点访问使用产物中的本地索引、字体、语言和输入法资源。

更新时在独立的完整上游克隆中检出已审定的提交，然后在应用根目录执行

```sh
python3 tools/dictionary.py --pin ../bizic-dictionary
git diff -- dictionary.lock.json
make check-sync
make test web wasm android
bash keyboard/rime/test.sh
```

核对上游改名、新增分片和模块，必要时同步调整锁内 files 与 .gitignore，审阅并复生成受影响的应用同步清单。核实 Android 资料版本与上游发布相符再提交。回退时恢复之前的锁和配套应用代码，再执行 make fetch-data。锁只接收上游可获取的提交。

基线为刷新快照提交，父提交 454e2c8fedf1 的第一父链计数为 793。联网版使用该上游版本及配套已验快照，普通构建继续导出读本。应用仓库的提交数量不参与更新判定。语言资料的构建、签名、全量与增量发布、Gitee 更新仍归词典仓库。禁止在此启用第二条资料发布流程。

## 签名和发布

当前自动任务只构建和验证。发布、APK 上传与镜像配置作为历史文件存放在 disabled-workflows/，不在 Actions 搜索路径下。不得直接整批启用，历史仓库 ID、工作流引用、数据准备及发行目标须重新审阅。手动 Pages 测试部署独立于正式发布。

[旧仓库配置记录](https://github.com/luggroo/bizic-apps/actions/runs/46946812254)与[词典仓库临时 JAR 验签](https://github.com/luggroo/bizic-dictionary/actions/runs/46947208862)说明上一次迁移保留了同一证书。旧配置脚本固定了词典仓库 ID，无法直接用于新目标。Secrets 的元数据不能证明私钥仍有效。

1. 仓库已由 bizic-keyboard 更名为 bizic-apps。在目标仓库设置仅允许 main 的 android-release 环境，按需加入独立审批。由密钥保管人核实原始备份或现有受保护环境。
2. 下一阶段若需配置签名，使用 ANDROID_KEYSTORE_BASE64、ANDROID_STORE_PASSWORD、ANDROID_KEY_ALIAS、ANDROID_KEY_PASSWORD。历史一次性授权 BIZIC_PLATFORM_ENV_TOKEN 仅用于旧流程配置，不能作为常驻发布令牌。不要把密钥放进 PR、日志、缓存或制品。
3. 审阅[临时 JAR 验签工作流](../.github/workflows/verify-android-signing.yml)。仅在受保护分支手动验签。原 APK 和 content_publisher.der 的 SHA-256 均为 `76a10e80a87bd4a6e5eab23767a303e5c8f7652eaaaa741df10f4c905f20773b`。证书名称不足以判断是否匹配。
4. 保留包名、IME 服务和存储，未来发行时递增 versionCode。在隔离设备上从既有正式 APK 覆盖安装，验证用户词库、设置和联网内容更新。Debug 签名无法证明正式升级。
5. 跨仓发布才需要 BIZIC_KEYBOARD_RELEASE_TOKEN，APK 镜像需要 GITEE_RELEASE_TOKEN。根据最终拓扑重新核定范围。当前 CI 无须这些 Secrets。

## 未合并应用 PR

- [#91](https://github.com/luggroo/bizic-dictionary/pull/91) 涉及网站双语翻译页、指令复制、Android 离线知识页的 Gitee 备用链接。单独移植并复测剪贴板、外链确认和离线内容。
- [#116](https://github.com/luggroo/bizic-dictionary/pull/116) 是基于旧 Rime 分支的实验。主线 [#117](https://github.com/luggroo/bizic-dictionary/pull/117) 已整合大量相关工作。逐文件核对独立核心、原生适配、四路差分和内存报告，仅迁入缺少且仍有价值的部分。
- [#119](https://github.com/luggroo/bizic-dictionary/pull/119) 涵盖统一 Session、跨端 IPA、Windows 小狼毫、Rime 分发与差分测试。作为独立实验重放，保留现有默认引擎并验证退出条件。

## 下阶段决策

保留旧仓库名的重定向。先验证网站根路径、canonical、hreflang、站点地图和正式索引策略，确保生产构建不运行 tools/preview.py。准备回滚，再另行安排域名、HTTPS 和发布切换。当前阶段不执行这些操作。

# Apps 首次拆仓记录

第一阶段从 [Dictionary 1ace561](https://github.com/luggroo/bizic-dictionary/commit/1ace561ee01f164c1847a12ce568cb65cd71c6e3) 取得词库和离线快照。对应的资料序号是 793。现在请查 [dictionary.lock.json](../dictionary.lock.json) 和 [更新步骤](content-ownership.md)。

[Apps #96](https://github.com/luggroo/bizic-apps/pull/96)、[Dictionary #121](https://github.com/luggroo/bizic-dictionary/pull/121) 和 [Translator #8](https://github.com/luggroo/bizic-translator/pull/8) 已合并。`www.tujia.biz` 在 Apps [部署](../GITHUB_PAGES.md)（现已改为 `main` 更新后自动发布）。Android [数据发布](offline-data-updates.md)留在 Dictionary。

## 签名与兼容记录

[旧仓库配置记录](https://github.com/luggroo/bizic-apps/actions/runs/46946812254)与[词典仓库临时 JAR 验签](https://github.com/luggroo/bizic-dictionary/actions/runs/46947208862)说明上一次迁移保留了同一证书。旧配置脚本写死了词典仓库 ID。要检查签名密钥是否可用，可运行临时 JAR 验签流程。

Apps 沿用 `bizic-keyboard` 更名前的应用发布历史。`docs/disabled-workflows/` 保存旧版发布配置。现行 [验签流程](../.github/workflows/verify-android-signing.yml)只验证证书。旧 APK 与 `content_publisher.der` 的证书 SHA-256 记录为 `76a10e80a87bd4a6e5eab23767a303e5c8f7652eaaaa741df10f4c905f20773b`。

发行 APK 时核对包名、IME 服务、存储、签名和递增的 `versionCode`。用已发布的 APK 做覆盖安装测试，核对个人词库、设置和资料更新。签名凭据只供受保护的发布环境使用。

## 当时跟踪的改动

[早期记录](https://github.com/luggroo/bizic-apps/blob/3dac8146e57623a27cc2bb1a19c0816e05275a9e/docs/phase-one.md)列出了 [#91](https://github.com/luggroo/bizic-dictionary/pull/91) 的翻译页、[#116](https://github.com/luggroo/bizic-dictionary/pull/116) 和 [#117](https://github.com/luggroo/bizic-dictionary/pull/117) 的 Rime 实验，以及 [#119](https://github.com/luggroo/bizic-dictionary/pull/119) 的会话和跨端适配。各项合并状态见对应 PR。

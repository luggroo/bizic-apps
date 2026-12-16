# Apps 开发文档

提交代码前，用 [Documentation Impact Check](../.github/documentation-impact/README.md) 查看这次改动涉及哪些手册。

| 想做什么 | 先看这里 |
| --- | --- |
| 改完一个词，想让网站和离线版用上它 | [更新词库版本](content-ownership.md) |
| 修改语法分析或引例 | [模板](../grammar/reference-grammar.md)和[语法引文](content-ownership.md#改语法或翻译展示) |
| 构建、预览、发布和回退网站 | [Pages](../GITHUB_PAGES.md)、[双语首页](localized-home.md)、[站点地图](sitemaps.md) |
| 修改词条静态页或查词链接 | [文字版词典](readable-dictionary-prototype.md)、[Translator 兼容检查](translation-skill-contract.md) |
| 比较网页和手机里的资料 | [离线读本](offline-reader.md)、[Android 更新](offline-data-updates.md) |
| 开发键盘 | [词表和引擎](input-method-sync.md)、[网页键盘](website-keyboard.md)、[Rime](../keyboard/rime/BUILD.md)、[原生适配](../keyboard/rime/native/README.md) |
| 复测 Android | [构建 APK](../keyboard/README.md#构建安卓安装包)、[设备测试](../keyboard/qa/README.md) |
| 复测网页 | [移动端](mobile-qa.md)、[排版](typography.md)、[浏览器测试](../.github/workflows/pages.yml) |

[早期迁移记录](phase-one.md)、[旧数据库审计](repository-coverage.md)、带日期的 QA 报告和 `keyboard/docs/release-*` 记录当时的版本。`disabled-workflows/` 存放旧配置。GitHub 实际运行的任务见 [.github/workflows](../.github/workflows/)。

# Bizic Apps

[下载最新版 Android 应用](https://github.com/luggroo/bizic-apps/releases/latest) · [历史版本与 APK](https://github.com/luggroo/bizic-apps/releases)

本仓维护应用、正式网站、参考语法与读本模板。词汇和 Android 更新仍由 [bizic-dictionary](https://github.com/luggroo/bizic-dictionary) 提供。翻译实验由 [bizic-translator](https://github.com/luggroo/bizic-translator) 维护。参见[三仓取数与回退](docs/content-ownership.md)。

## 从新克隆开始

需要 Git、Python 3.10+、Node 24、pnpm 11.25.0、C++17 编译器和 JDK 17 或 21。使用 Git 克隆，构建会枚举受版本控制的源码。先运行以下命令，再用 Android Studio 打开 keyboard/。

```sh
make fetch-data
make test
make web
make check-sync
make test-session
node tts/kokoro/test-frontend.cjs
```

- [网站构建与 Pages 操作](GITHUB_PAGES.md)涵盖正式根路径、隔离预览、域名检查和手动部署。
- site/ 存放网站应用和静态资源。scripts/ 生成词典索引、文本页、双语路由和离线读本。build/data 和 build/web 是独立产物。
- offline/ 提供 Android 读本模板。make offline 生成 keyboard/build/platform-reader/learning.zip 及摘要。
- keyboard/ 包含 Android 应用、手写模型、shared/ C++17 与 Swift、apple/、rime/、tools/web-demo/ 和实验代码。make android 构建两个 Debug 输入变体。独立键盘用 -PkeyboardOnly=true，联网版加 -PautoUpdate=true。SDK 35、NDK 28.2.13676358、CMake 3.22.1 的配置见 [Android CI](.github/workflows/android.yml)。
- 设置 WASI_SDK_PATH 指向 WASI SDK 25 后运行 make wasm。Debian 13 的 Rime 依赖与两套测试见[平台检查](.github/workflows/platform-checks.yml)。运行 bash keyboard/rime/test.sh 前先执行 make fetch-data。
- tts/kokoro/ 提供离线合成工具，模型按其文档另行准备。artifacts/、lib/ 和根目录 pnpm 配置保留原应用原型、API 与共享包。
- [迁移边界、锁更新、签名与待处理 PR](docs/phase-one.md)是本仓库当前操作说明。其他文档保留上游历史上下文，涉及发布和校订时以本页为准。


## Offline speech synthesis

[Kokoro for Longshan Fushi Tujia](tts/kokoro/) uses the dictionary's spelling
converter to synthesize text or reviewed entries locally. Model files are
prepared separately. The published reader keeps its existing playback path.

## Code license

Copyright © 2026 luggroo

The original Bizic Dictionary source code and its software documentation are
licensed under the [GNU General Public License, version 3](LICENSE)
(`GPL-3.0-only`). This grant covers only code and software documentation.
Dictionary data, corpus texts, audio recordings, and third-party materials are
governed by their own applicable rights and terms.

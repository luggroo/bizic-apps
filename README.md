# Bizic Apps · 毕兹学堂

Bizic Apps 收录毕兹学堂网站、Android 应用和各平台输入法的源码，以及土家语参考语法的正文。

[查词、读例句](https://www.tujia.biz/) · [下载 Android 应用](https://github.com/luggroo/bizic-apps/releases/latest) · [安装 Rime 输入法](keyboard/rime/README.md)

网站和离线版用同一份[词库版本清单](dictionary.lock.json)。联网版 Android 还可以从 [Bizic Dictionary](https://github.com/luggroo/bizic-dictionary) 下载签名更新包。

## 要改哪里？

| 要改的内容 | 从这里开始 |
| --- | --- |
| 页面、搜索交互、离线导航 | [网站](site/)、[读本模板](offline/) |
| 键盘布局、候选排序、手写交互 | [输入法代码](keyboard/)和[构建说明](docs/input-method-sync.md) |
| 语法章节、分析和引例顺序 | [参考语法](grammar/reference-grammar.md) |
| 词条、例句、读音、释义或候选词表 | 在 [Dictionary](https://github.com/luggroo/bizic-dictionary) 校订。下次构建会用锁定版本覆盖 Apps 里的本地副本 |
| 翻译实验、译例、评测 | 在 [Translator](https://github.com/luggroo/bizic-translator) 改。网站只取选入展示清单的文件 |

## 在电脑上看网站

从仓库根目录运行。准备 Git、Make、Python 3.10 以上、Node.js 24、pnpm 11.25.0 和 Chromium。首次构建需要联网。以下命令把 Playwright 装在本地测试目录。

```sh
npm install --prefix build/qa --no-save --ignore-scripts playwright@1.58.2
export NODE_PATH="$PWD/build/qa/node_modules"
export CHROMIUM_EXECUTABLE="$(command -v chromium || command -v google-chrome)"
make web
python3 -m http.server 3000 --bind 127.0.0.1 --directory build/web
```

如果浏览器装在别处，把 `CHROMIUM_EXECUTABLE` 设为它的可执行文件路径。打开 [本地首页](http://127.0.0.1:3000/)。`make web` 会先取词库，再生成网页和搜索索引。只想在本地看，做到这里就够了。

## 开发和发布

- 打开 Android Studio 或单独运行 Swift、Rime 脚本前，先在仓库根目录执行 `make fetch-data`。Android Studio 打开 `keyboard/`。构建参数见[Android 说明](keyboard/README.md#构建安卓安装包)。
- `make test` 跑本地回归测试，`make check-sync` 核对网站、输入法和读本。另需 C++17 编译器和 JDK 17 或 21。[平台检查](.github/workflows/platform-checks.yml)列出 Rime 和浏览器依赖。
- [更新词库版本](docs/content-ownership.md)后重新构建。网站在 `main` 更新且 [Pages](GITHUB_PAGES.md) 检查通过后自动部署。离线用户随新版 APK 更新，联网用户还可单独[更新资料](docs/offline-data-updates.md)。
- [Kokoro](tts/kokoro/) 在本机合成龙山富石话，模型另行准备。`artifacts/` 和 `lib/` 留存早期原型及其 API。正式网站从 `site/` 构建。

[开发文档](docs/README.md) · [历次 Android 发布](https://github.com/luggroo/bizic-apps/releases)

## Code license

Copyright © 2026 luggroo

The original Bizic Dictionary source code and its software documentation are
licensed under the [GNU General Public License, version 3](LICENSE)
(`GPL-3.0-only`). This grant covers only code and software documentation.
Dictionary data, corpus texts, audio recordings, and third-party materials are
governed by their own applicable rights and terms.

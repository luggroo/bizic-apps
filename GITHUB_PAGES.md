# 发布 www.tujia.biz

正式网站由 Apps 的 [Bizic Apps production Pages](.github/workflows/pages.yml) 发布。PR 和手动运行都能构建网站。合并到 `main` 后，线上内容会一直保留到下次手动部署。

## 先看本地效果

首次构建先按 [README](README.md#在电脑上看网站) 准备 Playwright 和 Chromium。

```sh
make web
python3 tools/check-production.py build/web
python3 -m http.server 3000 --bind 127.0.0.1 --directory build/web
```

打开 [本地首页](http://127.0.0.1:3000/)，检查新改的词条和例句。预览项目子路径可运行 `make preview`，再从 `build/preview` 启动静态服务器，访问 `/bizic-apps/`。自动检查会单独启动服务器并拦截外部请求。

```sh
npm install --prefix build/qa --no-save --ignore-scripts playwright@1.58.2
NODE_PATH="$PWD/build/qa/node_modules" CHROMIUM_EXECUTABLE="$(command -v chromium || command -v google-chrome)" node tools/test-preview.cjs build/preview/bizic-apps
```

## 检查准备上线的文件

在 [Actions](https://github.com/luggroo/bizic-apps/actions/workflows/pages.yml) 选择 `main`，先保留 `deploy` 未勾选。工作流取锁定的词库、语法引文和译例，生成正式站点。子路径测试用单独的副本。要查看正式产物，下载 `github-pages`，解压外层 ZIP 后在空目录执行以下命令。

```sh
mkdir -p production
tar xf artifact.tar -C production
python3 -m http.server 3000 --bind 127.0.0.1 --directory production
```

产物允许搜索引擎抓取。测试时只在本机提供访问。

## 正式发布

1. 核对 `main` 的提交和 [dictionary.lock.json](dictionary.lock.json)。在同一工作流选择 `main`，勾选部署到 `www.tujia.biz` 的选项。工作流会重新构建，部署前检查仓库、域名和最新提交。
2. 检查 [首页](https://www.tujia.biz/)、[英文页](https://www.tujia.biz/en/)、词条深链接、搜索和网页键盘。核对 [数据摘要](https://www.tujia.biz/text/contract.json)、`robots.txt`、`sitemap-index.xml` 和 Search Console 验证文件。页面的 canonical 使用 `https://tujia.biz/`。
3. 如需回退，在 Apps 恢复上一版网站代码和数据锁，合并后从新的 `main` 再部署。域名沿用现有配置。Android 数据包另由 Dictionary 发布。

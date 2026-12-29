# 发布 www.tujia.biz

正式网站由 Apps 的 [Bizic Apps production Pages](.github/workflows/pages.yml) 发布。PR 和手动运行都能构建网站，但 PR 不会部署。`main` 每次更新都会重新构建，通过全部检查后自动部署到正式域名。手动运行仍可只构建（默认），或勾选 `deploy` 重新发布当前 `main`。

## 语言知识

网页首页、主导航和翻译页通过 `#knowledge` 进入「语言知识」。手机首页将它放在「词汇检索」右侧。电脑端七个主导航入口等宽，悬停「语言知识」可直接进入参考语法、记音对应、历史比较；键盘聚焦或按下方向键也可打开菜单。原有的 `#grammar`、`#notation` 和 `#history` 链接仍能直接打开各自的页面。网页标签「bíxí mǒ áhxī」与离线版分别在 `site/ui-language.js` 的 `knowledge` 和 `offlineKnowledge` 中维护。

打开语言知识时才加载 `site/knowledge.js`、`site/knowledge.css`、`site/knowledge-map.js` 和地形底图 `site/knowledge-terrain.webp`。地图的方言区、行政界线和河流与底图共用投影范围。预览时可对照图注检查来源，切换方言后检查读音、调值和书目是否同步变化。

历史比较的词义选择与原始拟音成组显示，三栏标题旁各有单独的跳转链接。预览不重复显示泛化的站内来源提示；明确的文献出处及完整的来源链接仍保留。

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

在 [Actions](https://github.com/luggroo/bizic-apps/actions/workflows/pages.yml) 可以查看 PR 或 `main` 的构建；如需单独构建，可手动选择 `main`，保留 `deploy` 未勾选。工作流取锁定的词库、语法引文和译例，生成正式站点。子路径测试用单独的副本。要查看正式产物，下载 `github-pages`，解压外层 ZIP 后在空目录执行以下命令。

```sh
mkdir -p production
tar xf artifact.tar -C production
python3 -m http.server 3000 --bind 127.0.0.1 --directory production
```

产物允许搜索引擎抓取。测试时只在本机提供访问。

浏览器检查会验证普通英文、汉字、土家语拼音和 IPA 的实际字形字体（`scripts/test-unified-typography.cjs`）。CI 安装 Noto Serif CJK；正式站点优先使用访问者设备已有的宋体，不下载新的中文字体。

## 正式发布

1. 核对 `main` 的提交和 [dictionary.lock.json](dictionary.lock.json)。合并或推送到 `main` 后，查看 [Actions](https://github.com/luggroo/bizic-apps/actions/workflows/pages.yml) 对应的自动运行；必须先通过构建、数据完整性、网站检索、浏览器及生产路径检查，再确认 `deploy` 作业成功。正式部署仅限 Apps 仓库、`main`、`www.tujia.biz`，并在部署前核对构建提交仍是最新 `main`。如遇更新的提交，旧构建停止发布，由新提交的自动运行负责部署。需要重试当前 `main` 时，也可手动勾选 `deploy`。
2. 检查 [例句语料](https://www.tujia.biz/#corpus) 的《土家语课本》第四册（24 课、603 组土汉对照句段）及逐课详情，以及李敬忠、向亮、张军三部专著的词条、记音、引用和 454 条南部例句，再检查 [首页](https://www.tujia.biz/)、[英文页](https://www.tujia.biz/en/)、词条深链接、搜索和网页键盘。核对 [数据摘要](https://www.tujia.biz/text/contract.json)、`robots.txt`、`sitemap-index.xml` 和 Search Console 验证文件。页面的 canonical、hreflang 与 sitemap 使用 `https://www.tujia.biz/`，不提交会重定向的裸域名或 hash 路由。
3. 如需回退，在 Apps 恢复上一版网站代码和数据锁，合并后由新的 `main` 自动部署。域名沿用现有配置。Android 数据包另由 Dictionary 发布。

## 词典首屏加载与测速

网页词典先读取现有 3,000 词摘要，再后台补齐其余搜索摘要。摘要保留搜索与筛选字段、列表读音、词性、同音检索头部和方言标签；生成文件 `homophone-search.js` 从完整同音组派生，不单独维护。列表继续使用共享的 `entry-pronunciations.js` 代表音表和 `word-entry.js` 中的读音函数，不在每个检索记录重复存储读音。完整记音转换规则、同音组、词条证据和来源目录仅在详情、同音总览或其他需要它们的页面加载。旧网页和离线阅读器保留原依赖路径。`page-loader.js` 仍负责资源版本、去重、失败重试和导航状态。

Pages 检查中的 `test-dictionary-startup.cjs` 比较完整与精简资源的全部读音、同音链接、方言标签；`test-web-loading.cjs` 验证分批加载、详情、失败重试和导航。测速时用同一 `dictionary.lock.json` 分别构建改动前后的完整网站，再运行（默认每个网络配置每版三次，交替测量，输出中位数，时间单位 ms、流量单位字节）：

```sh
CHROMIUM_EXECUTABLE="$(command -v chromium)" node scripts/benchmark-dictionary-loading.cjs /path/to/before/build/web /path/to/after/build/web 3
```

测速使用空浏览器上下文与本地静态服务器、模拟桌面和快慢移动网络。首条结果和全词库可用是不同指标；首次展开详情须另测，避免将开页的性能收益误认为所有操作都更快。实际访问速度还受设备、CDN、网络和浏览器缓存影响。

独立的分享词条页不使用主站的路由加载器：仅在可补载历史比较内容的路由详情中输出临时占位，避免分享页产生永久空占位；两种详情的词条证据仍使用相同的呈现函数。

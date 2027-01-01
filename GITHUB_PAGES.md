# 发布 www.tujia.biz

正式网站由 Apps 的 [Bizic Apps production Pages](.github/workflows/pages.yml) 发布。PR 和手动运行都能构建网站，但 PR 不会部署。`main` 每次更新都会重新构建，通过全部检查后自动部署到正式域名。手动运行仍可只构建（默认），或勾选 `deploy` 重新发布当前 `main`。

## 语言知识

网页首页、主导航和翻译页通过 `#knowledge` 进入「语言知识」。手机首页将它放在「词汇检索」右侧。电脑端七个主导航入口等宽，悬停「语言知识」可直接进入参考语法、记音对应、历史比较；键盘聚焦或按下方向键也可打开菜单。原有的 `#grammar`、`#notation` 和 `#history` 链接仍能直接打开各自的页面。网页标签「bíxí mǒ áhxī」与离线版分别在 `site/ui-language.js` 的 `knowledge` 和 `offlineKnowledge` 中维护。

打开语言知识时才加载 `site/knowledge.js`、`site/knowledge.css`、`site/knowledge-map.js` 和地形底图 `site/knowledge-terrain.webp`。地图的方言区、行政界线和河流与底图共用投影范围。预览时可对照图注检查来源，切换方言后检查读音、调值和书目是否同步变化。

历史比较的词义选择与原始拟音成组显示，三栏标题旁各有单独的跳转链接。预览不重复显示泛化的站内来源提示；明确的文献出处及完整的来源链接仍保留。

在 `#history` 页，「音系分合」的筛选单位是同源词组。每张图的每一列独立匹配，同列任选其一，所有已选的列都须满足。多音节词的不同音节或同组的不同读音可以分别命中。PBz 和 PNT 列按当前构拟匹配，南部、北部按比较资料中的读音匹配。北部的后接 `+po` 调值另查后接记录。图内「清除筛选」清空三张图的选择，词表旁的按钮清空全部条件。验证步骤见[移动端 QA](docs/mobile-qa.md)。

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

## 词汇检索性能

网页先载入 3,000 条常用词，再在后台载入其余词条。词卡和文献筛选使用首页已有的来源摘要。完整文献目录在打开需要它的页面时载入。网页的两个索引文件使用 format 3，文件名含内容哈希。单文件索引仍为 format 2，离线读本仍使用已展开的记录。

浏览器边下载边解压，下载进度显示压缩字节数。JSON 解析、分批还原词条和别名校验完成后，可查条数才更新。若第二批失败，首批仍可查，重试只请求第二批。英文词元按需生成，分页复用当前查询的分数和顺序。查询、筛选、拼写偏好、词库数组或已载入详情变化时重新计算。复测步骤见[移动端 QA](docs/mobile-qa.md#词典性能对照)。

## 独立词条与历史比较

独立词条与站内词条详情使用同一历史比较模型和渲染器。构建时按归并后的词条 ID 提取所需的构拟、方言见证及汉藏语比较，随单条词条数据发布；不必下载整套历史词表或检索索引。两种入口均支持流水图、表格、比较链接及中英文显示。`scripts/test-lexical-forms-browser.cjs` 检查两种入口的历史比较一致性。

## 检查准备上线的文件

在 [Actions](https://github.com/luggroo/bizic-apps/actions/workflows/pages.yml) 可以查看 PR 或 `main` 的构建；如需单独构建，可手动选择 `main`，保留 `deploy` 未勾选。工作流取锁定的词库、语法引文和译例，生成正式站点。子路径测试用单独的副本。要查看正式产物，下载 `github-pages`，解压外层 ZIP 后在空目录执行以下命令。

```sh
mkdir -p production
tar xf artifact.tar -C production
python3 -m http.server 3000 --bind 127.0.0.1 --directory production
```

产物允许搜索引擎抓取。测试时只在本机提供访问。

浏览器检查会验证普通英文、汉字、土家语拼音和 IPA 的实际字形字体（`scripts/test-unified-typography.cjs`）。CI 安装 Noto Serif CJK；正式站点优先使用访问者设备已有的宋体，不下载新的中文字体。

## 网站统计

Pages 先用原始站点验证功能，再把站点复制到 `build/pages/`，在副本中添加中英文统计选项并拦截外部请求进行测试。正式部署上传这个副本。PR 和未勾选部署的手动构建上传原始站点。预览时不会发起 Google Analytics 请求。

访客在页底选「允许」后才加载统计脚本，可随时在同一位置关闭。部署后用浏览器检查同意前没有 Google 请求，允许后从词典切到语料，核对 GA4 实时报告，并在拒绝后复查刷新页面不加载标签。详见[统计口径与回退](tools/pages/README.md)。不要在共享模板或 Android 读本中添加标签。

## 正式发布

1. 核对 `main` 的提交和 [dictionary.lock.json](dictionary.lock.json)。合并或推送到 `main` 后，查看 [Actions](https://github.com/luggroo/bizic-apps/actions/workflows/pages.yml) 对应的自动运行；必须先通过构建、数据完整性、网站检索、浏览器及生产路径检查，再确认 `deploy` 作业成功。正式部署仅限 Apps 仓库、`main`、`www.tujia.biz`，并在部署前核对构建提交仍是最新 `main`。如遇更新的提交，旧构建停止发布，由新提交的自动运行负责部署。需要重试当前 `main` 时，也可手动勾选 `deploy`。
2. 检查 [例句语料](https://www.tujia.biz/#corpus) 的《土家语课本》第四册（24 课、603 组土汉对照句段）及逐课详情，以及李敬忠、向亮、张军三部专著的词条、记音、引用和 454 条南部例句，再检查 [首页](https://www.tujia.biz/)、[英文页](https://www.tujia.biz/en/)、词条深链接、搜索和网页键盘。核对 [数据摘要](https://www.tujia.biz/text/contract.json)、`robots.txt`、`sitemap-index.xml` 和 Search Console 验证文件。页面的 canonical、hreflang 与 sitemap 使用 `https://www.tujia.biz/`，不提交会重定向的裸域名或 hash 路由。
3. 如需回退，在 Apps 恢复上一版网站代码和数据锁，合并后由新的 `main` 自动部署。域名沿用现有配置。Android 数据包另由 Dictionary 发布。

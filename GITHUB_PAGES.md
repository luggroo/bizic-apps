# 正式网站构建与部署

Bizic Apps production Pages 在 PR 和手动运行时生成根路径站点。完整浏览器测试使用正式站点，子路径和断网测试使用独立副本。只有正式站点进入 github-pages 产物。打包前检查 canonical、Google 验证文件、抓取权限和预览标记。保留页面原有的索引策略。

## 检查产物

下载 Actions 运行中的 github-pages 并解压 ZIP。在空目录执行以下命令。

```sh
mkdir -p production
tar xf artifact.tar -C production
python3 -m http.server 3000 --bind 127.0.0.1 --directory production
```

打开 http://127.0.0.1:3000/ 。该产物可被搜索引擎收录，请勿公开部署到测试域名。也可在仓库中运行 make web 和 python3 tools/check-production.py build/web。

## 正式发布

1. Settings → Pages 的 Source 使用 GitHub Actions，github-pages 环境只允许 main。切换前保留旧站和 DNS，确认旧仓库的 Pages 工作流已停用，保留语言资料发布。
2. 获准切换后，把 www.tujia.biz 从旧 Pages 项目移到新项目。核对域名验证、HTTPS 和回滚所需的旧部署。
3. 从 Actions 选择 Bizic Apps production Pages，在 main 上运行，勾选 Deploy to www.tujia.biz。默认只构建。部署前工作流会核对域名和最新 main 提交。
4. 检查根域到 www 的跳转、首页、英文页、词条深链接、robots.txt、sitemap-index.xml 和 Search Console 验证文件。原有 canonical 继续使用 https://tujia.biz/ 及其子路径。

如需回滚，将 www.tujia.biz 重新绑定旧项目，检查旧站是否恢复，必要时重新启用旧 Pages 工作流并手动部署已验证的版本。不要调整词库发布。

## 本地子路径测试

```sh
make preview
python3 -m http.server 3000 --bind 127.0.0.1 --directory build/preview
```

可另开终端运行 Chromium 检查。该测试自行启动只服务项目子路径的 HTTP 服务，阻断外部请求。

```sh
npm install --prefix build/qa --no-save --ignore-scripts playwright@1.58.2
NODE_PATH="$PWD/build/qa/node_modules" CHROMIUM_EXECUTABLE="$(command -v chromium || command -v google-chrome)" node tools/test-preview.cjs build/preview/bizic-apps
```

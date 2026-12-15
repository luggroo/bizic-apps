# 项目子路径预览

PR 上的 Bizic Apps preview 工作流先按生产配置运行原 Pages 测试，再把临时站点转换为测试站，验证后上传名为 github-pages 的构建产物。PR 不部署。预览产物没有 CNAME，页面带 noindex，canonical 和 hreflang 仍指向 tujia.biz。不要将预览产物用于生产。

## 使用 Actions 产物

在成功的运行页面下载 github-pages 压缩包。在一个空目录解压 ZIP，得到 artifact.tar，然后执行

```sh
mkdir -p preview/bizic-apps
tar xf artifact.tar -C preview/bizic-apps
python3 -m http.server 3000 --bind 127.0.0.1 --directory preview
```

打开 http://127.0.0.1:3000/bizic-apps/ 。即使没有 Pages 权限，也能检查同样的资源路径。自托管时应把 .json.gz 按静态文件提供，不要改名。外部下载、原始文献及媒体链接仍需要访问对应站点。

## 从源码生成

```sh
make preview
python3 -m http.server 3000 --bind 127.0.0.1 --directory build/preview
```

可另开终端运行 Chromium 检查。该测试自行启动只服务项目子路径的 HTTP 服务，阻断外部请求。

```sh
npm install --prefix build/qa --no-save --ignore-scripts playwright@1.58.2
NODE_PATH="$PWD/build/qa/node_modules" CHROMIUM_EXECUTABLE="$(command -v chromium || command -v google-chrome)" node tools/test-preview.cjs build/preview/bizic-apps
```

## 可选测试部署

Settings → Pages 使用 GitHub Actions。合并前可由维护者从 preview/bizic-apps 分支独立部署测试站。检查 github-pages 环境的部署分支授权。工作流进入默认分支后，手动运行 Bizic Apps preview 部署到 https://luggroo.github.io/bizic-apps/ 。不配置自定义域名。noindex 无法提供访问控制。

正式切换前须单独审阅根路径、生产 robots 与站点地图、缓存、证书、域名验证、旧站停发及回滚步骤。保留原站的媒体限制说明，见 [移动端 QA](docs/mobile-qa.md)。

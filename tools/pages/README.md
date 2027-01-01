# 正式网站访问统计

Pages 在浏览器和子路径预览检查通过后，将生成的站点复制到 `build/pages/`。只有正式部署才上传这个副本。PR、只构建的手动运行和本地预览仍用原始站点。不要将统计代码加入 `site/`、`offline/` 或 `scripts/`，这些目录会参与 Android 读本的输入校验。

正式域名顶层页面的页底提供中英文同意选项。访客允许后才会加载 Google Analytics，并在本机保存选择。关闭统计会移除统计框架，清理本网站设置的 GA Cookie，并通知同一浏览器中打开的其他标签页。关闭不会删除已发送的历史数据。Google 服务被阻止或未获同意时，访问量会低估实际使用量。

## GA4

网页数据流使用衡量 ID `G-Z6QPP69J5S`。只加载 Google tag。请勿再通过 GTM 重复安装。标签所在的独立页面没有检索表单或路由变化。该页面与网站同源，用于隔开自动采集的页面上下文，不是浏览器安全沙箱。默认浏览量已关闭。建议在数据流的增强型衡量中关闭浏览器历史记录、站内搜索和表单互动。使用实时报告或 DebugView 核对首次同意后有一次浏览量、滚动时没有新增浏览量、切换栏目后新增一次。

| 事件 | 口径 | 事件参数 |
| --- | --- | --- |
| page_view | 首次打开和切换栏目、界面语言或语法章节。静态词典按页面类别汇总 | page_location、page_title、ui_language |
| entry_view | 站内详情或独立词条加载成功，以词典中的规范编号为准 | entry_id、dialect |
| dictionary_search | 首页或词汇检索中完整索引返回的一组词典结果。相同检索连续重绘和翻页只计一次。首页只看词典有无匹配 | result_status、dialect |
| keyboard_use | 网页键盘每次打开后的首次按键或指针交互 | 无 |
| apk_click | 直达 APK 的点击，无法据此确认下载或安装完成 | platform、app_version |

如需在报告中按参数分组，可在 GA4 自定义定义中登记事件范围的低基数维度。词条编号种类多，适合按需查询。检索无结果率用 empty 的 dictionary_search 次数除以全部 dictionary_search 次数。来源只保留常见搜索引擎和公开平台的域名，其他来源留空。原始搜索词、手写和键盘文本不会作为参数发送。

## 校验

在仓库根目录准备好网站与 Playwright，使用一个不存在的输出目录。

```sh
make web
python3 tools/pages/package.py build/web build/statistics-test
node tools/pages/test-statistics.cjs build/statistics-test build/web
```

测试拦截外部请求，不给真实数据流发送测试访问。Pages 检查生成的 learning.zip，Android 校验检查打包后的 APK 和嵌套 ZIP。撤回此功能时，可将 Pages 上传目录恢复为原始 site 并重新部署。

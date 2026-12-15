# 三仓构建

- 本仓维护语法、界面、读本模板、输入法引擎和应用。语法正文在 grammar/reference-grammar.md，其他模板在同目录。章节 ID、旧锚点和例证顺序属于语法。双花括号内的 evidence 引用指向词库的 data/grammar-only。不要直接编辑取数生成的 docs/reference-grammar.md 或 site 下的例证。
- 词条、语料、校订、候选表、词例专用回归资料及转写依据由 [bizic-dictionary](https://github.com/luggroo/bizic-dictionary) 维护。首页内嵌数据在构建时重新生成。保留必要的真实词语言回归断言、旧 QA 截图和语法正文内的讨论，尚未逐条替换为合成夹具。
- [bizic-translator](https://github.com/luggroo/bizic-translator) 维护翻译实验和公开译例。只按展示清单获取网页与 PDF。五个旧 JSON 地址从相应 PDF 还原。原始查询、实验脚本与记录包不进入网站。

## 构建和回退

运行 make fetch-data 后再启动独立工具。make data、make web、make offline 和 make android 自动取数。make fetch-research 另外恢复词源审计测试资料，make test 自动包含这一步。网站 CI 的专项审计也需要这组数据。运行 python3 tools/test_inputs.py 核对边界。可设置 BIZIC_SOURCES 为本地三仓的共同父目录，按锁定提交读取 Git 对象，忽略工作区修改。

dictionary.lock.json 的 commit、contentRevision、refreshed 和 files 仍按第一阶段约定。研究文件另列 research。assets.inputs 记录每个上游的完整提交及文件映射，每条映射按上游路径、SHA-256 排列。views 依次记录本地模板、证据路径和输出摘要。pdfJson 记录 PDF 路径和旧 JSON 摘要。工具只写被忽略且未跟踪的受管路径，不在原地校订这些缓存。旧锁的 files 仍可读，跨版本回退应同时还原配套代码和锁。

词库发布后在完整克隆上运行 python3 tools/dictionary.py --pin ../bizic-dictionary。引用证据或展示变更时另行更新对应的完整提交、文件摘要及输出摘要，再核查 make check-sync 与译者合同。语法和译例的锁不跟随词库版本自动漂移。语法编译脚本直接重建的结果与历史快照有差异，当前保留词库内已发布的 grammar-reviewed-data.js，需单独审校后替换。签名、更新号分配与 Gitee 发行只在词库进行。

本阶段保留兼容路径。Git 浅取包含该提交的其他对象，不能当作受控原件的访问隔离。未授权材料不得进入公开仓或缓存。不得用历史快照绕过撤回。

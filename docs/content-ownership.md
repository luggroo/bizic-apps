# 更新 Apps 使用的词库

如果 Dictionary 已经改了，网页上还看得到旧释义，先查 [dictionary.lock.json](../dictionary.lock.json) 的 `commit`，再看正式网站上次部署了哪次提交。仅推送词库不会更新网站；Apps 换锁并更新 `main` 后，须等自动部署通过检查才会上线。

## 本地开发

```sh
make fetch-data
python3 tools/test_inputs.py
```

[取数脚本](../tools/dictionary.py)按提交读取 Git 对象，缓存放在 `.cache/dictionary/`。它逐项比对 `files` 中的文件，缺失或内容有变就从该提交恢复。词库校订请在 [Dictionary](https://github.com/luggroo/bizic-dictionary) 做。需要词源审计材料时运行 `make fetch-research`，它还会恢复 `research` 列出的文件。`make test` 自动取这部分资料。

三个仓库在同一个父目录时，可以运行 `BIZIC_SOURCES="$(dirname "$PWD")" make fetch-data`。要用到的提交必须在本地 Git 对象库里。上游工作区里没提交的修改不会带过来。

## 换到已发布的词库版本

1. 在相邻目录准备一份有完整历史的 `bizic-dictionary`。选好已核验的词库提交。需要随包快照时，找到对应的 `Refresh offline dictionary for …` 提交，先检查它的父提交和 Android 发布记录。
2. 在 Apps 根目录运行下列命令。`--pin` 读取相邻仓库的 `HEAD`，并检查第一父链历史。浅克隆会报错。

```sh
git -C ../bizic-dictionary log -2 --format='%h %s'
python3 tools/dictionary.py --pin ../bizic-dictionary
git diff -- dictionary.lock.json
python3 tools/test_inputs.py
make test
make check-sync
make web
```

3. 核对 `commit`、`refreshed` 和 `contentRevision`。遇到脚本识别的快照提交，序号按父提交计算。其他提交按自身第一父链长度计算。对照 Dictionary 四个通道的签名清单，确认联网 APK 内置的序号对应实际发布的内容。只改文档也会增加提交计数，未必有同号更新包。
4. `--pin` 沿用原文件清单。上游增删分片或改名时，同步检查 `files`、`research`、`.gitignore` 及读取这些文件的代码。输入法或 Android 受影响时，另跑 `make wasm`、`make android` 和 `bash keyboard/rime/test.sh`，依赖见[平台说明](input-method-sync.md)。`make wasm` 会写入受管文件，审查生成结果后再取数。
5. 合并后按[网站发布步骤](../GITHUB_PAGES.md)核对自动部署结果。已安装的离线版在更换 APK 后更新。联网版还会检查 [Dictionary 发布的资料](offline-data-updates.md)。

要退回上一版，恢复那一版的锁文件和配套代码，重新取数、验证和构建。已发出的 Android 资料序号继续递增。

## 核对坡脚《汉土家语词典》的读音

[坡脚校订表](https://github.com/luggroo/bizic-dictionary/blob/main/research/han-tujia-errata.tsv)保留每条来源记录的编号和两套拼音、音标。换锁后可用书页 360 的[“漫长”](https://www.tujia.biz/entry/?id=han-tujia-360-967778bb863c0e)核对。当前读音是 `hxier div hxier gaf` /ɣie²¹ ti⁵³ ɣie²¹ ka³⁵/，原表是 `hxir div hxir gaf` /rie²¹ ti⁵³ rie²¹ ka³⁵/。

单条校订记录且只有一种读音时，标题用校后音标。合并多来源的词条继续展示代表音，在“记音与出处”核对各书原记音。按记音和按出处两种视图均列出校订前的拼音和音标。[页图核对表](https://github.com/luggroo/bizic-dictionary/blob/main/research/han-tujia-page-checks.tsv)记录的印刷拼音和音标对应 `printedYe` 与 `printedIPA`，同旧表相同时合并显示。第 29 页“悲泣”的原印、校前词表和校后词条分别作 nxief、hxef、hxief。

## 核对保靖和他砂的词例与山歌

在 Dictionary 校订词头和例句后，将这里的锁文件指向同一批数据。保靖词汇章的例句和第十一章山歌共享书目，但分开浏览。山歌详情逐行显示 IPA、记音字和汉译。书页链接按该行所在页定位，复制引用使用整首歌的页码范围。词条的来源和例句详情保留校订前的记法。标为待核的他砂词头和只留存档的记录仍由词库管理。

```sh
make fetch-research web
node scripts/test-li-qiqun.cjs build/web
node scripts/test-baojing-examples.cjs build/web
node scripts/test-baojing-examples-browser.cjs build/web
```

## 改语法或翻译展示

[语法模板](../grammar/)保留章节、分析、锚点和例证顺序。`{{evidence:…}}` 指向 [Dictionary 的语法引文](https://github.com/luggroo/bizic-dictionary/tree/main/data/grammar-only)。一个引用有时是一整张表。修改原文时沿用原 ID，修改分析时编辑模板。`docs/reference-grammar.md` 是构建结果。

语法引文和 [Translator 的展示文件](https://github.com/luggroo/bizic-translator/tree/main/showcase) 分别锁在 `assets.inputs`。更新对应提交、路径和 SHA-256，再核对 `views` 合成结果及 `pdfJson` 中从 PDF 还原的旧地址。`--pin` 不改这些字段。现有 `grammar-reviewed-data.js` 与重新编译结果有差异，换表前逐条核对。

语法改动要进入 Android 更新包，还要在 Dictionary 更新 `scripts/inputs.lock.json` 和兼容输出。Translator 用 `inputs.lock.json` 取模板和引文。涉及词条 ID、字段、来源、转写或静态路由时，三仓一起跑[兼容检查](translation-skill-contract.md)。

构建只写入受管理的忽略路径。Git 浅取仍可能下载同一提交中的其他文件。未获公开许可的原件请放在受限存储中。

## 南部专著词表与例句

[Dictionary 的三部专著原始词表、对照例句和归并规则](https://github.com/luggroo/bizic-dictionary/tree/main/research/tujia-southern-books)由 Dictionary 维护。Apps 使用锁定版本的数据，并维护对应的南北部记音转换、南部调型变体展示和书页引用；北部比较词表的原始见证不会自动改变输入法候选词表。发布前运行 `node scripts/test-tujia-southern-books.cjs site`，检查三部来源、南部双套拼写、同源归并及 454 条例句。

词典网页的 `homophone-search.js` 与列表代表音字段由 Apps 构建时从同一锁定的词库、同音组和已有读音函数生成。不新增需要人工维护的词库或方言标注，原始词条、见证、同音组与来源完整数据仍按原路径保留。

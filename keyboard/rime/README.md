# 毕兹土家语输入法 · Rime 0.1.5 试用版

适用于带 librime-lua 的鼠须管、小狼毫和仓输入法。安装后先选「土家语 · 调号」，在备忘录输入 ngaf，看到 ngá 和汉义「我」后按空格或点选。正文只应出现 ngá。

Mac 试装可直接打开「毕兹土家语输入法.pkg」。它会保留已有的鼠须管，补齐输入方案。以下手动导入步骤供 ZIP 包使用者参考。[下载 0.1.5 安装包和 ZIP](https://github.com/luggroo/bizic-apps/releases/tag/rime-v0.1.5)。

## iPhone / iPad

1. 安装 [仓输入法](https://apps.apple.com/app/id6446617683)。在系统设置 → 通用 → 键盘 → 键盘 → 添加新键盘中添加仓输入法。
2. 保存 iOS ZIP 到「文件」，保留压缩状态。先备份已有方案。在仓的「输入方案设置」点右上角 + → 导入方案，选取 ZIP。也可以从「文件」分享 ZIP 到仓。若出现导入选项，选「覆盖并部署」，避免「替换并部署」清空原目录。方案内文件使用 bizic 前缀，没有全局配置。
3. 在方案列表中启用「土家语 · 调号」等需要的方案并部署。若使用新版元书，在「输入方案 → ⋯ → 方案列表编辑」将方案加入已选列表，保存并等待部署。回到备忘录，长按地球键切换，使用 26 键键盘。
4. 直打 IPA 如果数字会直接上屏，可用 zza、zzs、zzd、zzf、zzg 分别代替 1、2、3、4、5。例 ngazzdzzg 得 ŋa³⁵。键盘的 Shift、数字和符号是否交给 Rime 由客户端键盘布局决定。

## macOS 和 Windows

1. 从 [Rime 官网](https://rime.im/download/) 安装鼠须管或小狼毫，按安装提示完成登录或重启。Mac 如未显示鼠须管，到系统设置 → 键盘 → 输入法中添加。选择一次该输入法。
2. 打开用户目录。Mac 在访达按 ⇧⌘G 输入 ~/Library/Rime，Windows 按 Win+R 输入 %APPDATA%\\Rime 。自定义目录请从输入法菜单打开。备份原目录。
3. 解压 Desktop ZIP，将四个 bizic*.schema.yaml 放到用户目录根部，将 lua 内的 bizic*.lua 放到用户目录下的 lua 内。已有 lua 文件夹时只添加其中的文件，保留其它脚本。
4. 如果原目录没有 default.custom.yaml，复制包内的同名文件。有此文件时请保留原文件。若原 patch 下已有 schema_list 或 "schema_list/+"，将下面四个列表项追加到该列表，不要重复添加。若未定义方案列表，只在已有 patch 下加入以下整个缩进块。已有复杂的配置时也可通过客户端的方案管理界面勾选这四项。

```yaml
  "schema_list/+":
    - schema: bizic
    - schema: bizic_ye
    - schema: bizic_phone
    - schema: bizic_ipa
```

5. 在输入法菜单点「重新部署」，再在文本框内按 Ctrl 加反引号或 F4（部分 Mac 需 Fn+F4），选「土家语 · 调号」。桌面端可用数字键选词，逗号和句号翻页。空格提交首选。
6. 卸载时从方案列表移除这四项，删除对应的 bizic 文件并重新部署。若此次新增了全局补丁且以后没有修改，可以移除此补丁。已有配置可从备份恢复。

## 整词反查

先查完整词条。例如，输入 `chidongxi` 会找到《汉土家语词典》第 85 页的「吃食」。已有完整记录的汉义只显示词典中的表达。同音的其他汉义仍可选。输入 `maiyu`，先看到「卖鱼」，还可选「买鱼‹组›」。输入 `mairou`，买肉和卖肉各有一项。

「‹组›」表示根据北部词典义项、语料例句或语法材料推测的输入建议，尚未逐条核实母语者用法。每个汉义最多一项。完整词条较多时，可以翻页查看组合。

## 试打

|方案|输入|首选|汉义或用途|
|---|---|---|---|
|调号|ngaf 或 wo|ngá|我|
|调号|gaf 或 chi|gá|吃|
|调号|chifan|zǐ gá|吃饭|
|调号|chidongxi|yě gá|吃东西，对应原词条「吃食」|
|调号|chirou|sǐ gá|吃肉‹组›|
|调号|xiexin|xín á|写信‹组›|
|调号|jianjidan|rǎliě tá|煎鸡蛋‹组›|
|调号|zhongyumi|bāobū diàn|种玉米‹组›|
|调号|xikuzi|kǔ zá|洗裤子‹组›|
|调号|xipingguo|pǐn'gò wō|洗苹果‹组›|
|调号|chirou-lie|sǐ gá-lie|吃肉‹组› · 了|
|调号|kandianshi|diánsí bà|看电视‹组›|
|调号|gahu|gá-hu|吃＋快要|
|调号|galie|gá-lie|吃＋了|
|调号|gaf-ma|gá-ma|名物化|
|调号|gaf-bo-la|gá-bola|连续后缀|
|叶式|chi|gaf|吃|
|叶式|ga-hu|gaf-hux|第二项为 gaf-hur|
|音标词典|ngaf|ŋa³⁵|我|
|音标词典|bav|pa⁵³|看|
|IPA 直打|nga35|ŋa³⁵|直接转写|
|IPA 直打|tjha55|tɕʰa⁵⁵|直接转写|
|IPA 直打|sjih21 或 Cih21|ɕɨ²¹|按读音或字形输入|

输入动词后先别按空格。用 gaf- 或 gafzz 展开后缀，继续输入 hu、lie、ma 等缩小范围。组合也能接后缀，例如输入 chirou-lie 或 chiroulie 得到 sǐ gá-lie。已提交词干可单独输入 -hu 或 zzhu。连打按排名靠前的动词分析，存在同形歧义时请核对。调号式保留原键盘中未定调的后缀，叶式列出可选调。候选旁的 ↗ 表示前缀补全。

## IPA 直打键位

输入一个字母就能选音标。输入 n 会看到 n、ŋ、ȵ、ŋ̍，旁边的 ng、nj、ng: 提示各自的按法。继续打 ng，只剩 ŋ 和 ŋ̍。输入 e 还能看到 ɛ、ə、ɤ 和鼻化形式。用上下方向键或 Tab 选择，空格确认，也可以直接点选。快捷键提示不会写进正文。

输入 ? 得 ʔ，继续打 h 得 ʕ。要把 ʔ 和 h 分开写，输入 ?|h。输入 ae 得 æ，输入 ng: 得 ŋ̍。

先用小写字母组合。ɕ 既可以按读音打 sj，也可以按字形打 C，按 s 或 c 都能找到它。ʂ 等扩展符号用大写键，按 s 也能看到 S 对应的 ʂ。单独的送气符号 ʰ 用 ^h，按 h 也可以选到。

按键按最长组合转换。1–5 表示调值，~ 给前面的元音加鼻化符号，竖线阻止组合。ng 表示 ŋ，n|g 表示 nɡ。退格按原始键次撤销。音标词典按龙山默认值 35 显示升调。IPA 直打保留手动输入的调值，例如 nga24 仍得 ŋa²⁴。音标词典中动词和后缀直接连写，例如 gaf-lie 得 ka³⁵liɛ⁵⁵，chirou-lie 得 sɿ²¹ ka³⁵liɛ⁵⁵。

```
ph pʰ   th tʰ   kh kʰ   tsh tsʰ   tj tɕ   tjh tɕʰ   dj dʑ
sj ɕ    zj ʑ    nj ȵ    ng ŋ      gh ɣ    hh ħ      ?h ʕ
pf ɸ    ?  ʔ    ih ɨ    uy ʉ      uh ɯ    ee ɛ      eh ə
eo ɤ    oo ɔ    aa ɑ    ae æ      ii ɿ    m: m̩      ng: ŋ̍
g ɡ     ^h ʰ    C ɕ

S ʂ     T ʈ     U ʊ     Z ʐ
```

## 范围和排错

- 这一版以北部词表为主。汉语反查使用普通话拼音。汉义显示首条短释，显示长度和样式由客户端控制。音标词典使用项目拼写规则推导，缺少完整映射的词会略过。没有南部独立词库、手写、个性化学习、自动更新或完整句子翻译。
- 不出候选时先检查方案、英文模式和部署日志。确认 lua/bizic_lookup.lua 与四个方案文件的相对位置正确，没有额外目录。需要支持 lua_translator@*模块 的客户端。若能出字却没有汉义，请检查主题是否隐藏候选注释。
- 方案离线查词，脚本没有联网、读取剪贴板或写入输入记录的功能。宿主输入法的权限和隐私设置另行管理。
- 在 Linux 的 librime 1.13.1 与 librime-lua 上测试。三个目标端的安装、键盘布局及候选窗口尚未实机验收。

## 来源

[毕兹学堂](https://www.tujia.biz/) · [构建使用的词库版本](https://github.com/luggroo/bizic-apps/blob/main/dictionary.lock.json) · [早期词表快照](https://github.com/luggroo/bizic-dictionary/tree/efa57e49c6de1cc973791e80e4550976ff4fbd3f)。原项目代码与本扩展代码采用 GPL-3.0-only，署名 luggroo。词典数据和第三方材料沿用各自权利条件。供私人试用，公开再分发前请核对数据授权。

汉语反查排序使用基于 wordfreq 3.1.1 的普通话词频数据（CC BY-SA 4.0），拼音检索键使用 pypinyin。完整署名与许可见压缩包内的 Bizic-mandarin-frequency.txt 和 Bizic-pypinyin-MIT.txt。

[仓输入法导入说明](https://ihsiao.com/apps/hamster/docs/guides/input_schema/) · [新版方案管理](https://ihsiao.com/apps/hamster/v3/docs/guides/settings/rime/) · [Rime 用户目录](https://github.com/rime/home/wiki/UserData)

[独立核心与原生适配实验](../experiment/README.md)提供可选的开发构建。标准导入包继续使用 Lua。

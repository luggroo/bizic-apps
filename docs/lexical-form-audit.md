# 词型分组审查记录

初审时，135 个候选合并条目中，128 案拆分词型，7 案保留同族。137 条含跨词型并列记音的源记录形成 279 个限定读音范围的视图；原始记音、释义、来源标识和见证记录保持原样。全量词条由 **28,294** 个调整为 **28,307** 个，净增 **13** 个。

逐案决定对应 [lexical-form-reviews.js](../site/lexical-form-reviews.js) 中的 `LEXICAL_FORM_REVIEWS`，两对共享词族对应 `LEXICAL_SHARED_FAMILIES`。原始证据来自 [dictionary.json.gz](../site/dictionary.json.gz) 的词条与 `attestations`，以及 [语保分片清单](../site/yubao-manifest.json) 所列调查记录。下列 ID 均可在这些源数据或来源见证中核对。`Tian 86`、`Sun H 91 ZMYY`、`Huang and Dai 92 TBL` 沿用 STEDT 的来源标识。

| 项目 | 数量与处理 |
| --- | --- |
| 原合并候选 | 135 案 |
| 拆分／保留 | 128／7；保留案为 36、83、84、85、86、97、116 |
| 案内词族 | 272 组；两对跨案共享后为 270 个独立审查族 |
| 跨词型源记录 | 137 条，形成 279 个限定读音视图 |
| 原同型近义补并批次 | 43 个既有 canonical 组，合计 174 个原始词条单元 |
| 非唇音 ie/e 补并批次 | 4 个既有 canonical 组，合计 22 个原始词条单元 |
| 追加拼写变体与同义条目核对 | 去重后 76 个词义组，155 个既有 canonical 合为 76 个，减少 79 个词条 |
| 保持独立的额外调查点候选 | 64 个原始词条单元 |
| 撤回的拼写／IPA 冲突候选 | 6 个原始词条单元 |
| 未确定的跨案亲属同形关系 | 9 对，保持分立 |

数量核对：272 个案内组替换 135 个原组增加 137 个条目；两对共享族减少 2 个条目；43 个既有同型近义组补并减少 43 个条目；追加拼写变体与同义条目核对再减少 79 个条目，合计净增 13 个。追加部分的四个审查族与 73 个语义子组存在一处共享关系，去重后为 76 个词义组。73 个语义子组对应 `LEXICAL_SPELLING_VARIANT_GROUPS`。

## 2026 年 12 月 4 日复核

龙山福石的叶氏拼音 f、r 分列。duf「毒」的 /tu²⁴/ 和 /tu³⁵/ 同属 f 调，dur /tu²¹/ 另列。初审统计保留在上表。下表第 34、86、93、100、108 案按本次复核更新，原 135 案中现有 129 案拆分，6 案保留同族。

## 分组依据与来源边界

不同完整词根、不同构词成分以及带新增成分的长短形式分别成族。同一完整词形的来源转写、声调对应和有具体证据的音韵变体保留在族内，原调值逐条保存。词义和调查点与完整词形一起决定归属；同形异义词继续分立。

词型比较以完整音节为单位，采用以下两项等价关系。等价关系用于比较和归组，来源拼写、IPA 和原调值仍逐条展示。

| 比较项目 | 适用范围 | 可核对的词例 |
| --- | --- | --- |
| 调尾 `x/v` | 音节末的调号字母 `x`、`v` 视为变体；声母 `x` 和 `hx` 保持原样，其他调号分别比较。 | 第 1 案 `rix/riv`；第 91 案 `sixhxer/sivhxer`。 |
| 非唇音声母后的 `ie/e` | 有声母且该声母不属于 `b/p/m/f/w` 时，完整韵母 `ie` 与 `e` 视为变体；声母、音节数和其他成分照常比较。 | 第 43 案 `ger/gier`；第 58 案 `hxer/hxier`、`hxerbar/hxierbar`；第 91 案 `sivhxer/sivhxier`。 |

`b/p/m/w` 的音值见[北部声母表](reference-grammar.md#north-2-1)；转换器另识别 `f`，本站 IPA 约定中对应唇部擦音。`hx` 对应软腭擦音 /ɣ/，属于 `ie/e` 等价关系的适用声母。音节分析保留声母、韵母、调尾三个字段，避免把词中的字母 `x` 一律替换；实现入口见[词型比较函数](../site/word-merge.js)和[词型审查表](../site/lexical-form-reviews.js)。

唇音后的 `ie/e`、鼻化／鼻尾以及其他元音、声调对应依各词项的具体来源判断。既有个案所支持的变体保留在相应词族内，其余词项仍需独立证据。

源记录中的 `~` 继续保存在完整原始见证内。读音视图通过 `attestationReadings` 指定属于该词族的完整读音，拼写、IPA 展示和搜索使用该范围。第二个及后续视图使用 `--form-N` ID；这些 ID 标识展示与索引范围，不是新增文献见证。旧 ID、来源 ID 和原始出处继续可追溯。

额外补并限于对应审查族原有的调查点范围。保靖阳朝、碗米坡和《保靖县土家语实录》的独立候选继续单列；135 案原有成员中的调查点信息照旧保留。

表中“高”表示完整记音、词形构造或独立词条给出直接依据；“中”表示采用保守分组，某项音韵条件或词源关系仍缺少材料。这是审查置信等级，不是统计概率。

## 135 案逐项决定

A、B、C 等为案内族标识；第 77 案原 A 族分为 A1、A2。斜线列举同族形式，换行区分词族。源记录栏列出并列记音见证和各族的代表性独立见证；运行数据保存完整成员表。第 10 案 A 与第 29 案 A、第 55 案 B 与第 77 案 B 的共享关系另见后文。

### 第 1—45 案

| 案号／原 ID | 决定 | 审后词型 | 置信 | 依据 | 关键原始见证 ID |
| --- | --- | --- | --- | --- | --- |
| 001 · 做； 工作<br>`han-tujia-727-a5bddebf3a4c42` | 拆分 | A：`riv` / `rix`<br>B：`hxax` | 高 | riv/rix 的 zi 与 hxax 的 ɣa 是两个完整的一音节词形。汉土 riv 和 Brassett ri1 独立支持 A；STEDT 同一条并列 ɣa⁵⁵、zi⁵⁵，应按读音拆开，族内 x/v 及 i/ɿ 记音保留。 | `stedt-rn-289004`<br>`han-tujia-727-a5bddebf3a4c42` |
| 002 · 贴； 粘<br>`han-tujia-239-4782f4cbfbb78a` | 拆分 | A：`avnar` / `axnar`<br>B：`bav` / `bax` | 高 | axnar/avnar 是 a-na 两音节，bax/bav 是 pa 一音节。两族均有独立词条及并列源读音，不是声调或记音差异。 | `stedt-rn-289031`<br>`han-tujia-239-4782f4cbfbb78a`<br>`han-tujia-532-1948c78ebc31d1` |
| 003 · 洞； 孔<br>`w632` | 拆分 | A：`dongrgaf` / `dongxgaf`<br>B：`yixzax` / `yivzar` / `yivzav` | 高 | dongrgaf 组为鼻韵首音节加 ka，yixzax 为 ji-tsa，音节序列不同。另列的 toŋ²¹ka³³ 是单读，明确属于 A，不能因转换器不支持 33 调而另立族。 | `stedt-rn-288477`<br>`stedt-rn-346488`<br>`w632`<br>`w2595` |
| 004 · 抓； 握<br>`han-tujia-86-e64ac6f8b87f51` | 拆分 | A：`kivcir` / `kixcir`<br>B：`zav` / `zax` | 高 | kixcir/kivcir 的 kʰi-tsʰi 两音节与 zax/zav 的 tsa 单音节分别有独立证据。A 内 i/ɨ/ɯ 与 x/v 的差别保留。 | `stedt-rn-288950`<br>`han-tujia-86-e64ac6f8b87f51`<br>`han-tujia-739-a9070a2c915d3c` |
| 005 · 棍子； 棒子<br>`w1124` | 拆分 | A：`karzur`<br>B：`gangxpex` / `ganvpev` / `ganxpex` / `ganvpiev` | 高 | karzur 的 kʰa-tsu 与 gan/ganɡ-phe 一组分别独立记录“拐杖/棍”。首尾音节均不同；B 内鼻化/鼻尾、e/ie/ɤ 和调值差保留为来源变体。 | `stedt-rn-288812`<br>`w1124`<br>`w724` |
| 006 · 撕； 扯<br>`w447` | 拆分 | A：`cixcav` / `civcav` / `cixcax`<br>B：`piev` / `piex` / `pev` | 高 | cixcav/civcav 为 tsʰi-tsʰa，piev/piex 为 pʰe，一组常记“撕/扯”，另一组记“拔”。并列源记录不能把两个完整词形串成同词异读。 | `stedt-rn-289015`<br>`w447`<br>`yubao-60757-v-0786` |
| 007 · 干净； 清洁<br>`stedt-rn-289254` | 拆分 | A：`soflix` / `suoflif` / `soflif`<br>B：`weifsenx` | 高 | soflif/suoflif 的 so-li 与 weifsenx 的 wei-sen 是不同音节序列，独立来源分别支持“干净”与“卫生”。族内元音、调型差异保留。 | `stedt-rn-288922`<br>`stedt-rn-289254`<br>`w2368` |
| 008 · 饭； 食物<br>`w2548` | 拆分 | A：`yer`<br>B：`zir` | 高 | yer 的 je/jɤ 与 zir 的 tsi 是两个一音节词形，各有饭/米饭等独立来源；不因同义合成一个读音变体组。 | `stedt-rn-288772`<br>`w2548`<br>`stedt-rn-367578` |
| 009 · 近； 短<br>`han-tujia-142-cb5ade94a710d7` | 拆分 | A：`zongv` / `zongx`<br>B：`darbaif`<br>C：`zongxkortaix` | 高 | zongx/zongv、darbaif、zongxkortaix 分别为短式、不同词形及带 kho-thai 的扩展式。第三族不能作为 zongx 的读音变体；A 内鼻化/鼻尾和高降调继续并列。 | `stedt-rn-289215`<br>`stedt-rn-289223`<br>`han-tujia-142-cb5ade94a710d7`<br>`han-tujia-287-60c7f6a293fe21` |
| 010 · 差； 不好<br>`w617` | 拆分 | A：`diefkaxlax` / `defkaflav` / `diefkaflaf` / `defkavlav`<br>B：`cavhuov` / `caxhov` / `caxhox` | 高 | diefkaxlax/defkaflav 一组为 te/tie-kʰa-la 三音节；caxhox/cavhuov 一组为 tsʰa-xo/ɸuɔ 两音节。两种完整构形分为 A、B。每族内部已有元音和声调变体均保留。 A 与第 29 案 A 共享词族。 | `stedt-rn-289261`<br>`w617`<br>`han-tujia-50-687921d332ba95` |
| 011 · 灰尘； 灰<br>`stedt-rn-288781` | 拆分 | A：`pextaxcifpix` / `pextaxcifpif`<br>B：`cifpix` / `cifpif` | 高 | pextaxcifpix 比 cifpix 多 phɨe-tha 两个完整音节，源记录也分别列短式和长式；按短词与扩展词分开，不把增添的成分视作记音变体。 | `stedt-rn-288781`<br>`w1710`<br>`w455` |
| 012 · 拉； 扯<br>`han-tujia-317-d3e623bc25c4d4` | 拆分 | A：`cir`<br>B：`cixcir` / `civcir` / `circir` | 高 | cir 是 tsʰi²¹，cixcir 是 tsʰi⁵⁵tsʰi²¹ 的双音节形式；重叠或扩展形式按独立词型展示，保留短式的义项与来源。 | `stedt-rn-288962`<br>`han-tujia-317-d3e623bc25c4d4`<br>`stedt-rn-208665` |
| 013 · 土； 地<br>`han-tujia-129-261dd87c791f54` | 拆分 | A：`peftiv` / `peftix` / `pieftiv`<br>B：`rov` / `rox` | 高 | peftix/pieftiv 是 pʰe-tʰi 双音节，rox/rov 是 zo/zuɔ 单音节。跨源的土/地释义重叠不构成音形等同证据。 | `stedt-rn-288473`<br>`han-tujia-129-261dd87c791f54`<br>`w1953` |
| 014 · 知道； 懂<br>`han-tujia-136-79b00e65d7d1a3` | 拆分 | A：`havrir` / `haxrir`<br>B：`haovxiv` / `haoxxix` | 高 | havrir/haxrir 与 haovxiv/haoxxix 的差别涉及首音节 a/au、第二音节 zi/ɕi 及调型；汉土分别有独立完整词条，STEDT 也并列两读。按不同完整词形分开，不在缺少对应规则时推定为纯音变。 | `stedt-rn-289129`<br>`stedt-rn-289130`<br>`han-tujia-136-79b00e65d7d1a3`<br>`han-tujia-330-db25b72c000141` |
| 015 · 干活儿； 工作<br>`w1035` | 拆分 | A：`jiefrix` / `jiefriv` / `jief riv`<br>B：`gongxhuxrix`<br>C：`yerrix` | 高 | jiefrix、gongxhuxrix、yerrix 虽共享末尾 zi/rix，前面的 tɕe、kũ-xu、je 是不同成分，音节数也不同。按三个完整组合分开；A 内空格、ie/e 和 x/v 差异保留。 | `stedt-rn-288988`<br>`stedt-rn-289184`<br>`w1035`<br>`w768` |
| 016 · 教； 教育<br>`stedt-rn-289027` | 拆分 | A：`afhxif` / `afhxix`<br>B：`jiaofyouf` | 高 | afhxif/afhxix 的 a-ɣɨ 与 jiaofyouf 的 tɕiau-jiu 是两组独立词形，分别有词典证据。特殊源 a³⁵/ɣɨ³⁵ 的斜线含义未核实，原样保留在 A，不据此造出 a³⁵ 和 ɣɨ³⁵ 两个新词。 | `stedt-rn-288921`<br>`stedt-rn-289026`<br>`stedt-rn-289027`<br>`w1015` |
| 017 · 湿； 潮湿<br>`han-tujia-76-0a271111c194c5` | 拆分 | A：`kavbievliev` / `kaxbiexliex` / `kavbevliev`<br>B：`kaxbiex` | 高 | kaxbiexliex 比 kaxbiex 多 le/lie 音节。Brassett 分别以 w1087“粥”和 w1086“湿”记录，STEDT 湿条并列短长两式；二者分开，原有长式“湿/稀饭”等义项不被擅改。 | `stedt-rn-289265`<br>`han-tujia-76-0a271111c194c5`<br>`w1086` |
| 018 · 叔叔； 叔父<br>`han-tujia-497-fcd82030d73c94` | 拆分 | A：`anvbeiv` / `angxbeix` / `anxbeix`<br>B：`nievyevarbav` / `niexyexarbax`<br>C：`nixkoxarbax` | 高 | anxbeix、niexyexarbax、nixkoxarbax 是三个不同亲属称谓的完整构形；后两组共享 ar-bax，但前缀成分不相同。A 内 an/aŋ/ã 和调值差保留。 | `stedt-rn-288700`<br>`stedt-rn-288706`<br>`han-tujia-497-fcd82030d73c94`<br>`han-tujia-294-b580a3ce451d96` |
| 019 · 大； 大的<br>`w442` | 拆分 | A：`civ` / `cix`<br>B：`civbav` / `cixbax` | 高 | civ/cix 与 civbav/cixbax 相差完整 pa/bav 成分，汉土分别收录且 STEDT 明列短长两式。按短词与扩展词分开，不拆散族内高调/降调读法。 | `stedt-rn-289205`<br>`w442`<br>`han-tujia-114-98e6e1cac060d5` |
| 020 · 捆； 系<br>`w1761` | 拆分 | A：`pur`<br>B：`tif` | 高 | pur 的 pʰu²¹ 与 tif 的 tʰi³⁵ 为两个独立词形；汉土“束”原文还分别列 pur 与 tif 义项。个别 pur 源 IPA pha²¹ 已标 sic，应保留冲突证据，不据此另拆族或改成 pʰu。 | `stedt-rn-289072`<br>`w1761`<br>`han-tujia-179-3c45641b5e181a` |
| 021 · 现在； 如今<br>`stedt-rn-288536` | 拆分 | A：`mufnaf` / `mufnav`<br>B：`mufnafmor` | 高 | mufnafmor 比 mufnaf 多 mo²¹，STEDT 同条明确分别列出。长短式独立展示；A 内 naf/nav 的源调值不统一改写。 | `stedt-rn-288536`<br>`han-tujia-120-1bd05a47af9d02` |
| 022 · 山； 山峰<br>`han-tujia-471-97f09e74a3c8ef` | 拆分 | A：`kuvzav` / `kuxzav` / `kuxzax`<br>B：`kuxliex` / `kuvliev` | 高 | kuxzax 的末成分 tsa 与 kuxliex 的 le/lie 不同，Brassett 分别收词，汉土及语保亦有山/山头/山峰的独立支持。共享 khu 不足以认定整词同一。 | `stedt-rn-288471`<br>`han-tujia-471-97f09e74a3c8ef`<br>`w1176` |
| 023 · 撞； 碰撞<br>`han-tujia-743-a3b0f14b0d1060` | 拆分 | A：`panv` / `panr` / `panx` / `pangx`<br>B：`pangxdorlier` | 高 | pangxdorlier 比 panx/pangx 多 to²¹le²¹。短词和带后续成分的完整形式分开；A 内 pʰan/pʰã 及原调值继续保留。 | `stedt-rn-289115`<br>`han-tujia-743-a3b0f14b0d1060` |
| 024 · 游泳； 沐浴<br>`w428` | 拆分 | A：`cerzav` / `cer zav` / `cerzax`<br>B：`zax` | 高 | cerzax/cerzav 有 tsʰe²¹ 成分，zax 为 tsa⁵⁵ 单音节。STEDT 原文并列两式，属于短式与复合/扩展式；A 内不同元音记号及字间空格保留。 | `stedt-rn-289057`<br>`w428` |
| 025 · 老虎； 虎<br>`w1331` | 拆分 | A：`lif`<br>B：`lifbax` | 高 | lif 与 lifbax 分别为 li 和 li-pa，Brassett w1331 与 w1336 独立记录。附加 pa 不是声调或转写变化，分为短长两个词型。 | `stedt-rn-288549`<br>`w1331`<br>`w1336` |
| 026 · 哥哥； 兄<br>`stedt-rn-288712` | 拆分 | A：`arkov` / `arkox` / `arkuov`<br>B：`axrexnaxdix` | 高 | arkox 与 axrexnaxdix 分别为 a-kho 两音节与 a-ze-na-ti 四音节，源记录明确并列。A 内 o/uo 与 x/v 保留，B 单独承接其来源。 | `stedt-rn-288712`<br>`w124` |
| 027 · 踢； 踹<br>`han-tujia-95-983b8cd6b76656` | 拆分 | A：`zaf`<br>B：`xixliex` | 高 | zaf 的 tsa 与 xixliex 的 ɕi-le 是不同完整词形，STEDT 的“踩”并列它们。B 不因与 A 同义而当作音标异写。 | `stedt-rn-288971`<br>`han-tujia-95-983b8cd6b76656` |
| 028 · 伯母； 姨母<br>`han-tujia-45-fb355444e38089` | 拆分 | A：`nierciv` / `niercix` / `niexcix` / `nier civ`<br>B：`bavyevarniev` / `baxyexarniex` | 高 | niercix 与 baxyexarniex 分别为 ne-tsʰi 和 pa-je-a-ne，词形结构不同。两条跨族来源中族内 ne²¹/ne⁵⁵ 差异保留，不另切第三族。 | `stedt-rn-288699`<br>`stedt-rn-288707`<br>`han-tujia-45-fb355444e38089`<br>`han-tujia-651-c3b0924018e6ee` |
| 029 · 破； 破烂<br>`han-tujia-60-2d7f7821045b08` | 拆分 | A：`defkaflaf` / `diefkaflaf`<br>B：`qierdianx` | 高 | defkaflaf/diefkaflaf 与 qierdianx 分别为 te-kha-la 和 tɕʰe-tian 两套完整词形；Brassett 的缺点词条另有独立证据。A 与第 10 例 A 共享词族，分别保留原始义项。 | `stedt-rn-288933`<br>`han-tujia-60-2d7f7821045b08`<br>`w1837` |
| 030 · 石墙； 围墙<br>`w139` | 拆分 | A：`arpif`<br>B：`hongxbax` / `hongvbav` | 高 | arpif 的 a-phi 与 hongxbax 的 xũ-pa 分别有石墙/围墙和木板墙来源。保留两套词形及各自义项，B 内鼻化/鼻尾及高降调差异不拆。 | `stedt-rn-288731`<br>`w139`<br>`w869` |
| 031 · 女儿； 女孩<br>`w302` | 拆分 | A：`biuf`<br>B：`axrexnif` | 高 | biuf 的 piu 与 axrexnif 的 a-ze-ni 分别有独立 Brassett 条目，前者单音节、后者三个成分，作为不同完整形式展示。 | `stedt-rn-288722`<br>`w302`<br>`w145` |
| 032 · 小； 小的<br>`w2173` | 拆分 | A：`suanv` / `suanx`<br>B：`bifkuiv` / `bifkuix` | 高 | suanx/suanv 的 suan 与 bifkuix/bifkuiv 的 pi-khui 分别是单、双音节词形，两个独立 Brassett 条目及汉土词条支持分开。 | `stedt-rn-289206`<br>`w2173`<br>`han-tujia-595-6a2cd4e5d79f54` |
| 033 · 容易； 易<br>`w2578` | 拆分 | A：`yifdiex` / `yifdef` / `yixdiex`<br>B：`songxhox` / `songvhuov` | 高 | yifdiex/yifdef/yixdiex 的 ji-te 与 songxhox/songvhuov 的 sũ-xo 分别有独立词条。保留各族内部调型差异，不能因“容易/轻松”释义近而合并。 | `stedt-rn-289278`<br>`w2578`<br>`w2142` |
| 034 · 时间； 时候<br>`stedt-rn-383001` | 拆分 | A：`sirjier`<br>B：`sirgar`<br>C：`sirjief`<br>D：`sirgaf` | 中 | 按第二音节的声母和声调分列。原记录中的两读各归入相应的 f 调词条。 | `stedt-rn-288498`<br>`stedt-rn-383001`<br>`w2079` |
| 035 · 禁止； 禁止助词<br>`stedt-rn-289387` | 拆分 | A：`tav` / `tax`<br>B：`taxdor` / `tavduor` | 高 | tax/tav 与 taxdor 分别是 tha 与 tha-to，STEDT 原文的长短两式应独立展示。原调值及禁止义保持原样。 | `stedt-rn-289387`<br>`stedt-rn-455073`<br>`han-tujia-33-2a4e06705c0c9d` |
| 036 · 早上； 早晨<br>`stedt-rn-288533` | 保留同族 | A：`zaovguxdiex` / `zaoxguxdiex` / `zaovguvdev` / `zaoxgongxdiex` | 高 | STEDT 同条两读 tsau⁵⁵ku⁵⁵te⁵⁵ 与 tsau⁵⁵kũ⁵⁵te⁵⁵ 仅第二音节鼻化有别；B 的 koŋ 另有独立来源。音节数、成分顺序和语义一致，属于鼻化/鼻尾变体，原 A、B 合为一组。 | `stedt-rn-288533`<br>`w2643` |
| 037 · 亲戚； 亲属<br>`stedt-rn-357718` | 拆分 | A：`zoxnir` / `zovnir` / `zuovnir` / `zofnir`<br>B：`zoxnirmuxnir` / `zuovnirmuvnir` | 高 | zoxnirmuxnir 在 tso-ni 后增加 mu-ni 两音节，与 zofnir/zoxnir 的短式构形不同；Brassett 另有长式词条，分开展示。短式内部声调差异保留。 | `stedt-rn-288728`<br>`stedt-rn-357718`<br>`w2769` |
| 038 · 阿姨； 姨<br>`han-tujia-1-8d64834763fc0e` | 拆分 | A：`nierniev` / `nierniex`<br>B：`niexyexarniex` / `nievyevarniev` | 高 | nierniex 是 ne-ne 两音节，niexyexarniex 是 ne-je-a-ne 四音节。长式有额外完整成分，短长亲属称谓分开。 | `stedt-rn-288701`<br>`han-tujia-1-8d64834763fc0e`<br>`han-tujia-45-48cceba6195172` |
| 039 · 勤快； 勤劳<br>`han-tujia-439-29ecc3256c835f` | 拆分 | A：`aflief` / `afliex`<br>B：`mefdix` / `mefdiv` / `miefdiv` | 高 | aflief 的 a-le 与 mefdix 的 mɨe-ti 是不同音节序列；同一 STEDT 条下并列的两个完整形式各自承接来源。A 内 f/x 及 ie/e 差异保留。 | `stedt-rn-289296`<br>`han-tujia-439-29ecc3256c835f`<br>`han-tujia-209-9d31cb377921b2` |
| 040 · 一半； 半<br>`han-tujia-20-e686a24ee25755` | 拆分 | A：`zav` / `zax`<br>B：`tixkoxlox` / `tivkuovluov` | 高 | zax/zav 为 tsa 单音节；tixkoxlox/tivkuovluov 为 thi-kho-lo 三音节，且两组各有独立来源。不得因同译“半/段”而作同词异读。 | `stedt-rn-289332`<br>`han-tujia-20-e686a24ee25755`<br>`w2262` |
| 041 · 抓； 捉<br>`han-tujia-47-e18af65cfdb70b` | 拆分 | A：`ziuv` / `ziux`<br>B：`zof` / `zuof` | 高 | 汉土“捕”同页分列 ①zuof /tsuo³⁵/ 与 ②ziuv /tsiu⁵³/，还分别给“捕鼠”和“捕猪”例句；该证据支持独立词形及用法。A 的 iu 与 B 的 uo/o 和升调不按通用韵母相似度合并。 | `stedt-rn-288956`<br>`han-tujia-47-e18af65cfdb70b`<br>`w2759` |
| 042 · 跑； 逃跑<br>`han-tujia-409-8bb7cc3e974e5c` | 拆分 | A：`huvcar` / `huxcar` / `huxcax`<br>B：`xivcar` / `xixcar` | 中 | huvcar/huxcar 与 xivcar/xixcar 分别有 Brassett w879 hu4ca3 与 w2433 xi4ca3、各自编号对应的叶式词条，以及 STEDT 并列源读音。相同 -car 不证明前部 xu/ɸu 与 ɕi 为纯记音差；按独立词型分开，族内 ɸ/x 与高降调保留。 | `stedt-rn-288977`<br>`han-tujia-409-8bb7cc3e974e5c`<br>`w2433` |
| 043 · 这； 这个<br>`han-tujia-711-833015706a18a3` | 拆分 | A：`env` / `enx`<br>B：`gaif`<br>C：`ger` / `gier`<br>D：`wongx` / `wongv` | 高 | en、gai、ge、wong 为四套完整指示形式。STEDT 四读依次归 B、D、A、C；汉土第 711 页 gier /kie²¹/“这里”与 Brassett ger“这”同属近指形式，g 后 ie/e 归于 C，原义项分别保存。 | `stedt-rn-289362`<br>`han-tujia-711-833015706a18a3`<br>`w3590`<br>`w733`<br>`han-tujia-711-088c79b348bf0f`<br>`han-tujia-509-100b6d812b43c0` |
| 044 · 孙子； 外孙<br>`han-tujia-517-36cea2dc7a5cd4` | 拆分 | A：`rev` / `rex`<br>B：`revbif` / `rexbif` | 高 | rev/rex 与 revbif/rexbif 分别是 ze 和 ze-pi，后者增加完整 pi 成分。短长亲属形式分开，源词义保持不改。 | `stedt-rn-288726`<br>`han-tujia-517-36cea2dc7a5cd4`<br>`w1907` |
| 045 · 白； 皓<br>`w149` | 拆分 | A：`arsir`<br>B：`arsirkuxlix` / `arsirkuvliv` | 高 | arsir 与 arsirkuxlix 相差 khu-li 两个完整音节，Brassett 分别有短式与长式记录。按不同词型分开，A 内 i/ɿ 记音差别保留。 | `stedt-rn-289245`<br>`w149`<br>`w2971` |

### 第 46—90 案

| 案号／原 ID | 决定 | 审后词型 | 置信 | 依据 | 关键原始见证 ID |
| --- | --- | --- | --- | --- | --- |
| 046 · 苎麻；麻<br>`w445` | 拆分 | A：`cixbax` / `civbav`<br>B：`cerkuf` | 高 | cixbax 与 cerkuf 的第二音节 pa/kʰu、第一音节韵母与调类均不同；Brassett w445、汉土家词典 p738 及Tian 86 STEDT rn288621 分别证明两词型。各族内部保留 tsʰi/tsʰɿ、e/ɘ/ie 记音差异。 | `stedt-rn-288621`<br>`w445`<br>`han-tujia-738-6d02769fc73668` |
| 047 · 姑姑； 姑妈<br>`w1607` | 拆分 | A：`nixkoxarniex`<br>B：`marmaf` / `marmav` / `marmax` | 高 | nixkoxarniex 四音节亲属称谓与 marma- 双音节称谓分开。marmaf/marmav/marmax 暂同族：汉土家 p708 丈母记 marmaf，p685 岳母记 marmav，语保 岳母也有 ma²²ma²⁴；现有材料不支持仅按末调将其划成稳定的亲属语义对立。原亲属义项按见证保留。 | `stedt-rn-288705`<br>`stedt-rn-288703`<br>`stedt-rn-288709`<br>`w1607`<br>`han-tujia-203-8399ccc8b02373` |
| 048 · 多； 很多<br>`w1933` | 拆分 | A：`rir`<br>B：`geivdir` / `geixdir`<br>C：`poxlar` | 高 | rir 单音节、gei-dir 双音节与 pho-la 双音节有不同词干；Tian 86 rn289224 明录三读。原文第三读 pho⁵⁵la²¹ 应恢复到 poxlar 族。 | `stedt-rn-289224`<br>`w1933`<br>`w746` |
| 049 · 围； 包围<br>`w2379` | 拆分 | A：`wor`<br>B：`weir` | 中 | Brassett w2379 wo3 与 w2365 wei3 分立；Tian 86 rn289093 同时录 wo²¹、wuei²¹。未见来源规则将 o 与 uei 当作同一转写，故分立词型，暂不作借词或词源判断。 | `stedt-rn-289093`<br>`w2379`<br>`w2365` |
| 050 · 你们； 你们（第二人称复数）<br>`w5070` | 拆分 | A：`sefnif` / `sefnix`<br>B：`sef` / `sex` | 高 | se-ni 与 se 相差实际 ni 音节，Tian 86 rn289357 分别记 se³⁵ni³⁵ 与 se³⁵。分别建词型；ni 内调差及 se 的来源音值保留。 | `stedt-rn-289357`<br>`w5070`<br>`han-tujia-393-1edb5eae667700` |
| 051 · 倒； 倒塌<br>`han-tujia-313-550835432035b6` | 拆分 | A：`tivkev` / `tixkex`<br>B：`genvgev` / `genxgex` | 高 | tʰi-kʰe 与 ken-ke 的起首成分不同；汉土家 p313、p503 与Tian 86 rn289167 支持两个词型。崩塌、摔打的各自义项不互相覆盖。 | `stedt-rn-289167`<br>`han-tujia-313-550835432035b6`<br>`han-tujia-503-d7ba983e866ea3` |
| 052 · 捡； 捡起<br>`han-tujia-269-153bc230692b73` | 拆分 | A：`tuv` / `tux`<br>B：`tuvtuv` / `tuxtux` | 高 | tʰu 单式与 tʰu-tʰu 重叠式分别记录，音节重复是构词或形态差别；不将其作为同音记法变体。 | `stedt-rn-288955`<br>`han-tujia-269-153bc230692b73`<br>`han-tujia-270-d0ae0e07602054` |
| 053 · 蚕； 家蚕<br>`han-tujia-60-2086b701d9824c` | 拆分 | A：`saiv` / `saix`<br>B：`saivmarmav` / `saivmarmax` / `saixmarmax` / `saixmarmaf` / `saivmarmaf` | 高 | sai 单式与 sai-ma-ma 长式相差两个实际音节。各长式内 ma 的调值按来源保留，不由 x/v 或 f/x 差别再自动拆分。 | `stedt-rn-288584`<br>`han-tujia-60-2086b701d9824c`<br>`han-tujia-265-741fca9b0bf83b` |
| 054 · 爷爷； 祖父<br>`han-tujia-757-aa914eb19dbe51` | 拆分 | A：`parpuv` / `parpux`<br>B：`muvsivarbav` / `muxsixarbax`<br>C：`gaxgongx` / `gavgongv` | 高 | pʰa-pʰu、mu-si-a-pa、ka-ku 三个亲属词型结构不同；Tian 86 rn288694/rn288710 的各读分别归位。 | `stedt-rn-288694`<br>`stedt-rn-288710`<br>`han-tujia-757-aa914eb19dbe51`<br>`han-tujia-550-6591c24aac975a`<br>`han-tujia-550-8b659b6c370364` |
| 055 · 奶奶； 祖母<br>`han-tujia-386-5a1b02e2dcfb14` | 拆分 | A：`avmav` / `axmax`<br>B：`muxsixarniex` / `muvsivarniev` | 高 | a-ma 与 mu-si-a-ne 两个词型相差词干结构；Tian 86 rn288695 明确记录。 B 与第 77 案 B 共享词族。 | `stedt-rn-288695`<br>`han-tujia-386-5a1b02e2dcfb14`<br>`han-tujia-420-336ab21899c504` |
| 056 · 剁； 剁肉<br>`yubao-60757-v-0824` | 拆分 | A：`dov` / `duov` / `dox`<br>B：`gax` / `gav` | 高 | to/tuo 与 ka 不同词干；Tian 86 rn289041 明录二读。do/duo 仍保留为第一族来源记法。 | `stedt-rn-289041`<br>`yubao-60757-v-0824`<br>`stedt-rn-289008` |
| 057 · 来； 来！（祈使）<br>`w683` | 拆分 | A：`enrzir`<br>B：`enrqief` / `enr qief` | 高 | en-tsi 与 en-tɕʰe 的末成分和使用条件不同；汉土家 p319 的来源例句分别为一般来与催促来，Brassett/STEDT 也标后者祈使。作为不同形式分立，保留其语法关系，不声称必为无关词源。 | `stedt-rn-289145`<br>`w683`<br>`w680` |
| 058 · 长； 长的<br>`w938` | 拆分 | A：`hxer` / `hxier`<br>B：`hxerbar` / `hxierbar` | 高 | 短式与带 pa 的长式分别由 Tian 86、Brassett 和汉土支持。汉土第 72 页分列 hxier /ɣ ie²¹/ 与 hxier bar /ɣ ie²¹ pa²¹/；非唇音 hx 后 ie/e 分别在 A、B 内归为变体，完整 -bar 成分仍区分长短词型。 | `stedt-rn-289214`<br>`w938`<br>`w940`<br>`han-tujia-72-d7b632d5f6133d`<br>`han-tujia-72-a5647f5196b1c7` |
| 059 · 姓； 家<br>`w1077` | 拆分 | A：`kar`<br>B：`jiavkar` / `jiarkar` / `jiaxkax` / `jiaxkar` | 高 | kʰa 与 tɕia-kʰa 相差首音节；Tian 86 rn288907 及 Brassett w1077/w992 明录。家、姓和姓氏用例按各来源保留。 | `stedt-rn-288907`<br>`w1077`<br>`han-tujia-609-28bd35deeffb7f` |
| 060 · 女婿； 姑爷<br>`w1458` | 拆分 | A：`maf`<br>B：`axrexnif` | 高 | ma 与 a-ze-ni 为不同音节结构；Tian 86 rn288723 并列的同义表达应分别展示。 | `stedt-rn-288723`<br>`w1458` |
| 061 · 扬谷； 簸<br>`stedt-rn-289049` | 拆分 | A：`haf`<br>B：`pief` | 高 | xa 与 pʰe 为不同词干；Tian 86 rn288998 的排水/放水见证须分别归到两个词型，不能将所有 haf 的扬谷义机械复制给 pief。 | `stedt-rn-288998`<br>`stedt-rn-289049` |
| 062 · 丈夫； 老公<br>`han-tujia-324-83f5bd2fb86f30` | 拆分 | A：`nuovbav` / `noxbax`<br>B：`noxbaxdiex` | 高 | no-pa 与 no-pa-te 相差末成分 te；Tian 86 rn288656 明录两式。 | `stedt-rn-288656`<br>`han-tujia-324-83f5bd2fb86f30` |
| 063 · 缺口； 缺口的<br>`han-tujia-447-7d814ee5784cad` | 拆分 | A：`havpar` / `haxpar`<br>B：`hav` / `hax` | 高 | xa 与 xa-pʰa 为短长式，不是转写差异；汉土家 p447、Brassett w821/w832 与Tian 86 rn289168 支持分开。 | `stedt-rn-289168`<br>`han-tujia-447-7d814ee5784cad`<br>`w821` |
| 064 · 高； 高大<br>`han-tujia-187-cf7d0974537bde` | 拆分 | A：`gaov` / `gaox`<br>B：`gaovgavcar` / `gaoxgaxcar` | 高 | kau 与 kau-ka-tsʰa 相差实际成分；汉土家 p187 与Tian 86 rn289207 支持分开。 | `stedt-rn-289207`<br>`han-tujia-187-cf7d0974537bde`<br>`han-tujia-187-c0ad343d0792ba` |
| 065 · 字； 词<br>`han-tujia-750-55a2370aa9c1a3` | 拆分 | A：`civciv` / `cixcix`<br>B：`wenrhuaf` | 高 | tsʰi-tsʰi 与 wen-xua 的词干、音节均不同；Tian 86 rn288920 同义并列不构成发音变体证据。 | `stedt-rn-288920`<br>`han-tujia-750-55a2370aa9c1a3`<br>`w2371` |
| 066 · 弟弟； 妹夫<br>`w185` | 拆分 | A：`angxngaiv` / `anvngair` / `anxngair` / `angxngair`<br>B：`axrexnaxdix` | 高 | an-ŋai 与 a-ze-na-ti 两个亲属词型结构不同；鼻化/鼻尾差别仍留在 an-ŋai 族内。 | `stedt-rn-288716`<br>`w185` |
| 067 · 围圈； 牲畜圈<br>`w1090` | 拆分 | A：`karcar`<br>B：`wufcox` / `wufcov` | 高 | kʰa-tsʰa 与 wu-tsʰo 两个组成成分均不同，Tian 86 rn288749 明录；牲畜圈的同义关系不足以并为同词变体。 | `stedt-rn-288749`<br>`w1090`<br>`stedt-rn-370821` |
| 068 · 儿媳妇； 儿媳<br>`w1759` | 拆分 | A：`puf`<br>B：`goxliex` | 高 | pʰu 与 ko-le 为不同词型；Tian 86 rn288721 明录。 | `stedt-rn-288721`<br>`w1759` |
| 069 · 曾祖母； 曾外祖母（原义未区分）<br>`w2228` | 拆分 | A：`taiftaix` / `taiftaif`<br>B：`revkavrevnir` / `rexkaxrexnir` | 高 | tʰai-tʰai 与 ze-kʰa-ze-ni 为不同结构的亲属称谓；Tian 86 rn288693 明录。 | `stedt-rn-288693`<br>`w2228`<br>`han-tujia-698-eea6362da5440e` |
| 070 · 姐夫； 表姐<br>`stedt-rn-288715` | 拆分 | A：`gofguix` / `guofguif` / `gofguif`<br>B：`axrexnaxdix` | 高 | ko-kuei 与 a-ze-na-ti 为不同词型；原 canonical rn288715 本身为两读源记录，完整原记录保留而其展示读音分配至各族。 | `stedt-rn-288715`<br>`yubao-60757-v-2372` |
| 071 · 竹子； 竹<br>`stedt-rn-364958` | 拆分 | A：`muv` / `mux`<br>B：`muvnier` / `muxnier` | 高 | mu 与 mu-ne 相差末音节；汉土家 p736 与Tian 86 rn288606 明录单式、长式。 | `stedt-rn-288606`<br>`stedt-rn-364958`<br>`han-tujia-736-5e29a56863d579` |
| 072 · 长工； 工人<br>`han-tujia-72-c1059ce6cf8e76` | 拆分 | A：`hur riv-mav` / `hurrixmax` / `hurrivmav`<br>B：`gongxrinr` | 高 | xu-zi-ma 与 kuŋ-zin 的词干结构不同；Tian 86 rn288679 并列同义表达应分开。 | `stedt-rn-288679`<br>`han-tujia-72-c1059ce6cf8e76` |
| 073 · 红； 赤<br>`han-tujia-234-001d357d991662` | 拆分 | A：`mianvjiev` / `mianxjiex`<br>B：`mianxjiexjiex` / `mianvjievjiev` | 高 | mian-tɕe 与 mian-tɕe-tɕe 是基本式和重叠扩展式；实际重复音节不列作发音变体。 | `stedt-rn-289242`<br>`han-tujia-234-001d357d991662`<br>`han-tujia-234-2e206adb142482` |
| 074 · 大炮； 铳（枪<br>`han-tujia-116-6e33df0d21cf26` | 拆分 | A：`congfcivbav` / `congfcixbax`<br>B：`congf` | 高 | tsʰuŋ 与 tsʰuŋ-tsʰi-pa 分为短、长词型。大炮见证 rn288807 确实同时录两式，其原义项不能按常识删掉；各见证独立保留。 | `stedt-rn-288807`<br>`han-tujia-116-6e33df0d21cf26`<br>`w464` |
| 075 · 蜜蜂； 蜂<br>`han-tujia-172-cd57956429555a` | 拆分 | A：`mivmav` / `mixmax`<br>B：`cefcevmav` / `cefcexmax` | 高 | mi-ma 与 tsʰe-tsʰe-ma 词干不同；Tian 86 rn288579 并列二者，不能因共同 ma 结尾合并。 | `stedt-rn-288579`<br>`han-tujia-172-cd57956429555a`<br>`han-tujia-172-eb68449f51d1cd` |
| 076 · 姐姐； 堂姐<br>`han-tujia-282-0151cb442f6a2b` | 拆分 | A：`afdav` / `afdax`<br>B：`taxdiexnif` | 高 | a-ta 与 tʰa-te-ni 两个亲属称谓结构不同；Tian 86 rn288714 明录。 | `stedt-rn-288714`<br>`han-tujia-282-0151cb442f6a2b` |
| 077 · 外婆； 外祖母<br>`han-tujia-551-486fa5a928533d` | 拆分 | A1：`barbuv` / `barbux`<br>A2：`karbur`<br>B：`muvsivarniev` / `muxsixarniex` | 高 | A 族的两种词型分别有独立依据：汉土家 p325 姥姥分列①八补 bar buv /pa²¹pu⁵³/、②卡不 kar bur /kʰa²¹pu²¹/；p551 另列 mu-si-a-ne。三族分立。完整Tian 86 rn288711 第三读 mu⁵⁵si⁵⁵a²¹ne⁵⁵ 为完整的第三读，归入 B。 B 与第 55 案 B 共享词族。 | `stedt-rn-288711`<br>`han-tujia-551-486fa5a928533d`<br>`w1088`<br>`han-tujia-551-4eb75ff439b5cd` |
| 078 · 茶盘； 盘子<br>`w200` | 拆分 | A：`baf`<br>B：`pangrzir` / `panrzir` | 高 | pa 与 pʰan-tsi 为不同长度词型；Tian 86 rn288839 明录。pʰan/pʰaŋ/鼻化记号仍同族。 | `stedt-rn-288839`<br>`w200`<br>`w1698` |
| 079 · 软； 荏<br>`w248` | 拆分 | A：`bef`<br>B：`bierbiev` / `berbef` / `berbex` | 高 | pe 与 pe-pe 为单式、重叠式；Tian 86 rn289237 及 Brassett w248 支持分开。 | `stedt-rn-289237`<br>`w248`<br>`stedt-rn-222435` |
| 080 · 伯伯； 伯父<br>`stedt-rn-288698` | 拆分 | A：`bavyevarbav` / `baxyexarbax`<br>B：`befbef` / `befbex` | 高 | pe-pe 与 pa-je-a-pa 为不同亲属词型；Tian 86 rn288698 本身为两读源记录，应分配真实读音。 | `stedt-rn-288698`<br>`han-tujia-45-d8715d6923ac6f`<br>`stedt-rn-356962` |
| 081 · 舅舅； 舅父<br>`stedt-rn-288704` | 拆分 | A：`jiufjiux` / `jiufjiuf`<br>B：`nixkoxarbax` / `nivkuovarbav` | 高 | tɕiu-tɕiu 与 ni-kʰo-a-pa 为不同亲属词型；Tian 86 rn288704 本身为两读源记录，分别展示并保留来源义项。 | `stedt-rn-288704`<br>`w1072`<br>`w1606` |
| 082 · 在； 存在<br>`han-tujia-691-7936c14cf0a274` | 拆分 | A：`gaovlar` / `gaoxlar` / `gaov lar`<br>B：`lar` | 高 | la 与 kau-la 相差前置 kau 成分；汉土家 p691 与Tian 86 rn289156 明录。 | `stedt-rn-289156`<br>`han-tujia-691-7936c14cf0a274`<br>`han-tujia-691-e12fa2fe76b83a` |
| 083 · 搅； 搅拌<br>`han-tujia-278-c928910bf8893c` | 保留同族 | AB：`afhxaf` / `afaf` / `afax` | 高 | 保留同族，有直接同一来源内部证据：汉土家 p21 拌的词头为 af af /a³⁵a³⁵/，同条例句拌菜却写 hav cev af hxaf；p278 搅/搅拌为 af hxaf，两式同为两音节。此处 ɣ 的有无不足以建立不同词型，更不是长短词或异根同义词。 | `han-tujia-278-c928910bf8893c` |
| 084 · 萝卜； 芜菁<br>`han-tujia-353-f4719eb83cc7a8` | 保留同族 | AB：`lavbev` / `laxbex` / `laxbaix` | 中 | 保留同族（审慎）。Tian 86 rn288629 的 la-pai/la-pɨe 同为 la+p 的双音节结构，其余材料分别记 la-pe/la-pɘ/la-pɤ/la-pɯe，未见增删语素或词义对立证据。芜菁/萝卜的来源释义差异必须保留；不据此宣称二者植物学同一。 | `stedt-rn-288629`<br>`han-tujia-353-f4719eb83cc7a8` |
| 085 · 平； 平坦（地形）<br>`w284` | 保留同族 | AB：`bixtiaox` / `bixtiex` / `bivtev` | 中 | 保留 bixtiaox/bixtiex/bivtev 为同族。Tian 86 rn289230 两式同为 pi-tʰV 双音节、同义；Brassett、语保与汉土家 p419 分别支持该韵母变体。没有增删成分。 | `stedt-rn-289230`<br>`w284` |
| 086 · 蚯蚓； 曲蟮<br>`w1192` | 拆分 | AB：`kuaixqixlax` / `kuaifqirlaf` / `kuaifqirlax` / `kuaifqixlax` / `kofqixlar`<br>C：`kuaifqirlar` | 中 | 单列 stedt-rn-363610 所记的末音节 r 调读法。保留 stedt-rn-288598 的两种原读。 | `stedt-rn-288598`<br>`w1192` |
| 087 · 懒； 怠惰<br>`w1290` | 拆分 | A：`langxpex` / `lanvper` / `langxper`<br>B：`langxpergaf` | 高 | lan-pʰe 与 lan-pʰe-ka 为短、长式；Tian 86 rn289297 明录实际额外 ka 音节。 | `stedt-rn-289297`<br>`w1290` |
| 088 · 草； 饲草<br>`w2060` | 拆分 | A：`sir`<br>B：`sirkarcar` | 高 | sir 与 sir-kar-car 分为基本式及带 kar-car 的长式。Brassett w2060/w2092、STEDT rn453670 和Tian 86 rn288642 支持两个词型；si/sɿ 只在各自词型内部保留为来源发音记法。 | `stedt-rn-288642`<br>`w2060`<br>`w2092` |
| 089 · 小米； 谷<br>`w2415` | 拆分 | A：`wuxsox`<br>B：`hxir` | 高 | ɣi 与 wu-so 为不同词干和音节结构；Tian 86 rn288618 同义并列不能据此当同词变体。 | `stedt-rn-288618`<br>`w2415`<br>`w951` |
| 090 · 亿； 很多<br>`w2574` | 拆分 | A：`yif`<br>B：`zaof` | 高 | ji 与 tsau 为不同词干。Tian 86 rn289328 并列二者，汉土家 p180 垓注指一万万；保留其原数值与释义记录，不用现代汉语亿/兆的习惯改写来源。 | `stedt-rn-289328`<br>`w2574`<br>`w2638` |

### 第 91—135 案

| 案号／原 ID | 决定 | 审后词型 | 置信 | 依据 | 关键原始见证 ID |
| --- | --- | --- | --- | --- | --- |
| 091 · 问； 询问<br>`stedt-rn-289096` | 拆分 | A：`sivhxer` / `sixhxer` / `sivhxier`<br>B：`sixlier` | 中 | si- 后分别为 ɣɨe/ɣɤ/ɣie 与 le/liɛ，Brassett w2087、w2106 独立收词，Tian 86 并列两式。汉土发问、问、询问等完整词形 siv hxier /si⁵³ ɣie²¹/ 归 A；hx 后 ie/e 与调尾 x/v 在 A 内视为变体，A、B 的第二音节声母仍有区别。 | `stedt-rn-289096`<br>`w2087`<br>`w2106`<br>`han-tujia-155-8d27abccbcbf08`<br>`han-tujia-564-512208d9b50194` |
| 092 · 刮风； 风吹<br>`stedt-rn-412841` | 拆分 | A：`refsuv` / `refsux`<br>B：`refsuxsux` / `refsuv suv` | 高 | Tian 86 并列 ze³⁵su⁵⁵ 与 ze³⁵su⁵⁵ su⁵⁵，后一式新增完整 su 音节；汉土 p98 分词审查为 refsuv suv 名词—动词结构。两音节词与三音节构式分列。 | `stedt-rn-289159`<br>`stedt-rn-412841`<br>`stedt-rn-218406` |
| 093 · 茶； 茶水<br>`han-tujia-66-89159c39b4f874` | 拆分 | A：`afcev` / `afcex`<br>B：`roxbux`<br>C：`arcex` | 高 | 首音节 af、ar 分列。afcev 与 afcex 保留 x/v 对应。roxbux 另列。 | `stedt-rn-288779`<br>`han-tujia-66-89159c39b4f874` |
| 094 · 低； 矮<br>`w575` | 拆分 | A：`dix`<br>B：`dixgaxcar` | 高 | ti⁵⁵ 与 ti⁵⁵ka⁵⁵tsʰa²¹ 相差两个完整追加音节，不是单音节音值变化；与 草 sir/sirkarcar 同类，按短式/扩展式分列。 | `stedt-rn-289208`<br>`w575` |
| 095 · 伯伯； 岳父<br>`w1099` | 拆分 | A：`karkir`<br>B：`nixkoxarbax` / `nifkuovarbav` | 高 | kʰa²¹kʰɨ²¹ 与 ni⁵⁵kʰo⁵⁵a²¹pa⁵⁵ 是不同称谓。岳父、姑父、伯伯须保留各来源实际释义，不据汉语词目互相转写两个词族的用义。 | `stedt-rn-288708`<br>`stedt-rn-288702`<br>`w1099`<br>`stedt-rn-453926` |
| 096 · 蜻蜓； 蚂螂<br>`w1950` | 拆分 | A：`ruanxguxlixmarmax`<br>B：`ruanfbuflif` / `ruanfbuxlix` / `ruanfbufliv` | 高 | zuã⁵⁵ku⁵⁵li⁵⁵ma²¹ma⁵⁵ 与 zuã³⁵pu³⁵li³⁵ 的构成和音节数不同；第一式末有 ma-ma，第二式为三音节。共同义及共同首音节不足以视为同词异读。 | `stedt-rn-288581`<br>`w1950`<br>`han-tujia-441-563a78a039b01b` |
| 097 · 针； 缝衣针<br>`stedt-rn-374728` | 保留同族 | AB：`anxngax` / `anvngav` / `angxngax` / `axngaix` | 中 | Tian 86 ã⁵⁵ŋa⁵⁵ 与 a⁵⁵ŋai⁵⁵ 保持同一双音节 a-ŋa 骨架，仅首元音鼻化和末元音单/双元音有别；Huang and Dai 92、Sun H 91、汉土和语保分别佐证两端。未发现新增构词成分或独立根证据，不据拼式距离拆词。 | `stedt-rn-288803`<br>`stedt-rn-374728` |
| 098 · 斗笠； 斗篷<br>`stedt-rn-288752` | 拆分 | A：`nievtiv` / `niertif`<br>B：`dongxpongr` | 高 | ne²¹tʰi³⁵ 与 tũ⁵⁵pʰũ²¹ 是不同完整词形。斗笠/斗篷/披风/笠的中文释义按各证据保留，中文检索词重合不是同词依据。 | `stedt-rn-288752`<br>`han-tujia-138-d5e26dfbe34da5` |
| 099 · 以后； 今后<br>`stedt-rn-455273` | 拆分 | A：`qirnief`<br>B：`taxniex` | 高 | tʰa⁵⁵ne⁵⁵ 与 tɕʰi²¹ne³⁵ 虽共享第二音节段音，第一音节实词部分不同；独立列 taxniex 与 qirnief，后者既有时间/空间用义保留。 | `stedt-rn-289373`<br>`stedt-rn-455273` |
| 100 · 星星； 星<br>`stedt-rn-180207` | 拆分 | A：`sivrir` / `sixrir`<br>B：`sixrirburlir` / `sixrixburlir`<br>C：`sixrirbuflif` / `sivrirbuflif` | 高 | si⁵⁵zi²¹ 与 si⁵⁵zi²¹pu³⁵li³⁵ 是短式及含完整 pu-li 成分的扩展式；原 canonical 主记录是长式，原 ID 应继续指长式。 | `stedt-rn-288452`<br>`han-tujia-606-17260f0001fe31`<br>`stedt-rn-180207` |
| 101 · 梨； 梨子<br>`han-tujia-329-bbab0af14ad976` | 拆分 | A：`bevlievsiv` / `bexliexsix`<br>B：`bexsix` | 高 | Tian 86 明列 pɨe⁵⁵le⁵⁵si⁵⁵ 与 pɨe⁵⁵si⁵⁵；完整 le 音节的有无应分列，无需猜测 le 具体语素义，保留长短式相关关系。 | `stedt-rn-288637`<br>`han-tujia-329-bbab0af14ad976` |
| 102 · 李子； 李<br>`han-tujia-330-6415b7f9657b99` | 拆分 | A：`savlievsiv` / `saxliexsix`<br>B：`saxsix` | 高 | Tian 86 明列 sa⁵⁵le⁵⁵si⁵⁵ 与 sa⁵⁵si⁵⁵，汉土 p330、Brassett、语保佐证长式。完整 le 音节有无属于两种构词形式。 | `stedt-rn-288636`<br>`han-tujia-330-6415b7f9657b99` |
| 103 · 青蛙； 蛙<br>`han-tujia-440-42fd5cb839f527` | 拆分 | A：`kavqierbar` / `kaxqierbar`<br>B：`kerqiexmar` | 中 | Tian 86 并列 kʰa⁵⁵tɕʰe²¹pa²¹ 与 kʰɨe²¹tɕʰe⁵⁵ma²¹；末段 pa/ma 和前两音节组合不同。无证据把 pa/ma 当同环境常规变音，分别保存两种形式。汉土四条 kavqierbar 同族。 | `stedt-rn-288571`<br>`han-tujia-440-42fd5cb839f527` |
| 104 · 天； 日<br>`han-tujia-456-55290492d015b5` | 拆分 | A：`naor`<br>B：`nanrcir` / `naorcir` | 高 | nau²¹ 与 nau²¹tsʰi²¹ 相差完整 tsʰi 音节；汉土 太阳 写 nanrcir 但 IPA 为 nau²¹tsʰi²¹，按原 IPA 归长式，保留原字形。 | `stedt-rn-288450`<br>`han-tujia-456-55290492d015b5`<br>`han-tujia-521-88f20b41a5ba43` |
| 105 · 甜<br>`w2271` | 拆分 | A：`tianr`<br>B：`tianrcaxcax` | 高 | tʰiã²¹ 与 tʰiã²¹tsʰa⁵⁵tsʰa⁵⁵ 相差两个完整叠音成分，相关但不是同一裸词的读音变体。 | `stedt-rn-289287`<br>`w2271` |
| 106 · 老人； 老头儿<br>`w4767` | 拆分 | A：`porpax`<br>B：`porpaxcix` | 高 | Brassett w4767 porpax 与 w4769 porpaxcix 独立记录；Tian 86 并列，长式多 tsʰi⁵⁵，按有无构词成分拆分。 | `stedt-rn-288658`<br>`w4767`<br>`w4769` |
| 107 · 白天； 昼<br>`w5290` | 拆分 | A：`taixnier` / `taivnier`<br>B：`taixnierkuf` | 高 | tʰai⁵⁵ne²¹ 与 tʰai⁵⁵ne²¹kʰu³⁵ 有无完整 kʰu³⁵ 音节；保留同义关系及各地元音/调值，不把追加成分当音值变体。 | `stedt-rn-288532`<br>`w5290` |
| 108 · 木匠<br>`stedt-rn-288666` | 拆分 | A：`mufjianx` / `mufjianf`<br>B：`karzor`<br>C：`murjianf`<br>D：`karzof` | 高 | 按词干和 f、r 调分列。mufjianf 与 mufjianx 保留已审订的本调和变调关系。 | `stedt-rn-288666`<br>`w1579`<br>`yubao-60757-v-0592` |
| 109 · 谷壳； 剥壳（原义未细分）<br>`stedt-rn-288782` | 拆分 | A：`kuovcuov` / `koxcox`<br>B：`pextaxkoxcox` | 高 | kʰo⁵⁵tsʰo⁵⁵ 与 pʰɨe⁵⁵tʰa⁵⁵kʰo⁵⁵tsʰo⁵⁵ 相差完整双音节限定成分；谷壳/糠/外稃等义保留来源范围，分开基本词与限定复合词。 | `stedt-rn-288782`<br>`han-tujia-174-acf221a8547b79` |
| 110 · 第五<br>`stedt-rn-228198` | 拆分 | A：`difwux` / `difwuv`<br>B：`ongxdixguix` / `wongxdixguix` | 高 | ti³⁵wu⁵⁵ 与 ũ⁵⁵ti⁵⁵kuei⁵⁵ 是不同序数构式，音节数及成分次序不同；后者 ong/wong、元音鼻化等记法同族保留。 | `stedt-rn-289331`<br>`stedt-rn-228198`<br>`w1662` |
| 111 · 爬； 匍匐<br>`han-tujia-423-9f698276877624` | 拆分 | A：`pivpav` / `pixpax`<br>B：`sixpix` | 高 | si⁵⁵pʰi⁵⁵ 与 pʰi⁵⁵pʰa⁵⁵ 是不同音节组合；汉土、Brassett 佐证 pʰi-pʰa，Tian 86 另列 si-pʰi，共有一个音节不足以合并。 | `stedt-rn-288982`<br>`han-tujia-423-9f698276877624` |
| 112 · 窗户； 窗<br>`han-tujia-97-26db720ed5250a` | 拆分 | A：`lianfcuanv` / `lianfcuanx`<br>B：`lianfgangx` | 中 | liã³⁵kã⁵⁵ 与 liã³⁵tsʰuã⁵⁵ 第二构词部分不同，未见证明 kã/tsʰuã 是本词常规转写差异的证据，拆为 lianfgangx 与 lianfcuanx。 | `stedt-rn-288735`<br>`han-tujia-97-26db720ed5250a` |
| 113 · 妹妹<br>`han-tujia-366-8ecdeeb45d022c` | 拆分 | A：`rongv` / `rongx`<br>B：`taxdiexnif` | 高 | zũ⁵⁵ 与 tʰa⁵⁵te⁵⁵ni³⁵ 为一音节和三音节两种称谓，rong 族内部鼻化、鼻尾、调值差别保留。 | `stedt-rn-288717`<br>`han-tujia-366-8ecdeeb45d022c` |
| 114 · 这里； 就此<br>`han-tujia-711-4db8c525cda73d` | 拆分 | A：`wongvduv` / `wongxdux`<br>B：`gaifdux` | 高 | kai³⁵tu⁵⁵ 与 ũ⁵⁵tu⁵⁵ 共享末段 tu，但前部指示成分不同；汉土、Brassett 各有完整记录，应分开。 | `stedt-rn-289363`<br>`han-tujia-711-4db8c525cda73d`<br>`w3592` |
| 115 · 桃子<br>`han-tujia-525-520be914fa3712` | 拆分 | A：`xirxirbuflif` / `xirxirbuflix`<br>B：`taorzir` | 高 | ɕi²¹ɕi²¹pu³⁵li⁵⁵ 与 tʰau²¹tsi²¹ 音段和长度不同，前者有汉土记录，后者有 Brassett、STEDT 记录，为同义两词。 | `stedt-rn-288635`<br>`han-tujia-525-520be914fa3712`<br>`w2245` |
| 116 · 线<br>`han-tujia-588-4d6388b9d97bde` | 保留同族 | AB：`tongvmongr` / `tongxmongr` / `tuxmur` | 高 | Tian 86 thu⁵⁵mu²¹~thũ⁵⁵mũ²¹ 逐音节完全对应，仅区别鼻化；Huang and Dai 92 thoŋ⁵⁵moŋ²¹、Brassett tong4mong3、汉土 thuŋ⁵³muŋ²¹ 组成同一词的来源读法。鼻化/鼻尾/口化无新增词根或语素，应同组保留。 | `stedt-rn-288804`<br>`han-tujia-588-4d6388b9d97bde` |
| 117 · 葡萄； 野葡萄<br>`w418` | 拆分 | A：`cerpangfsix` / `cerpangxsix`<br>B：`banflievsiv` / `bangfliexsix` | 高 | tsʰe²¹pʰã⁵⁵si⁵⁵ 与 pã³⁵le⁵⁵si⁵⁵ 的前部成分不同；汉土后者具体释为 野葡萄，保持来源限定，共有末 si 不足以合并。 | `stedt-rn-288640`<br>`w418`<br>`han-tujia-639-a222c7a20e7173` |
| 118 · 中午； 傍响<br>`w1664` | 拆分 | A：`ongxgargafzux` / `wongvgargafzuv` / `wongxgargafzuf` / `wongxgargafzuv`<br>B：`bangfrifzongx` | 高 | ũ⁵⁵ka²¹ka³⁵tsu³⁵ 与 pã³⁵zi³⁵tsũ⁵⁵ 是不同四音节/三音节形式；拆分后前者 ong/wong 与声调变体保留同族。 | `stedt-rn-288534`<br>`w1664` |
| 119 · 石灰<br>`w2086` | 拆分 | A：`sifhuix`<br>B：`arbarburcif` | 高 | a²¹pa²¹pu²¹tsʰi³⁵ 与 si³⁵xuei⁵⁵ 是不同构词形式；si-hui 内部 Brassett ɸuei 和 STEDT xui/xuei 原音值保留，不因转写差再拆分。 | `stedt-rn-288736`<br>`w2086` |
| 120 · 树枝； 分支<br>`stedt-rn-288648` | 拆分 | A：`karmongrafjiex` / `karmongrafjief`<br>B：`afjiefkarjief`<br>C：`kha²¹a³⁵tɕe⁵` | 高 | Tian 86 原始三式为 kha²¹mũ²¹a³⁵tɕe³⁵、a³⁵tɕe³⁵kha²¹tɕe³⁵、kha²¹a³⁵tɕe⁵，分别是四音节、另一组合四音节和少 mũ 的三音节式；第三式末调仅 ⁵，须隔离保留，不补成 ⁵⁵、不丢弃。 | `stedt-rn-288648`<br>`w1103` |
| 121 · 咸； 咸津津<br>`stedt-rn-289290` | 拆分 | A：`nar`<br>B：`narsivsiv` / `narsixsix` | 高 | na²¹ 与 na²¹si⁵⁵si⁵⁵ 相差完整 si-si 扩展成分；汉土另列 咸津津，来源义项支持长短形式分开。 | `stedt-rn-289290`<br>`han-tujia-585-5c98609f589475`<br>`han-tujia-585-d9eb60bb849451` |
| 122 · 臭的； 臊<br>`stedt-rn-289292` | 拆分 | A：`nanr` / `nangr`<br>B：`nangrsixsix` | 高 | nã²¹ 与 nã²¹si⁵⁵si⁵⁵ 相差 si-si 扩展成分；nan/nang 鼻化和鼻尾记法留在短式同族，不跨长度合并。 | `stedt-rn-289292`<br>`han-tujia-467-8425e7c8156c53` |
| 123 · 错； 错误<br>`stedt-rn-288934` | 拆分 | A：`cofwux` / `cofwuf`<br>B：`dierkarlaf` | 高 | te²¹kʰa²¹la³⁵ 与 tsʰo³⁵wu³⁵ 不是同词转写差，分为 dierkarlaf 与 cofwuf/cofwux；后者末调来源差同族保留。 | `stedt-rn-288934`<br>`stedt-rn-226056` |
| 124 · 曾祖父； 曾外祖父（原义未区分）<br>`han-tujia-698-c41c7402b74ec1` | 拆分 | A：`taifgongv` / `taifgongx`<br>B：`niertifkextif` | 高 | tʰai³⁵kũ⁵⁵ 与 ne²¹tʰi³⁵kʰɨe⁵⁵tʰi³⁵ 音段结构、长度不同；原义未区分父系/母系，拆分不能补定，在两族保留原范围。 | `stedt-rn-288692`<br>`han-tujia-698-c41c7402b74ec1` |
| 125 · 嫂子； 大嫂<br>`yubao-60757-v-0639` | 拆分 | A：`carcir`<br>B：`zoxbaxzixnix` | 高 | tsʰa²¹tsʰi²¹ 与 tso⁵⁵pa⁵⁵tsi⁵⁵ni⁵⁵ 是两种称谓；语保独立佐证前者，汉土 大嫂 的第二音节 IPA 调值与叶式不一致，须保留冲突而不推导新族。 | `stedt-rn-288713`<br>`yubao-60757-v-0639` |
| 126 · 北； 北（北方）<br>`w255` | 拆分 | A：`befbianx`<br>B：`befbianxlaxguir` | 高 | pɨe³⁵piã⁵⁵ 与 pɨe³⁵piã⁵⁵la⁵⁵kuei²¹ 有无完整 la-kuei 成分；四方词均有同类延伸，是构式扩展而非记音误差。 | `stedt-rn-288493`<br>`w255` |
| 127 · 东<br>`w628` | 拆分 | A：`dongxbianx`<br>B：`dongxbianxlaxguir` | 高 | tũ⁵⁵piã⁵⁵ 与 tũ⁵⁵piã⁵⁵la⁵⁵kuei²¹ 相差固定双音节延伸成分，按短式/扩展式分列。 | `stedt-rn-288490`<br>`w628` |
| 128 · 光明； 明亮<br>`w795` | 拆分 | A：`guanxminr`<br>B：`kuxsurgaxlaix` | 高 | kuã⁵⁵mĩ²¹ 与 kʰu⁵⁵su²¹ka⁵⁵lai⁵⁵ 是不同两音节/四音节形式；明亮/有前途 等义按原证据保留，不能以释文共享合词。 | `stedt-rn-289301`<br>`w795` |
| 129 · 南边； 南（南方）<br>`w1281` | 拆分 | A：`langrbianx`<br>B：`langrbianxlaxguir` | 高 | lã²¹piã⁵⁵ 与 lã²¹piã⁵⁵la⁵⁵kuei²¹ 相差完整 la-kuei 成分，按短式/扩展式分列。 | `stedt-rn-288492`<br>`w1281` |
| 130 · 西； 西（西方）<br>`w2429` | 拆分 | A：`xixbianx`<br>B：`xixbianxlaxguir` | 高 | ɕi⁵⁵piã⁵⁵ 与 ɕi⁵⁵piã⁵⁵la⁵⁵kuei²¹ 相差完整 la-kuei 成分，按短式/扩展式分列。 | `stedt-rn-288491`<br>`w2429` |
| 131 · 侄女<br>`w2711` | 拆分 | A：`zifnixzix`<br>B：`taxdiexnief` | 高 | tsi³⁵ni⁵⁵tsi⁵⁵ 与 tʰa⁵⁵te⁵⁵ne³⁵ 是不同三音节组合；不因后者近似 妹妹 taxdiexnif 就越过来源范围再次合并。 | `stedt-rn-288725`<br>`w2711` |
| 132 · 很； 非常<br>`w2869` | 拆分 | A：`-xir` / `xir`<br>B：`xirtaif` / `-xirtaif` | 高 | ɕi²¹ 与 ɕi²¹tʰai³⁵ 相差完整末成分；Brassett -xir 连字符和附着性质留在短式，不将完整 xirtaif 标成该后缀读音。 | `stedt-rn-289378`<br>`w2869`<br>`w76` |
| 133 · 儿子<br>`stedt-rn-288720` | 拆分 | A：`nuovbir` / `noxbir`<br>B：`goxliex` | 高 | no⁵⁵pi²¹ 与 ko⁵⁵le⁵⁵ 音段骨架不同；汉土 p152 支持 nuovbir/noxbir，后者仅 Tian 86 并列记录支持，仍应独立显示。 | `stedt-rn-288720`<br>`han-tujia-152-33ecb4cfb9ff28` |
| 134 · 好处； 益处<br>`stedt-rn-288932` | 拆分 | A：`caif`<br>B：`youxdianx` | 高 | tsʰai³⁵ 与 jiu⁵⁵tiã⁵⁵ 是一音节/双音节两词形，汉土 益处 佐证 caif；不把全部中文合并义当每一形式的独立例证。 | `stedt-rn-288932`<br>`han-tujia-656-d8c3b63872aec5`<br>`w2608` |
| 135 · 英雄<br>`stedt-rn-288687` | 拆分 | A：`hinxmax`<br>B：`yinxxianr` | 高 | Tian 86 单一记录并列 xĩ⁵⁵ma⁵⁵ 与 jĩ⁵⁵ɕiã²¹，首、末实词成分不同；即使没有独立成员，两式也应分别显示，共享不可改写的原始来源记录。 | `stedt-rn-288687` |

## 源记音的边界与冲突

以下项目影响读音分配或记音展示，核查时应同时查看原始见证和限定读音视图。

| 案／见证 | 原始材料 | 处理依据 |
| --- | --- | --- |
| 3 / stedt-rn-346488 | `toŋ²¹ka³³` | 单一完整读音，归 A；33 调原样保留。 |
| 15 / han-tujia-732-07839e5c536348 | `叶式 jief riv；IPA teɕ³⁵ zi⁵³` | 源字段不一致，保留两项原文和 A 族归属。 |
| 16 / stedt-rn-289026 | `a³⁵/ɣɨ³⁵` | 斜线含义未确定，原记录留在 A；不据此增设 af 与 hxif 两个词条。 |
| 20 / han-tujia-500-923eb1acb70bf2 | `叶式 pur；IPA pha²¹；hasSic=true` | 保留源冲突及 A 族归属，音值不改写。 |
| 43 / stedt-rn-289362 | `kai³⁵~ũ⁵⁵~ẽ⁵⁵~kɨe²¹` | 四个完整读音依次归 B、D、A、C；最后一读保留。 |
| 46 / stedt-rn-366494 | `原英语 hemp；现有汉译“麻”` | 沿用现有校订；旧摘录“麻雀”不是该记录的有效汉译。 |
| 48 / stedt-rn-289224 | `原记录第三读 pho⁵⁵la²¹` | 归 C（poxlar）；w746.alt、w6472.alt 中另有 geix 短式，原 alt 保留，未据它增设普通同族读音。 |
| 77 / stedt-rn-288711 | `pa²¹pu⁵⁵~kha²¹pu²¹~mu⁵⁵si⁵⁵a²¹ne⁵⁵` | 三读依次归 A1、A2、B；汉土第 325 页分别列 bar buv 与 kar bur。 |
| 92 / han-tujia-98-7e6d18b3cc6e73 | `叶式 refsuv suv；原 IPA pie³⁵ the⁵³ pho⁵³；hasSic=true` | 记录归 B。原 IPA 继续作为源冲突证据保存，并从普通读音候选中排除；不用于跨族连接。 |
| 104 / han-tujia-521-88f20b41a5ba43 | `叶式 nanrcir；IPA nau²¹tsʰi²¹` | 按实际 IPA 与长式同族对齐，原拼写保留。 |
| 120 / stedt-rn-288648 | `第三读 kha²¹a³⁵tɕe⁵` | 独立归 C；末调只有 ⁵，保持部分转写，不补成 ⁵⁵。 |
| 125 / han-tujia-116-a2ac6e61b6e02b | `叶式 carcir；IPA tsʰa²¹tsʰi⁵³` | 原拼写与源调值并存，归 A，不因单一字段冲突再增族。 |

第 84、85、86、97、116 案的保留决定限定于具体词项。`pai/pɨe`、`tiau/tie`、`uai/o`、`a/ai` 及鼻化／口化对应的历史或方言条件没有由这些词条全部建立；这些决定不扩大为全语言规则。第 103 案的分族也不附加未经来源支持的公母义或词源断言。

## 两对共享词族

| 共享案／族 | 保留的 canonical ID | 原始完整读音与语义证据 | 源见证 |
| --- | --- | --- | --- |
| 77:B ↔ 55:B | `han-tujia-551-4eb75ff439b5cd` | `mu⁵⁵si⁵⁵a²¹ne⁵⁵` 在两条 Tian 86 记录中完全一致；汉土同一 muvsivarniev 词条同时释外婆、外祖母、祖母。各来源的亲属范围分别保存。 | `stedt-rn-288711`<br>`stedt-rn-288695`<br>`han-tujia-551-4eb75ff439b5cd` |
| 10:A ↔ 29:A | `w617` | `te³⁵kha³⁵la³⁵` 在 Tian 86 的 bad 与 drawback 两条中完全一致；汉土劣、拙劣与坏、差对应同一三音节构形。10:B 和 29:B 保持独立。 | `stedt-rn-289261`<br>`stedt-rn-288933`<br>`han-tujia-339-3c609da67ca79e`<br>`han-tujia-746-763d3072627cff` |

## 原补并批次：43 个既有组、174 个原始单元

下表记录原补并批次的 43 个既有 canonical 组、174 个原始词条单元。`raw word ID` 指运行合并前的词条单元；其内部已有的来源见证和编号对应继续保留。表中 ID 均为 `LEXICAL_FORM_REVIEWS` 的成员；非唇音 ie/e 对应的另 22 个单元列于下一节。

| 目标案／族 | 完整词形 | raw 数 | 实际补入的 raw word IDs | 同型近义依据 |
| --- | --- | --- | --- | --- |
| 2:B | `bav` / `bax` | 1 | `han-tujia-703-7a37498508f27e` | bav 的“粘贴”与 B 的贴/粘是同型同义；不并 bav“看、千、石”等同形项。 |
| 3:B | `yixzax` / `yivzar` / `yivzav` | 3 | `w2595`<br>`han-tujia-529-79f6104afe6565`<br>`han-tujia-129-5dedf4cbf3ba34` | 独立汉土“地洞”“天坑”均为 yivzav /ji⁵³tsa⁵³/，与 B yixzax /ji⁵⁵tsa⁵⁵/ 仅既定高降调差异；现有同义组另保留 Brassett yivzar /ji⁵¹tsa²¹/。按现有来源配对保留各调值，不统一改写。 |
| 4:B | `zav` / `zax` | 4 | `han-tujia-11-fc967fc8a469cc`<br>`han-tujia-43-e320afed457ddc`<br>`han-tujia-396-0d503d9912acbc`<br>`han-tujia-722-cb4ac4ac7c16bd` | zav“把握、捏、执”与 B“抓、攥”同型近义，完整音节对应；不并 zax 的名词/洗/泡。 |
| 5:A | `karzur` | 5 | `han-tujia-38-deff0d83383a0f`<br>`han-tujia-183-23941b31ca9a7e`<br>`han-tujia-183-47b1e6ccd7a197`<br>`han-tujia-381-0ed464b70b9e70`<br>`han-tujia-531-fe65fa02a07263` | karzur 同型，候选明确有“竿、秆、条”，对应 A 的棍/杆；源记录与各义项继续保留。 |
| 6:B | `piev` / `piex` / `pev` | 7 | `stedt-rn-402874`<br>`han-tujia-89-1929abf0de82d8`<br>`han-tujia-363-e5f19f7e397aa2`<br>`han-tujia-404-572d581aacc07f`<br>`han-tujia-545-7c9e65c0ca377e`<br>`han-tujia-622-bb6450c78540bc`<br>`han-tujia-426-0aaf86b05ee661` | piev/piex 原记录明确为拔草/抽/扯，与 B 拔/拔出直接近义；不并同形“沸腾、气味、包”。 |
| 8:B | `zir` | 2 | `w2693`<br>`han-tujia-159-c41132358ea912` | zir 的饭/米饭记录同型同义；不并 zir“做、完成、量词”等。 |
| 9:A | `zongv` / `zongx` | 1 | `han-tujia-142-0207663eae20bc` | zongv/x 的短促/近与 A 的短/近直接重合，保留调查点和调值。 |
| 10:A | `diefkaxlax` / `defkaflav` / `diefkaflaf` / `defkavlav` | 5 | `han-tujia-17-460fec410375fc`<br>`han-tujia-150-f81db3892d8484`<br>`han-tujia-559-967ca557cd2c2e`<br>`han-tujia-117-5ca8f4fb841da3`<br>`han-tujia-221-69c0f7bc664cba` | 完整 te-kha-la 词形对应，明确释败坏/恶/伪劣/歹/害，与 A 坏/不好一致；A 与第 29 案 A 共享词族。 |
| 12:B | `cixcir` / `civcir` / `circir` | 3 | `stedt-rn-208665`<br>`w449`<br>`stedt-rn-418845` | 独立 Brassett ci1ci3↔cixcir 的“拉”和 Sun H 91 tshi⁵³tshi²¹“拉”提供完整双音节证据；现有拉/拽组保留全部源调型。cixcir“书/字/梳棉”不并入。 |
| 14:A | `havrir` / `haxrir` | 3 | `han-tujia-720-e33d43fbd5a49c`<br>`han-tujia-721-cba191f56aaafa`<br>`han-tujia-256-e6f2c9b9626bfd` | havrir 直接释知/知晓/获知，和 A 知道/懂一致。 |
| 18:B | `nievyevarbav` / `niexyexarbax` | 3 | `han-tujia-294-ec9375dd8470f7`<br>`han-tujia-395-ff9027a3d3a377`<br>`han-tujia-497-32c32f00b51cd3` | nievyevarbav 的舅/娘舅/叔与 B 舅父/叔父完全同型且义项直接对应。 |
| 19:B | `civbav` / `cixbax` | 6 | `w444`<br>`han-tujia-105-70df399f94c4df`<br>`han-tujia-234-5f049d137cebbc`<br>`han-tujia-260-0d5d72537566ab`<br>`han-tujia-707-24ff24f97f3c5e`<br>`han-tujia-760-73992b300a1dc8` | cixbax/civbav“大的、粗大、洪大”与 B“大”同型同义；不将 cixbax“麻”并入此族。 |
| 20:B | `tif` | 11 | `han-tujia-179-3c45641b5e181a`<br>`yubao-60757-v-0851`<br>`han-tujia-316-c5bc9a34ed634c`<br>`w2253`<br>`han-tujia-579-1332d2a505c760`<br>`yubao-60757-v-2745`<br>`han-tujia-326-6935bf24c88860`<br>`han-tujia-22-71727f37761c2d`<br>`han-tujia-22-38536f095364a0`<br>`han-tujia-40-d0539000a5dc59`<br>`han-tujia-525-2c4475b6445bf6` | tif 现有独立组明确释拴/缚/捆/系/捆绑，且源 IPA tʰi³⁵ 对应跨族记录 B 的 tʰi³⁵；排除回答/点火/不能等同形项。 |
| 25:B | `lifbax` | 1 | `stedt-rn-453571` | lifbax 的公虎/虎记录与 B 长式老虎完整对应；不把短式 lif 重新并回。 |
| 28:A | `nierciv` / `niercix` / `niexcix` / `nier civ` | 4 | `han-tujia-117-16dcbbc7358ff6`<br>`han-tujia-117-e4096c4458516a`<br>`han-tujia-115-113e2947fcca61`<br>`han-tujia-116-5edd8b1d23ba46` | nierciv 的大姨/大妈/大娘与 A 姨/伯母来源义项重合，完整形式相同。 |
| 33:A | `yifdiex` / `yifdef` / `yixdiex` | 7 | `han-tujia-39-7486e2b71609d4`<br>`han-tujia-39-d9236205550094`<br>`han-tujia-253-097a35c54bca0b`<br>`han-tujia-270-62146441fc3d46`<br>`han-tujia-39-20cd7819825a73`<br>`han-tujia-270-80790b7e6d8c72`<br>`han-tujia-313-275086185939c9` | yifdef 的方便/简便/便当与 A“容易”是同型近义，保留原义项而不改成单一汉译。 |
| 35:B | `taxdor` / `tavduor` | 17 | `han-tujia-33-2a4e06705c0c9d`<br>`han-tujia-40-813bd254f0eb15`<br>`han-tujia-48-8efe47ffb10bd0`<br>`han-tujia-49-66becc7f0c1021`<br>`han-tujia-54-5cd031beca1a1b`<br>`han-tujia-55-7cf75ef37c96e4`<br>`han-tujia-55-4fdaa17f11a09a`<br>`han-tujia-571-feb1fd38921e61`<br>`han-tujia-571-0c9e025f7a908a`<br>`han-tujia-572-c70b2345cf56aa`<br>`han-tujia-573-b42135f841e0de`<br>`stedt-rn-455070`<br>`han-tujia-166-ac791ac3031598`<br>`han-tujia-371-1d47099d461e76`<br>`han-tujia-568-5ae62913662898`<br>`han-tujia-602-234dceaead32f6`<br>`han-tujia-611-8f00ef71970a0c` | taxdor/tavduor 的不用/不要/别/勿与 B 禁止长式直接对应，原双音节与调值均保留。 |
| 37:B | `zoxnirmuxnir` / `zuovnirmuvnir` | 5 | `stedt-rn-453950`<br>`han-tujia-40-3f29fc5fa977d0`<br>`han-tujia-345-a9e957ae01caad`<br>`han-tujia-438-78a5235546c645`<br>`han-tujia-702-c33f60183d5702` | zoxnirmuxnir/zuovnirmuvnir 的亲友/六亲/沾亲带故与 B 亲戚长式同型近义。 |
| 38:B | `niexyexarniex` / `nievyevarniev` | 6 | `han-tujia-45-48cceba6195172`<br>`w1646`<br>`han-tujia-116-e9e1e5f60543b6`<br>`han-tujia-117-6e15d04aaf5b01`<br>`han-tujia-117-4cd6a03b072e49`<br>`han-tujia-481-eceb03c606dc13` | niexyexarniex/nievyevarniev 的叔母/婶及英语 father’s younger brother’s wife 与 B 精确对应。 |
| 39:B | `mefdix` / `mefdiv` / `miefdiv` | 10 | `han-tujia-209-9d31cb377921b2`<br>`yubao-60757-v-1053`<br>`w1495`<br>`w4470`<br>`han-tujia-83-e3b411a2432cf2`<br>`han-tujia-144-5330b4efd1cdcf`<br>`han-tujia-605-53040bc02417f6`<br>`han-tujia-439-6a1b4386a802c4`<br>`han-tujia-636-ea45dc881ce3b7`<br>`han-tujia-751-fa4d846ee508a5` | 候选有独立汉土“辛勤” mef div /me³⁵ti⁵³/ 与“勤劳” mief div /mie³⁵ti⁵³/；与跨族 B mefdix /mɨe³⁵ti⁵⁵/ 同构同义。现有组其余来源义项保留，不改写成“勤快”。 |
| 41:B | `zof` / `zuof` | 5 | `han-tujia-117-c2116d7511e9e6`<br>`han-tujia-258-57b443ab0c34b1`<br>`han-tujia-259-049969069acbe4`<br>`han-tujia-259-bb7615b4071cc8`<br>`han-tujia-439-501abd870b94d5` | zof/zuof 的捉/逮/缉捕/擒与 B 捉/捕同型近义；不并处/位/着。 |
| 42:B | `xivcar` / `xixcar` | 2 | `han-tujia-31-caaa805478fef0`<br>`han-tujia-734-ffba959c1af6f6` | xivcar 的奔波/骤与 B 奔/跑同型近义，不能移入 huvcar 族。 |
| 43:D | `wongx` / `wongv` | 2 | `han-tujia-509-100b6d812b43c0`<br>`han-tujia-711-98c0b8b074eeaa` | 汉土“这”原文 ongv /uŋ⁵³/ 并有“这地方”例句，“斯”同音同义；与本案 D 的 wongx /ũ⁵⁵/ 是既定鼻化/鼻尾及高降调形式。排除五/住/借/嗳。 |
| 44:B | `revbif` / `rexbif` | 2 | `han-tujia-510-2588c13930fb30`<br>`han-tujia-749-d8edb30b4517f5` | revbif 的嗣/子孙与 B 孙子长式为同型近义，保留源义范围。 |
| 45:B | `arsirkuxlix` / `arsirkuvliv` | 1 | `han-tujia-14-8245e05fd9e168` | arsirkuvliv“白皙”与 B arsirkuxlix 的白色长式同构同义，x/v 差异保留。 |
| 46:A | `cixbax` / `civbav` | 1 | `han-tujia-355-1b519247be40a2` | civbav 的麻与 A cixbax 苎麻完整对应；同形“大”已只推荐给第19例 B，不并到本例。 |
| 47:B | `marmaf` / `marmav` / `marmax` | 5 | `w1467`<br>`w4442`<br>`stedt-rn-357661`<br>`stedt-rn-196629`<br>`stedt-rn-453925` | marmaf/marmax 候选明确为姑/姑妈/岳母，与 B 已有同形及义项相同；排除蚕/蚕蛹。 |
| 52:B | `tuvtuv` / `tuxtux` | 3 | `han-tujia-147-5a481db2b17768`<br>`han-tujia-489-8d34afca397c6c`<br>`han-tujia-527-0533e1cd760b3f` | tuvtuv 的掇/拾取与 B 捡/拾的重叠长式同型近义。 |
| 53:B | `saivmarmav` / `saivmarmax` / `saixmarmax` / `saixmarmaf` / `saivmarmaf` | 1 | `han-tujia-466-302046c607bac4` | saivmarmav 桑蚕与 B 家蚕/蚕同型同义。 |
| 54:A | `parpuv` / `parpux` | 8 | `han-tujia-198-7241c78a009962`<br>`han-tujia-324-69e3bd57b03f99`<br>`han-tujia-1-2058782394b443`<br>`han-tujia-133-2763e7037d3586`<br>`han-tujia-497-93573bc8eb70b5`<br>`han-tujia-497-e2217638e11e02`<br>`han-tujia-637-39987526ef151d`<br>`han-tujia-757-28722ae58eee82` | parpuv/parpux 的阿公/爷/祖/叔祖与 A 祖父的完整形式相同，源亲属范围照录。 |
| 54:C | `gaxgongx` / `gavgongv` | 2 | `han-tujia-550-8b659b6c370364`<br>`w697` | 独立 gavgongv/gaxgongx 记录明确释外公/外祖父，与跨族 C 直接同型同义。 |
| 55:B | `muxsixarniex` / `muvsivarniev` | 2 | `han-tujia-420-336ab21899c504`<br>`han-tujia-497-fed7557394177c` | muvsivarniev 婆婆/叔祖母与本案 B muxsixarniex 的已列义项直接重合，全部成分相同，只有 x/v。与第 77 案 B 共享词族。 |
| 56:B | `gax` / `gav` | 7 | `stedt-rn-289008`<br>`w690`<br>`stedt-rn-417902`<br>`han-tujia-148-22d39016921fdf`<br>`han-tujia-302-7e2a2d5eae2be4`<br>`stedt-rn-210705`<br>`han-tujia-703-65e65b1747efdc` | gax/gav 的独立砍/剁/砍树组与 B 的切/剁完整对应，排除挖、咬、多少。 |
| 63:A | `havpar` / `haxpar` | 7 | `han-tujia-21-67afd866db3f23`<br>`han-tujia-253-d0c76e87a3b610`<br>`han-tujia-253-9f807748bb170c`<br>`han-tujia-305-651aa9ac7cd529`<br>`han-tujia-310-78f2481a507674`<br>`han-tujia-318-4e7a844ccc00b9`<br>`han-tujia-447-174e43957ad4a1` | havpar 的豁口/豁子/缺与 A 缺口同型近义。 |
| 67:B | `wufcox` / `wufcov` | 3 | `stedt-rn-370821`<br>`w2406`<br>`stedt-rn-198720` | wufcox/wufcov 的牛栏/牛棚/围栏/围起来的地方与 B 牲畜圈义直接同型同义。 |
| 71:B | `muvnier` / `muxnier` | 4 | `han-tujia-362-24defd2dd12da2`<br>`han-tujia-374-56f5e7fa280f01`<br>`han-tujia-597-4cd28e5fec3f75`<br>`han-tujia-736-2f8cc1e98bd5b3` | muvnier 的毛竹/竹与 B 竹子长式同型近义，保留原植物范围。 |
| 73:B | `mianxjiexjiex` / `mianvjievjiev` | 1 | `han-tujia-234-2e206adb142482` | mianvjievjiev 的红色与 B mianxjiexjiex 完整扩展形式对应，仅 x/v 调值不同。 |
| 74:A | `congfcivbav` / `congfcixbax` | 1 | `han-tujia-116-f967599490c694` | congfcivbav 大枪与 A 大炮使用相同完整长式，和短式 congf 枪继续分开。 |
| 77:A2 | `karbur` | 2 | `han-tujia-324-8dce40b88ccc4e`<br>`han-tujia-325-ee827c5d7639fd` | karbur 的老老/姥姥与 A 外婆完全同型同义。 |
| 80:B | `befbef` / `befbex` | 1 | `han-tujia-45-74bb9ba0861cb1` | befbef 的伯与 B 伯父同型同义，排除同形“很软”。 |
| 100:B | `sixrirburlir` / `sixrirbuflif` / `sixrixburlir` / `sivrirbuflif` | 1 | `han-tujia-606-1a718c7074bf57` | sivrirbuflif 星斗与 B sixrirbuflif 星星完整形式对应，仅已保留的高降调差异。 |
| 132:B | `xirtaif` / `-xirtaif` | 8 | `w76`<br>`stedt-rn-455076`<br>`stedt-rn-230901`<br>`han-tujia-164-74c3756938dab8`<br>`han-tujia-259-b2407ec7b47a0a`<br>`han-tujia-260-c92124d73d7d6d`<br>`han-tujia-379-29c35f5ff528f8`<br>`han-tujia-626-9211c574e422f9` | xirtaif/-xirtaif 的很/非常/最高程度助词与 B 完整长式直接同型同义；不把短式 xir 重新并回。 |
| 134:B | `youxdianx` | 1 | `w2608` | youxdianx 的优点与 B 好处/益处/优势同型近义。 |

原补并批次的读音复核覆盖 244 个 raw 单元，其中 204 个来自词库、40 个来自语保原分片。每个单元均只有一个完整 IPA 记音；未发现通过 `~`、斜线或其他并列分隔符夹带第二词型的情况。该批次扣除 64 个独立调查点候选及下述 6 个拼写／IPA 冲突候选，纳入 174 个单元。

## 非唇音 ie/e 补并：4 个既有组、22 个原始单元

以下四组与目标词族的声母、音节数、调尾及其他成分对应，差别涉及非唇音声母后的 `ie/e`，义项为同义或有来源支持的近义。22 个单元均来自《汉土家语词典》，与原 174 个单元没有重复；调查点范围沿用其“北部·福石”归属。每个单元的完整读音均已核对，没有通过并列记音夹带其他词干。

| 目标案／族与 canonical ID | 同族叶式 | 补入的既有 canonical ID | raw 数 | 语义及独立见证 |
| --- | --- | --- | --- | --- |
| 43:C · `w733` | `ger` / `gier` | `han-tujia-711-088c79b348bf0f` | 1 | Brassett ger 释“这”，汉土 gier 释“这里”；两者均为近指形式，拼写差别为 g 后 e/ie。 |
| 58:A · `w938` | `hxer` / `hxier` | `han-tujia-72-d7b632d5f6133d` | 5 | Brassett hxer 释“长、远”；汉土 hxier 释“长、高、缅、遐、远”，并有“路远”例句。hx 为软腭擦音 /ɣ/。 |
| 58:B · `w940` | `hxerbar` / `hxierbar` | `han-tujia-72-a5647f5196b1c7` | 3 | Brassett hxerbar 释“长的”；汉土 hxierbar 释“长、长久、修长”。完整 -bar 成分与 A 族短式区分。 |
| 91:A · `w2087` | `sivhxer` / `sixhxer` / `sivhxier` | `han-tujia-155-8d27abccbcbf08` | 13 | Brassett sivhxer 释“问”；汉土 sivhxier 有“问、询问、发问”及相关动词用法，例句包括“不懂就问”“讯问病情”。 |

### 22 个单元的完整来源表

原叶式和原 IPA 栏保留词典记录中的空格与记音；规范化显示不覆盖这些原文。页码为《汉土家语词典》印刷页码。

| 目标案／族 | raw word ID | 原叶式 | 原 IPA | 原释义 | 页码 |
| --- | --- | --- | --- | --- | --- |
| 43:C | `han-tujia-711-088c79b348bf0f` | `gier` | `kie²¹` | 这里 | 711 |
| 58:A | `han-tujia-72-d7b632d5f6133d` | `hxier` | `ɣ ie²¹` | 长 | 72 |
| 58:A | `han-tujia-187-3d629b1d966efd` | `hxier` | `ɣie²¹` | 高 | 187 |
| 58:A | `han-tujia-372-71c880ea653576` | `hxier` | `ɣie²¹` | 缅 | 372 |
| 58:A | `han-tujia-580-ee41814b50ef6b` | `hxier` | `ɣie²¹` | 遐 | 580 |
| 58:A | `han-tujia-682-264e361306cb21` | `hxier` | `ɣie²¹` | 远 | 682 |
| 58:B | `han-tujia-72-a5647f5196b1c7` | `hxier bar` | `ɣ ie²¹ pa²¹` | 长 | 72 |
| 58:B | `han-tujia-72-aff329c51a07ba` | `hxier bar` | `ɣie²¹ pa²¹` | 长久 | 72 |
| 58:B | `han-tujia-612-8419ea9c6a8406` | `hxier bar` | `ɣie²¹ pa²¹` | 修长 | 612 |
| 91:A | `han-tujia-155-8d27abccbcbf08` | `siv hxier` | `si⁵³ ɣie²¹` | 发问 | 155 |
| 91:A | `han-tujia-219-2bb489857bf52c` | `siv hxier` | `si⁵³ ɣie²¹` | 过问 | 219 |
| 91:A | `han-tujia-564-512208d9b50194` | `siv hxier` | `si⁵³ ɣie²¹` | 问 | 564 |
| 91:A | `han-tujia-619-ac2b9d67d3bfee` | `siv hxier` | `si⁵³ ɣie²¹` | 询问 | 619 |
| 91:A | `han-tujia-620-42205663b9a15f` | `siv hxier` | `si⁵³ ɣ ie²¹` | 讯 | 620 |
| 91:A | `han-tujia-620-040d5daccbdef9` | `siv hxier` | `si⁵³ ɣie²¹` | 讯问 | 620 |
| 91:A | `han-tujia-748-c959d915e259ea` | `siv hxier` | `si⁵³ ɣ ie²¹` | 咨 | 748 |
| 91:A | `han-tujia-66-82cb374d326377` | `siv hxier` | `si⁵³ ɣie²¹` | 查 | 66 |
| 91:A | `han-tujia-133-bbe33575c6c403` | `siv hxier` | `si⁵³ ɣie²¹` | 调查 | 133 |
| 91:A | `han-tujia-161-2ac78aa0149b45` | `siv hxier` | `si⁵³ ɣie²¹` | 访 | 161 |
| 91:A | `han-tujia-293-b6a8167b53305e` | `siv hxier` | `si⁵³ ɣie²¹` | 咎 | 293 |
| 91:A | `han-tujia-523-de35853981568c` | `siv hxier` | `si⁵³ ɣie²¹` | 探 | 523 |
| 91:A | `han-tujia-525-df64e1d55c68c0` | `siv hxie r` | `si⁵³ ɣ ie²¹` | 讨 | 525 |

### 第 51 案的两组送气冲突

下列两个既有 canonical 各自包含一条原叶式与 IPA 送气不一致的见证。全部成员均维持原组：A 候选 4 个单元、B 候选 3 个单元，共 7 个。`k/kʰ` 的差别超出 `ie/e` 和调尾 `x/v` 的比较范围，影响整组的跨词族归属。原记音和 `sic` 标记继续保存。

| 目标案／族 | 保持独立的 canonical ID | 完整 raw word IDs | 词形与原义 | 冲突见证 |
| --- | --- | --- | --- | --- |
| 51:A | `han-tujia-109-ffc6e1b8fd7c45` | `han-tujia-109-ffc6e1b8fd7c45`<br>`han-tujia-215-5b05b32b353c51`<br>`han-tujia-503-36b071518e36d1`<br>`han-tujia-689-71c4567fd8bf2d` | `tivkiev`；挫折; 滚; 摔跤; 栽 | `han-tujia-689-71c4567fd8bf2d`：原叶式 `tiv kiev`；原 IPA `thi⁵³ kie⁵³`；第 689 页，`sic`。 |
| 51:B | `han-tujia-133-cfb99ac74de888` | `han-tujia-133-cfb99ac74de888`<br>`han-tujia-521-39d298448340e2`<br>`han-tujia-689-157e56cf139ff8` | `genvgiev`；跌倒; 坍; 栽 | `han-tujia-689-157e56cf139ff8`：原叶式 `genv giev`；原 IPA `ken⁵³ khie⁵³`；第 689 页，`sic`。 |

### 同形异义与尚待核实的语义关系

以下候选通过音形比较，但同词关系未成立。语义明确不同者分立；可能的多义联系保留待核，来源释义不被改写。

| 关联案／族 | 候选 canonical ID | 同型叶式与原义 | 处理依据 |
| --- | --- | --- | --- |
| 33:A | `han-tujia-119-e728819f0acbcc` | `yivdev`；单纯 | “单纯”有“思想单纯”原例，与“容易、便当、简便”的多义联系尚未得到独立用例支持，保持分立。 |
| 33:A | `han-tujia-675-abaff5b20180f5` | `yivdev`；与其 | 与其为比较取舍连词，原例与其跪着生，毋宁站着死；与容易义不同。 |
| 51:A | `han-tujia-144-2a1490aa9155ec` | `tivkiev`；墩; 头; 团; 坨; 坨子; 砖 | 墩、头、团、坨、坨子、砖为物体/量词用法；本案 A 为倒塌动作，当前证据不支持同词。 |
| 58:A | `han-tujia-683-f439af4501060d` | `hxier`；哕 | 哕为呕吐声的象声词，原条明示象声词，与长/远异义。 |
| 99:B | `han-tujia-29-856bfa1cb1811d` | `tavniev` / `taxniex` / `taxnex`；后面; 背后; 背部; 背面; 向后; 返回方向; 反面; 背; 后; 后头; 退步; 尾; 最后 | 空间“后面、背后”与时间“后来、以后”同形；现有上下文不足以确定同一词兼有这两类用法，保持分立。 |
| 123:B | `han-tujia-36-a283e5f5006384` | `derkarlaf`；敝 | 原例敝衣为破旧，STEDT B 释 error；同音形式明确但语义同一待证，不自动合并。 |

另有三条同型候选来自独立调查点，保持原归属：

| 关联案／族 | 原始 ID | 来源／调查点 | 叶式与 IPA | 原义 |
| --- | --- | --- | --- | --- |
| 10:A | `yubao-60823-v-1012` | 北部·保靖碗米坡 | `diefkaxlax`；`tie¹³kʰa⁵⁵la⁵⁵` | 旧 |
| 10:A | `yubao-60823-v-1020` | 北部·保靖碗米坡 | `diefkaxlax`；`tie¹³kʰa⁵⁵la⁵⁵` | 破 |
| 36:A | `baojing-shilu-2118` | 保靖实录 | `zaoxguvdiev`；`tsau⁵⁵ku⁵³tie⁵³` | 早晨 |

## 保持独立的候选与撤回记录

### 64 个独立调查点候选

这些记录具有相同或近似完整词形，但来源调查点独立。相同拼写不足以改变现有调查点分组政策；对应源词条继续在原调查点下检索。

| 来源 | 数量 | 保持独立的 raw word IDs |
| --- | --- | --- |
| 《保靖县土家语实录》 | 28 | `baojing-shilu-2968`<br>`baojing-shilu-3098`<br>`baojing-shilu-2838`<br>`baojing-shilu-2915`<br>`baojing-shilu-1590`<br>`baojing-shilu-3131`<br>`baojing-shilu-3132`<br>`baojing-shilu-0539`<br>`baojing-shilu-0249`<br>`baojing-shilu-2965`<br>`baojing-shilu-2964`<br>`baojing-shilu-3059`<br>`baojing-shilu-0264`<br>`baojing-shilu-0277`<br>`baojing-shilu-0278`<br>`baojing-shilu-3431`<br>`baojing-shilu-0265`<br>`baojing-shilu-3380`<br>`baojing-shilu-2870`<br>`baojing-shilu-3371`<br>`baojing-shilu-0281`<br>`baojing-shilu-0276`<br>`baojing-shilu-0255`<br>`baojing-shilu-0257`<br>`baojing-shilu-1286`<br>`baojing-shilu-1605`<br>`baojing-shilu-1061`<br>`baojing-shilu-2121` |
| 中国语保 · 保靖阳朝（60756） | 13 | `yubao-60756-v-0388`<br>`yubao-60756-v-0951`<br>`yubao-60756-v-0622`<br>`yubao-60756-v-0630`<br>`yubao-60756-v-0974`<br>`yubao-60756-v-0939`<br>`yubao-60756-v-0950`<br>`yubao-60756-v-1788`<br>`yubao-60756-v-1822`<br>`yubao-60756-v-0947`<br>`yubao-60756-v-1796`<br>`yubao-60756-v-0592`<br>`yubao-60756-v-1041` |
| 中国语保 · 保靖碗米坡（60823） | 23 | `yubao-60823-v-0045`<br>`yubao-60823-v-1488`<br>`yubao-60823-v-2003`<br>`yubao-60823-v-0388`<br>`yubao-60823-v-0951`<br>`yubao-60823-v-0029`<br>`yubao-60823-v-0048`<br>`yubao-60823-v-0906`<br>`yubao-60823-v-1029`<br>`yubao-60823-v-0664`<br>`yubao-60823-v-0221`<br>`yubao-60823-v-0794`<br>`yubao-60823-v-0652`<br>`yubao-60823-v-2586`<br>`yubao-60823-v-0630`<br>`yubao-60823-v-0823`<br>`yubao-60823-v-0950`<br>`yubao-60823-v-0653`<br>`yubao-60823-v-2305`<br>`yubao-60823-v-0651`<br>`yubao-60823-v-1036`<br>`yubao-60823-v-2308`<br>`yubao-60823-v-1041` |

### 第 122 案撤回的 6 个候选

候选组 `w1280` 显示的 `nanr` 来自汉土“臭”条；该条原 IPA 为 `lan²¹`，其他来源实际记音为 `laŋ²¹` 或 `lan²¹`。目前缺少支持此处 n/l 对应的独立证据，整组不补并到第 122 案 A。原有词条和源冲突继续保存。

| raw word ID | 实际 IPA |
| --- | --- |
| `w1280` | `laŋ²¹` |
| `stedt-rn-454898` | `laŋ²¹` |
| `stedt-rn-400100` | `lan²¹` |
| `yubao-60757-v-1041` | `lan²¹` |
| `han-tujia-91-6b364b94c3ba67` | `lan²¹` |
| `stedt-rn-225597` | `lan²¹` |

### 9 对未确定的亲属同形关系

以下完整读音相同，但现有材料尚不能确认其覆盖的亲属关系是否属于同一宽义称谓。各案词族保持分立，原英语和汉语释义分别保存。

| 案／族对 | 相同完整 IPA | 来源区分与未确定事项 | 关键源见证 |
| --- | --- | --- | --- |
| 18:C ↔ 81:B | `ni⁵⁵kʰo⁵⁵a²¹pa⁵⁵` | 姨父与舅舅；缺少跨接这两种关系的独立宽义说明。 | `stedt-rn-288706`<br>`stedt-rn-288704` |
| 18:C ↔ 95:B | `ni⁵⁵kʰo⁵⁵a²¹pa⁵⁵` | 姨父与岳父／姑父；亲属路线不同。 | `stedt-rn-288706`<br>`stedt-rn-288708`<br>`stedt-rn-288702` |
| 81:B ↔ 95:B | `ni⁵⁵kʰo⁵⁵a²¹pa⁵⁵` | 舅舅与岳父／姑父；亲属路线不同。 | `stedt-rn-288704`<br>`stedt-rn-288708`<br>`stedt-rn-288702` |
| 26:B ↔ 66:B | `a⁵⁵ze⁵⁵na⁵⁵ti⁵⁵` | 哥哥与弟弟；尚缺独立例句确认长称谓的年龄范围。 | `stedt-rn-288712`<br>`stedt-rn-288716` |
| 26:B ↔ 70:B | `a⁵⁵ze⁵⁵na⁵⁵ti⁵⁵` | 哥哥与姐夫；第70案原英语为 elder sister’s husband。 | `stedt-rn-288712`<br>`stedt-rn-288715` |
| 66:B ↔ 70:B | `a⁵⁵ze⁵⁵na⁵⁵ti⁵⁵` | 弟弟与姐夫；同形尚不足以建立共同的血亲／婚亲义域。 | `stedt-rn-288716`<br>`stedt-rn-288715` |
| 76:B ↔ 113:B | `tʰa⁵⁵te⁵⁵ni³⁵` | 姐姐与妹妹；尚缺独立词条或句例确认泛指姊妹的范围。 | `stedt-rn-288714`<br>`stedt-rn-288717` |
| 31:B ↔ 60:B | `a⁵⁵ze⁵⁵ni³⁵` | 女儿与女婿；性别和亲属关系均有区别，可能涉及源记录问题。 | `stedt-rn-288722`<br>`stedt-rn-288723` |
| 68:B ↔ 133:B | `ko⁵⁵le⁵⁵` | 儿媳妇与儿子；性别和婚亲关系不同，缺少独立宽义证据。 | `stedt-rn-288724`<br>`stedt-rn-288720` |

另有确定的同形异义边界：`tsa⁵⁵` 的抓／握（4:B）、洗澡（24:B）和半／段（40:A）分别成族；`tsʰi⁵⁵pa⁵⁵` 的“大”（19:B）与“苎麻”（46:A）分别成族。

## 回归与同步验证入口

构建与验证使用同一 checkout。专用回归检查 135 案的词族、原始证据、旧 ID、限定读音、拼写及搜索边界；同步检查覆盖网站、候选表和离线阅读器。发布流程依照 [输入法与词典同步说明](input-method-sync.md)。

```sh
make data
node scripts/test-lexical-form-reviews.cjs
make test
make check-sync
node scripts/test-reader-copy.cjs
```

`make test` 已包含专用词型回归入口。`make check-sync` 是同步验收命令；上面的命令清单不代替对应构建日志的验收结果。词型审查表中的计数、源 ID 和分族决定可与 [运行审查表](../site/lexical-form-reviews.js) 及 [专用回归脚本](../scripts/test-lexical-form-reviews.cjs) 逐项核对。

## 全量同型近义补并：73 个语义子组

全量比较以原 135 案修正后的 28,386 个词条为基线，其中 24,607 条有北部叶式拼写。按现有调查点分类比较完整音节后，83 个语义强匹配桶分出 86 个语义子组；下表接受 73 组，另 13 组暂缓。接受表共列 149 个基线 canonical 节点，其中 21 组需要调尾 `x/v` 或非唇音后 `ie/e` 对应，52 组已经共享完整拼写。

词型比较同时核对各 canonical 的全部完整拼写及来源调查点。主调查点标签与原见证范围不一致的条目列入暂缓表。同音桶中不同义项分别列行，例如“鸡／酉”“野兽／肉”“老鼠／子”，各行只包含对应语义子组。

来源仍为 [原始词条与见证](../site/dictionary.json.gz) 和 [语保调查分片](../site/yubao-manifest.json)。语保的英语释义为站内编辑译文；相同英文译词只提供检索线索，接受依据还包括原汉语词目、调查提示和完整词形。表中 `P` 编号对应全量比较的匹配桶，不是原 135 案的案号。各栏的①②③依 canonical ID 顺序对应；叶式列使用检索拼写，原记音列直接引用各节点的代表见证，保留原数字、空格和送气记号。

P057 与前述 22 个原始单元补组相接：`w733`、`han-tujia-711-088c79b348bf0f` 与 `stedt-rn-393618` 形成三节点族，归入第 43 案 C 的 `w733`。STEDT 节点含 `stedt-rn-393618`、`stedt-rn-230085` 两条独立见证，均释 here。前述 22 单元表只列汉土 `gier` 的追加记录；这两条 STEDT 见证由本表补入。“这／这些”与“这里”的来源义项分别保存。

### 接受的完整语义子组

| 编号 | 基线 canonical IDs | 叶式与代表原记音 | 原汉语词目 | 调查点 | 接受依据 |
| --- | --- | --- | --- | --- | --- |
| P057 | ① `w733`<br>② `stedt-rn-393618`<br>③ `han-tujia-711-088c79b348bf0f` | ① Ye `ger`；Brassett `ge3`；Tian 对应读音 `kɨe²¹`<br>② Ye `ger`；原 IPA `kɯe²¹`（rn393618、rn230085）<br>③ 原 Ye `gier`；原 IPA `k ie²¹`（汉土第 711 页） | ① 这; 这些; 这个<br>② 这里<br>③ 这里 | 北部·福石（龙山） | 第 43 案 C 的三节点指示族；两条 STEDT 的 here 见证随 rn393618 加入 w733，保留“这”与“这里”的原义。 |
| P377 | ① `baojing-shilu-0135`<br>② `yubao-60823-v-1239` | ① Ye `sirkiex`；原记音 `si²¹kʻie⁵⁵`<br>② Ye `sirkex`；原记音 `sɿ33khɤe55` | ① 田<br>② 田 | 北部·沙沙（碗米坡） | 原词目相同；非唇音后 ie/e 对应，未新增或删除构词成分。 |
| P378 | ① `baojing-shilu-0162`<br>② `yubao-60823-v-0062` | ① Ye `cer`；原记音 `tsʻe²¹`<br>② Ye `cer`；原记音 `tshɤe33` | ① 水<br>② 水 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P383 | ① `baojing-shilu-0297`<br>② `yubao-60823-v-0588` | ① Ye `jiefrixmar`；原记音 `tɕie³⁵zi⁵⁵ma²¹`<br>② Ye `jiefriv-mar`；原记音 `tɕie13zɿ53ma33` | ① 农民<br>② 农民 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P384 | ① `baojing-shilu-0327`<br>② `baojing-shilu-2019` | ① Ye `tafpav`；原记音 `tʻa³⁵pʻa⁵³`<br>② Ye `tafpax`；原记音 `tʻa³⁵pʻa⁵⁵` | ① 皮子<br>② 皮子 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P385 | ① `baojing-shilu-0328`<br>② `yubao-60823-v-2082`<br>③ `baojing-shilu-1522` | ① Ye `luxgar`；原记音 `lu⁵⁵ka²¹`<br>② Ye `luvgar`；原记音 `lu53ka33`<br>③ Ye `luxgar`；原记音 `lu⁵⁵ka²¹` | ① 骨头<br>② 骨头<br>③ 骨头 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P386 | ① `baojing-shilu-0334`<br>② `yubao-60823-v-0459` | ① Ye `lofbuxxifgav`；原记音 `lo³⁵pu⁵⁵ɕi³⁵ka⁵³`<br>② Ye `lofbuxxifgax`；原记音 `lo13pu55ɕi13ka55` | ① 眉毛<br>② 眉毛 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P390 | ① `baojing-shilu-0423`<br>② `yubao-60823-v-2101` | ① Ye `biflaxqixbar`；原记音 `pi³⁵la⁵⁵tɕʻi⁵⁵pa²¹`<br>② Ye `biflaxqivbar`；原记音 `pi13la55tɕhi53pa33` | ① 大肠<br>② 大肠 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P391 | ① `baojing-shilu-0458`<br>② `yubao-60823-v-1691` | ① Ye `rofaxbar`；原记音 `zo³⁵a⁵⁵pa²¹`<br>② Ye `rofavbar`；原记音 `zo13a53pa33` | ① 公羊<br>② 公羊 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P392-1 | ① `baojing-shilu-0499`<br>② `yubao-60823-v-0282` | ① Ye `rar`；原记音 `za²¹`<br>② Ye `rar`；原记音 `za33` | ① 鸡<br>② 鸡 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P392-2 | ① `baojing-shilu-2186`<br>② `yubao-60823-v-2501` | ① Ye `rar`；原记音 `za²¹`<br>② Ye `rar`；原记音 `za33` | ① 酉<br>② 酉 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P393-1 | ① `baojing-shilu-0534`<br>② `yubao-60823-v-1543` | ① Ye `sir`；原记音 `si²¹`<br>② Ye `sir`；原记音 `sɿ33` | ① 野兽<br>② 野兽 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P393-2 | ① `baojing-shilu-1598`<br>② `yubao-60823-v-2004` | ① Ye `sir`；原记音 `si²¹`<br>② Ye `sir`；原记音 `sɿ33` | ① 肉<br>② 肉 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P394-1 | ① `baojing-shilu-0555`<br>② `yubao-60823-v-0224` | ① Ye `rer`；原记音 `ze²¹`<br>② Ye `rer`；原记音 `zɤe33` | ① 老鼠<br>② 老鼠 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P394-2 | ① `baojing-shilu-2177`<br>② `yubao-60823-v-2492` | ① Ye `rer`；原记音 `ze²¹`<br>② Ye `rer`；原记音 `zɤe33` | ① 子<br>② 子 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P395 | ① `baojing-shilu-0579`<br>② `yubao-60823-v-1607` | ① Ye `wuxguir`；原记音 `wu⁵⁵kuei²¹`<br>② Ye `wuxguir`；原记音 `u55kui33` | ① 壁虎<br>② 壁虎 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P396 | ① `baojing-shilu-0594`<br>② `yubao-60823-v-0229` | ① Ye `gar`；原记音 `ka²¹`<br>② Ye `gar`；原记音 `ka33` | ① 乌鸦<br>② 乌鸦 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P397 | ① `baojing-shilu-0614`<br>② `yubao-60823-v-1575` | ① Ye `purtux`；原记音 `pʻu²¹tʻu⁵⁵`<br>② Ye `purtux`；原记音 `phu33thu55` | ① 斑鸠<br>② 斑鸠 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P399 | ① `baojing-shilu-1389`<br>② `yubao-60823-v-0344` | ① Ye `muxzir`；原记音 `mu⁵⁵tsi²¹`<br>② Ye `muvzir`；原记音 `mu53tsɿ33` | ① 筷子<br>② 筷子 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P400 | ① `baojing-shilu-0747`<br>② `yubao-60823-v-0210` | ① Ye `laxbier`；原记音 `la⁵⁵pie²¹`<br>② Ye `laxbier`；原记音 `la55pie33` | ① 萝卜<br>② 萝卜 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P401 | ① `baojing-shilu-0771`<br>② `baojing-shilu-1615` | ① Ye `qiefbuxsirsir`；原记音 `tɕʻie³⁵pu⁵⁵si²¹si²¹`<br>② Ye `qiefbuxsirsir`；原记音 `tɕʻie³⁵pu⁵⁵si²¹si²¹` | ① 豆油<br>② 豆油 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P402 | ① `baojing-shilu-0774`<br>② `yubao-60823-v-0146` | ① Ye `sarkavmux`；原记音 `sa²¹kʻa⁵³mu⁵⁵`<br>② Ye `sarkaxmux`；原记音 `sa31kha55mu55` | ① 杉树<br>② 杉树 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P403 | ① `baojing-shilu-0844`<br>② `yubao-60823-v-0171` | ① Ye `kertaox`；原记音 `kʻe²¹tʻau⁵⁵`<br>② Ye `kertaox`；原记音 `khɤe33thau55` | ① 核桃<br>② 核桃 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P404 | ① `baojing-shilu-0907`<br>② `baojing-shilu-0940` | ① Ye `arburhxeflax`；原记音 `a²¹pu²¹ɣe³⁵la⁵⁵`<br>② Ye `arburhxeflax`；原记音 `a²¹pu²¹ɣe³⁵la⁵⁵` | ① 葛藤<br>② 葛藤 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P407 | ① `baojing-shilu-1119`<br>② `yubao-60823-v-0337` | ① Ye `xinxqier`；原记音 `ɕĩ⁵⁵tɕʻie²¹`<br>② Ye `xinxqier`；原记音 `ɕĩ55tɕhie33` | ① 菜刀<br>② 菜刀 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P409 | ① `baojing-shilu-1157`<br>② `baojing-shilu-3397` | ① Ye `xiexbongrwongrgar`；原记音 `ɕie⁵⁵pug²¹wug²¹ka²¹`<br>② Ye `xiexbongrwongrgar`；原记音 `ɕie⁵⁵pug²¹wug²¹ka²¹` | ① 空鼎罐<br>② 空鼎罐 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P411 | ① `baojing-shilu-1203`<br>② `yubao-60823-v-0343` | ① Ye `qierbif`；原记音 `tɕʻie²¹pi³⁵`<br>② Ye `qierbif`；原记音 `tɕhie33pi13` | ① 碗<br>② 碗 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P412 | ① `baojing-shilu-1424`<br>② `yubao-60823-v-0363` | ① Ye `xixbar`；原记音 `ɕi⁵⁵pa²¹`<br>② Ye `xivbar`；原记音 `ɕi53pa33` | ① 衣服<br>② 衣服 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P413 | ① `baojing-shilu-1432`<br>② `yubao-60823-v-0373` | ① Ye `kur`；原记音 `kʻu²¹`<br>② Ye `kur`；原记音 `khu33` | ① 裤子<br>② 裤子 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P414 | ① `baojing-shilu-1514`<br>② `yubao-60823-v-2537`<br>③ `baojing-shilu-2729` | ① Ye `her`；原记音 `xe²¹`<br>② Ye `her`；原记音 `xɤe33`<br>③ Ye `her`；原记音 `xe²¹` | ① 鼓<br>② 鼓<br>③ 鼓 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P415 | ① `baojing-shilu-1519`<br>② `baojing-shilu-1525` | ① Ye `luxgaraxngar`；原记音 `lu⁵⁵ka²¹a⁵⁵ŋa²¹`<br>② Ye `luxgaravngar`；原记音 `lu⁵⁵ka²¹a⁵³ŋa²¹` | ① 骨针<br>② 骨针 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P416 | ① `baojing-shilu-1608`<br>② `yubao-60823-v-0407` | ① Ye `dievher`；原记音 `tie⁵³xe²¹`<br>② Ye `diexher`；原记音 `tie55xɤe33` | ① 豆腐<br>② 豆腐 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P418 | ① `baojing-shilu-1660`<br>② `baojing-shilu-1916` | ① Ye `cerkev`；原记音 `tsʻe²¹kʻe⁵³`<br>② Ye `cerkiex`；原记音 `tsʻe²¹kʻie⁵⁵` | ① 挑水<br>② 挑水 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v、非唇音后 ie/e 对应，未新增或删除构词成分。 |
| P419 | ① `baojing-shilu-1661`<br>② `baojing-shilu-1895` | ① Ye `cerwox`；原记音 `tsʻe²¹wo⁵⁵`<br>② Ye `cerwox`；原记音 `tsʻe²¹wo⁵⁵` | ① 背水<br>② 背水 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P421 | ① `baojing-shilu-1703`<br>② `baojing-shilu-1922` | ① Ye `arbarkex`；原记音 `a²¹pa²¹kʻe⁵⁵`<br>② Ye `arbarkev`；原记音 `a²¹pa²¹kʻe⁵³` | ① 挑岩<br>② 挑岩 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P423 | ① `baojing-shilu-1751`<br>② `baojing-shilu-2916` | ① Ye `zifxixpiex`；原记音 `tsi³⁵ɕi⁵⁵pʻie⁵⁵`<br>② Ye `zifxivpiex`；原记音 `tsi³⁵ɕi⁵³pʻie⁵⁵` | ① 扯猪草<br>② 扯猪草 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P430 | ① `baojing-shilu-2046`<br>② `yubao-60823-v-2467` | ① Ye `lur`；原记音 `lu²¹`<br>② Ye `lur`；原记音 `lu33` | ① 卖<br>② 卖 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P431 | ① `baojing-shilu-2185`<br>② `yubao-60823-v-2500` | ① Ye `hxev`；原记音 `ɣe⁵³`<br>② Ye `hxex`；原记音 `ɣɤe55` | ① 申<br>② 申 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P433 | ① `baojing-shilu-2351`<br>② `yubao-60823-v-1080` | ① Ye `niexjir`；原记音 `ȵie⁵⁵tɕi²¹`<br>② Ye `niexjir`；原记音 `nie55tɕi33` | ① 二两<br>② 二两 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P435 | ① `baojing-shilu-2824`<br>② `baojing-shilu-2865` | ① Ye `axrur`；原记音 `a⁵⁵zu²¹`<br>② Ye `axrur`；原记音 `a⁵⁵zu²¹` | ① 翻<br>② 翻 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P437 | ① `baojing-shilu-2893`<br>② `yubao-60823-v-2585` | ① Ye `dir`；原记音 `ti²¹、ka⁵⁵`<br>② Ye `dir`；原记音 `ti33` | ① 挖<br>② 挖 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P438 | ① `baojing-shilu-2861`<br>② `yubao-60823-v-0440` | ① Ye `hur`；原记音 `xu²¹`<br>② Ye `hur`；原记音 `xu33` | ① 喝<br>② 喝 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P444 | ① `baojing-shilu-2882`<br>② `yubao-60823-v-2678` | ① Ye `piflav`；原记音 `pʻi³⁵la⁵³`<br>② Ye `piflax`；原记音 `phi13la55` | ① 抓<br>② 抓 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P447 | ① `baojing-shilu-2921`<br>② `baojing-shilu-3561` | ① Ye `lifax`；原记音 `li³⁵a⁵⁵`<br>② Ye `lifav`；原记音 `li³⁵a⁵³` | ① 饿<br>② 饿 | 北部·沙沙（碗米坡） | 原词目相同；调尾 x/v 对应，未新增或删除构词成分。 |
| P449 | ① `baojing-shilu-2941`<br>② `yubao-60823-v-0755` | ① Ye `rur`；原记音 `zu²¹`<br>② Ye `rur`；原记音 `zu33` | ① 听<br>② 听 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P450 | ① `baojing-shilu-2963`<br>② `yubao-60823-v-2683` | ① Ye `tir`；原记音 `tʻi²¹`<br>② Ye `tir`；原记音 `thi33` | ① 踢<br>② 踢 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P451 | ① `baojing-shilu-2974`<br>② `yubao-60823-v-0432` | ① Ye `qir`；原记音 `tɕʻi²¹`<br>② Ye `qir`；原记音 `tɕhi33` | ① 炸<br>② 炸 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P458 | ① `baojing-shilu-3255`<br>② `baojing-shilu-3306` | ① Ye `sarsargaif`；原记音 `sa²¹sa²¹kai³⁵`<br>② Ye `sarsargaif`；原记音 `sa²¹sa²¹kai³⁵` | ① 薄薄的<br>② 薄薄的 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P459 | ① `baojing-shilu-3347`<br>② `baojing-shilu-3493` | ① Ye `sefjifhongfjif`；原记音 `se³⁵tɕi³⁵xug³⁵tɕi³⁵`<br>② Ye `sefjifhongfjif`；原记音 `se³⁵tɕi³⁵xug³⁵tɕi³⁵` | ① 哭死哭活<br>② 哭死哭活 | 北部·沙沙（碗米坡） | 原词目相同；完整拼写一致，未新增或删除构词成分。 |
| P465 | ① `yubao-60756-v-0063`<br>② `yubao-60756-v-2064` | ① Ye `cevwurqirqix`；原记音 `tshə53u33tɕhi33tɕhi55`<br>② Ye `cevwurqirqix`；原记音 `tshə53u33tɕhi33tɕhi55` | ① 凉水<br>② 冷水 | 北部·厦（阳朝） | 凉水、冷水为近义词目，完整拼写一致。 |
| P466 | ① `yubao-60756-v-0113`<br>② `yubao-60756-v-1149` | ① Ye `kairnaxkox`；原记音 `khɛ33na55khɔ55`<br>② Ye `kairnaxkox`；原记音 `khɛ33na55khɔ55` | ① 什么地方<br>② 哪里 | 北部·厦（阳朝） | 均为处所疑问词；1149 的原提示为“你到～去？”。 |
| P467 | ① `yubao-60756-v-0117`<br>② `yubao-60756-v-0131` | ① Ye `garhaf`；原记音 `ka33xa35`<br>② Ye `garhaf`；原记音 `ka33xa35` | ① 上面<br>② 上 | 北部·厦（阳朝） | 均表上方位置；原提示分别为“从～滚下来”和“碗在桌子～”。 |
| P472 | ① `yubao-60756-v-0165`<br>② `yubao-60756-v-1425` | ① Ye `ganxzir`；原记音 `kaŋ55tsɿ33`<br>② Ye `ganxzir`；原记音 `kaŋ55tsɿ33` | ① 橘子<br>② 柑子 | 北部·厦（阳朝） | 柑橘类果实名称近义；保留橘子、柑子两个原词目。 |
| P473 | ① `yubao-60756-v-0189`<br>② `yubao-60756-v-1449` | ① Ye `taixyanxhuax`；原记音 `thɛ55ʑaŋ55xua55`<br>② Ye `taixyanxhuax`；原记音 `thɛ55ʑaŋ55xua55` | ① 向日葵<br>② 葵花 | 北部·厦（阳朝） | 向日葵条原提示“指植物”，与葵花的植物名称对应。 |
| P474 | ① `yubao-60756-v-0197`<br>② `yubao-60756-v-1529` | ① Ye `liangrhuarbeix`；原记音 `liaŋ33xua33pe55`<br>② Ye `liangrhuarbeix`；原记音 `liaŋ33xua33pe55` | ① 包心菜<br>② 卷心菜 | 北部·厦（阳朝） | 包心菜条原提示直接列“卷心菜，圆白菜，球形的”；卷心菜条保留其统称说明。 |
| P478 | ① `yubao-60756-v-0392`<br>② `yubao-60756-v-1289` | ① Ye `arpir`；原记音 `a33phi33`<br>② Ye `arpir`；原记音 `a33phi33` | ① 面儿<br>② 粉末 | 北部·厦（阳朝） | 面儿条原例为“玉米～，辣椒～”，支持与粉末共有的细粉义。 |
| P480 | ① `yubao-60756-v-0403`<br>② `yubao-60756-v-2023` | ① Ye `bavbar`；原记音 `pa53pa33`<br>② Ye `baxbar`；原记音 `pa55pa33` | ① 年糕<br>② 粑粑 | 北部·厦（阳朝） | 年糕条指“用黏性大的米或米粉做的”；与粑粑为近义米食名称，调尾 x/v 对应。 |
| P481 | ① `yubao-60756-v-0416`<br>② `yubao-60756-v-2050` | ① Ye `xianxyux`；原记音 `ɕaŋ55ʑu55`<br>② Ye `xianxyux`；原记音 `ɕaŋ55ʑu55` | ① 香油<br>② 芝麻油 | 北部·厦（阳朝） | 香油、芝麻油为同义油料名称，完整拼写一致。 |
| P491 | ① `yubao-60756-v-0904`<br>② `yubao-60756-v-0910` | ① Ye `haflaxxix`；原记音 `xa35la55ɕi55`<br>② Ye `haflaxxix`；原记音 `xa35la55ɕi55` | ① 知道<br>② 认识 | 北部·厦（阳朝） | 认知动词近义；分别保留“我～这件事”和“我～他”的原提示及宾语差别。 |
| P492 | ① `yubao-60756-v-0955`<br>② `yubao-60756-v-2860` | ① Ye `niongr`；原记音 `ȵɔŋ33`<br>② Ye `niongr`；原记音 `ȵɔŋ33` | ① 浑<br>② 浊 | 北部·厦（阳朝） | 浑条原提示为“水～”，与浊的水质描述对应。 |
| P495 | ① `yubao-60756-v-1405`<br>② `yubao-60756-v-1409` | ① Ye `qiurqiur`；原记音 `tɕhu33tɕhu33`<br>② Ye `qiurqiur`；原记音 `tɕhu33tɕhu33` | ① 松球<br>② 松包 | 北部·厦（阳朝） | 松包条原提示“松树枝头上的果实”，与松球对应。 |
| P501 | ① `yubao-60756-v-2418`<br>② `yubao-60756-v-2724` | ① Ye `cex jiaor`；原记音 `tshə55tɕau33`<br>② Ye `cev jiaor`；原记音 `tshə53tɕau33` | ① 浇水<br>② 洒水 | 北部·厦（阳朝） | 浇水、洒水为近义施水动作；仅首音节调尾 x/v 不同。 |
| P507 | ① `yubao-60756-v-2973`<br>② `yubao-60756-v-2992` | ① Ye `daordir`；原记音 `tau33ti33`<br>② Ye `daordir`；原记音 `tau33ti33` | ① 到底<br>② 究竟 | 北部·厦（阳朝） | 到底、究竟为近义词目，完整拼写一致。 |
| P511 | ① `yubao-60823-v-0117`<br>② `yubao-60823-v-0131` | ① Ye `garhaf`；原记音 `ka31xa13`<br>② Ye `garhaf`；原记音 `ka33xa13` | ① 上面<br>② 上 | 北部·沙沙（碗米坡） | 均表上方位置；原提示分别为“从～滚下来”和“碗在桌子～”。 |
| P512 | ① `yubao-60823-v-0143`<br>② `yubao-60823-v-1745` | ① Ye `tongrtongx`；原记音 `thũ33thũ55`<br>② Ye `tongrtongx`；原记音 `thũ33thũ55` | ① 木头<br>② 圆木 | 北部·沙沙（碗米坡） | 木头、圆木为近义木材名称；原词目的宽窄差别分别保存。 |
| P513 | ① `yubao-60823-v-0165`<br>② `yubao-60823-v-1425` | ① Ye `qiexxix`；原记音 `tɕhie55ɕi55`<br>② Ye `qiexxix`；原记音 `tɕhie55ɕi55` | ① 橘子<br>② 柑子 | 北部·沙沙（碗米坡） | 柑橘类果实名称近义；保留橘子、柑子两个原词目。 |
| P517 | ① `yubao-60823-v-0636`<br>② `yubao-60823-v-2366` | ① Ye `qianxgar`；原记音 `tɕhiã55ka33`<br>② Ye `qianxgar`；原记音 `tɕhiã55ka33` | ① 弟兄<br>② 兄弟 | 北部·沙沙（碗米坡） | 弟兄条原提示“合称”，与兄弟同义。 |
| P518 | ① `yubao-60823-v-0637`<br>② `yubao-60823-v-2367` | ① Ye `jinxgar`；原记音 `tɕĩ55ka33`<br>② Ye `jinxgar`；原记音 `tɕĩ55ka33` | ① 姊妹<br>② 姐妹 | 北部·沙沙（碗米坡） | 姊妹、姐妹为同义词目；“注明是否可包括男性”的调查提示仍按原文保存。 |
| P519 | ① `yubao-60823-v-0910`<br>② `yubao-60823-v-2823` | ① Ye `renrduaix`；原记音 `zɤ̃31tuai55`<br>② Ye `renrduaix`；原记音 `zɤ̃33tuai55` | ① 认识<br>② 认得 | 北部·沙沙（碗米坡） | 认识、认得为同义词目；认识条原例为“我～他”。 |
| P520 | ① `yubao-60823-v-2973`<br>② `yubao-60823-v-2992` | ① Ye `cornax`；原记音 `tsho33na55`<br>② Ye `cornax`；原记音 `tsho33na55` | ① 到底<br>② 究竟 | 北部·沙沙（碗米坡） | 到底、究竟为近义词目，完整拼写一致。 |
| P522 | ① `yubao-60823-v-1405`<br>② `yubao-60823-v-1409` | ① Ye `congrgorbuflix`；原记音 `tshũ33ko33pu13li55`<br>② Ye `congrgorbuflix`；原记音 `tshũ33ko33pu13li55` | ① 松球<br>② 松包 | 北部·沙沙（碗米坡） | 松包条原提示“松树枝头上的果实”，与松球对应。 |
| P523 | ① `yubao-60823-v-1665`<br>② `yubao-60823-v-2078` | ① Ye `taxpax`；原记音 `tha55pha55`<br>② Ye `taxpax`；原记音 `tha55pha55` | ① 皮子<br>② 皮肤 | 北部·沙沙（碗米坡） | 皮子条注明“总称”，与皮肤共有皮的义项；原词目分别保留。 |
| P527 | ① `yubao-60823-v-2429`<br>② `yubao-60823-v-2430` | ① Ye `canxzir`；原记音 `tshã55tsɿ33`<br>② Ye `canxzir`；原记音 `tshã55tsɿ33` | ① 铁锹<br>② 铲子 | 北部·沙沙（碗米坡） | 铁锹、铲子为近义工具名称，完整拼写一致；保留两个原词目。 |

### 13 个暂缓子组

3 组现存条目的见证已跨调查点，10 组仍需语义证据。下列组保持现有条目范围；其原始见证继续可检索。P500 与 P508 的源词性、原英文均为空，razor、thunder 来自站内编辑译义；分别按器物指称差别和天象名词／事件表达的同一标准暂缓。

| 编号 | 基线 canonical IDs | 叶式与代表原记音 | 原汉语词目 | 原主调查点 | 暂缓原因 |
| --- | --- | --- | --- | --- | --- |
| P124 | ① `stedt-rn-289025`<br>② `yubao-60757-v-0714` | ① Ye `qix` / `qiv`；原记音 `tɕhi⁵⁵`<br>② Ye `qiv` / `qix`；原记音 `tɕhi53` | ① 秤; 杆秤; 戥子; 磅<br>② 称; 称出; 称量; 称食物重量 | 北部·福石（龙山） | 现存 canonical 的来源实际跨调查点：stedt-rn-289025 [longshan, yangchao, wanmipo]；yubao-60757-v-0714 [longshan, yangchao, wanmipo]。不得通过主调查点标签将整条带入追加归并。 |
| P432 | ① `yubao-60823-v-1079`<br>② `yubao-60823-v-2977` | ① Ye `zivger`；原记音 `tsɿ53kɤe33`<br>② Ye `zixger`；原记音 `tsɿ55kɤe33` | ① 第一<br>② 先 | 北部·沙沙（碗米坡） | “第一”与“先”分别可能是序数与时间/顺序副词；英文 first 同译尚不能确定同一义项。 |
| P462 | ① `yubao-60756-v-0008`<br>② `yubao-60756-v-1213`<br>③ `yubao-60756-v-1212` | ① Ye `moxongx`；原记音 `mɔ55ɔŋ55`<br>② Ye `moxongx`；原记音 `mɔ55ɔŋ55`<br>③ Ye `mox ongx`；原记音 `mɔ55ɔŋ55` | ① 雷<br>② 响雷<br>③ 打雷 | 北部·厦（阳朝） | “雷”与“打雷／响雷”包含天象名称和事件表达；英文 thunder 同译，名动关系仍需语法证据。 |
| P463 | ① `yubao-60756-v-0009`<br>② `yubao-60756-v-0010` | ① Ye `moxzex`；原记音 `mɔ55tsə55`<br>② Ye `mox zex`；原记音 `mɔ55tsə55` | ① 雨<br>② 下雨 | 北部·厦（阳朝） | “雨”与“下雨”包含天象名称和事件表达；英文 rain 同译，名动关系仍需语法证据。 |
| P469 | ① `yubao-60756-v-0126`<br>② `yubao-60756-v-1381` | ① Ye `zivger` / `zixger`；原记音 `tsɿ53kə33`<br>② Ye `zivger`；原记音 `tsɿ53kə33` | ① 面前<br>② 在……前 | 北部·厦（阳朝） | 现存 canonical 的来源实际跨调查点：yubao-60756-v-0126 [yangchao, wanmipo]。不得通过主调查点标签将整条带入追加归并。 |
| P470 | ① `yubao-60756-v-0123`<br>② `yubao-60756-v-1380` | ① Ye `tavnier` / `taxnier`；原记音 `tha53ȵe33`<br>② Ye `tavnier` / `taxnier`；原记音 `tha53ȵe33` | ① 后面; 背后<br>② 在……后 | 北部·厦（阳朝） | 现存 canonical 的来源实际跨调查点：yubao-60756-v-0123 [yangchao, wanmipo]；yubao-60756-v-1380 [yangchao, wanmipo]。不得通过主调查点标签将整条带入追加归并。 |
| P477 | ① `yubao-60756-v-1848`<br>② `yubao-60756-v-2702` | ① Ye `kour`；原记音 `khəu33`<br>② Ye `kour`；原记音 `khəu33` | ① 锯子<br>② 锯 | 北部·厦（阳朝） | “锯子”与“锯”可能分别指工具和动作；英文 saw 同形，尚不足以确定同一义项。 |
| P497 | ① `yubao-60756-v-1783`<br>② `yubao-60756-v-1888` | ① Ye `lenrzir`；原记音 `leŋ33tsɿ33`<br>② Ye `lenrzir`；原记音 `leŋ33tsɿ33` | ① 钟<br>② 铃 | 北部·厦（阳朝） | “钟”与“铃”可指不同器物；英文 bell 的覆盖范围较宽，保留语义待核。 |
| P499 | ① `yubao-60756-v-1862`<br>② `yubao-60756-v-1863` | ① Ye `huxpoxbuxlaix`；原记音 `xu55phɔ55pu55lɛ55`<br>② Ye `huxpoxbuxlaix`；原记音 `xu55phɔ55pu55lɛ55` | ① 子弹<br>② 子弹头 | 北部·厦（阳朝） | “子弹”与“子弹头”分别可能指整体和部件；英文 bullet 同译不能取消这一区别。 |
| P500 | ① `yubao-60756-v-1919`<br>② `yubao-60756-v-1920` | ① Ye `tenftaiv`；原记音 `theŋ35thɛ53`<br>② Ye `tenftaiv`；原记音 `theŋ35thɛ53` | ① 剃头刀<br>② 剃须刀 | 北部·厦（阳朝） | “剃头刀”与“剃须刀”分别标明用途。两条源词性和原英文均空，razor 是本站编辑译义；同一译词不足以确认两种器物名称属于同一义项。 |
| P508 | ① `yubao-60823-v-0008`<br>② `yubao-60823-v-1212` | ① Ye `merwongx`；原记音 `mɤe33ũ55`<br>② Ye `mer wongx`；原记音 `mɤe33ũ55` | ① 雷<br>② 打雷 | 北部·沙沙（碗米坡） | “雷”与“打雷”包含天象名称和事件表达。两条源词性和原英文均空，thunder 是本站编辑译义；与第462桶采用相同的名动关系待核标准。 |
| P510 | ① `yubao-60823-v-0090`<br>② `yubao-60823-v-0091` | ① Ye `zaoxgurdier`；原记音 `tsau55ku33tie33`<br>② Ye `zaoxgurdier`；原记音 `tsau55ku33tie33` | ① 早晨<br>② 上午 | 北部·沙沙（碗米坡） | “早晨”与“上午”的时间范围不同；英文 morning 同译，保留语义待核。 |
| P524 | ① `yubao-60823-v-1848`<br>② `yubao-60823-v-2702` | ① Ye `kef`；原记音 `khɤe13`<br>② Ye `kef`；原记音 `khɤe13` | ① 锯子<br>② 锯 | 北部·沙沙（碗米坡） | “锯子”与“锯”可能分别指工具和动作；英文 saw 同形，尚不足以确定同一义项。 |

### 42 个部分匹配复核桶

另有 42 个匹配桶只出现部分汉语义项交集，或涉及现存条目的其他完整形式、音节分界歧义。这些桶不构成 42 个额外接受组：同一对记录可能落入两个不同的解析桶，例如 P424／P425、P426／P427。

| 复核原因 | 桶数 | 桶编号 |
| --- | --- | --- |
| 现存条目另含其他完整形式 | 14 | P023、P039、P050、P076、P081、P094、P103、P123、P135、P185、P267、P268、P269、P373 |
| 仅部分汉义相交或义项／词性仍需核对 | 23 | P043、P058、P067、P073、P074、P075、P077、P078、P082、P091、P116、P141、P160、P175、P183、P186、P205、P210、P248、P270、P299、P358、P442 |
| 完整音节的分界不唯一 | 5 | P424、P425、P426、P427、P428 |

其中 P074、P075、P141 分别对应第 58 案 A、58 案 B、第 91 案 A 的非唇音 `ie/e` 补组，已由前述 22 个原始单元表的逐源证据确定。其余 39 个桶仍是候选；桶内的其他同音词不会随这一跨表关系加入。

出现其他完整形式时，匹配一个拼写不代表整条都可归入同族。例如 P023 的 `w284` 还含 `bixtiex/bivtev`，P076 的 `w941` 还含 `hxexcer`；这些形式需要已有词族证据分别支持。P103 的 `w1280` 涉及 `lanr/nanr` 及原 IPA 的差别，按前述第 122 案撤回记录继续分立。

分节核对同时使用原 IPA 的调号位置。`w2779` 的原拼写 `-axie2` 和 IPA `-aɕiɛ²⁴` 含无调 `a` 前缀，`x` 为后续声母；按字母位置拆成 `ax + ief` 会误认调尾。此类解析不能作为调尾 `x/v` 比较的依据。

第 51 案的 `han-tujia-109-ffc6e1b8fd7c45`、`han-tujia-133-cfb99ac74de888` 继续受原 Ye／IPA 送气冲突限制；全部成员保持原组，原文 `sic` 与原调值保留。其余 402 个没有精确义项交集的同音桶未进入本批接受表。

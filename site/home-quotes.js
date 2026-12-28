/* Curated authentic Tujia corpus sentences and rotating example queries for the home page. */
'use strict';
(() => {
  const QUOTES = [["n","Mǎ mā niē biú jié hǒ lǎi ǎ dèi jǐ, jiú jiū niē biú pū hǐ cěi.","Mar max niex biuf jief hor lair ar deiv jir, jiuf jiux niex biuf pux hir ceir.","姑姑女伸手取，舅舅女买不起。","An aunt's daughter can be taken by reaching out; a maternal uncle's daughter cannot be afforded.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Sú jī kā pū jǐ pǎ zā niē lā niē pāi wó tǎ lá.","Suf jix kax pux jir par zax niex lax niex paix wof tar laf.","脚踩板栗花，种子往外撒。","When your feet tread on chestnut blossoms, cast the seed outward.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Lò gō rò hū, rò gǒ lò hū.","Lov gox rov hux, rov gor lov hux.","人哄地，地哄人。","People fool the land; the land fools people.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Dū cèi lǎo cǐ, jī cèi zěi; lǎ cèi, běi cèi, gǎ mǒ séi.","Dux ceiv laor cir, jix ceiv zeir; lar ceiv, beir ceiv, gar mor seif.","东闪日头西闪雨，南闪北闪干到底。","Lightning east brings sun, lightning west brings rain; lightning south or north brings drought.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Lǎo cǐ yiǎn sǐ zú, sō niē dō yǐ tā.","Laor cir yianr sir zuf, sox niex dox yir tax.","太阳未时现，三天不见面。","If the sun appears only at the wei hour, it will not be seen for three days.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Sò pěi bǎ gǔ là mà cá hǔ; sò pěi bǎ dǎ lǎo cǐ lò tá.","Sov peir bar gur lav mav caf hur; sov peir bar dar laor cir lov taf.","雾上坡懒人唱歌，雾下坡太阳晒死人。","When fog climbs the slope, lazy people sing; when it descends, the sun scorches people.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Cū sā cū sí wǒ miǎo péi, yié huán gá liē sǔ sǔ jié.","Cux sax cux sif wor miaor peif, yief huanf gaf liex sur sur jief.","初三初四蛾眉夜，夜饭吃了已挂月。","On the third and fourth nights the moon is a moth eyebrow; after supper it already hangs in the sky.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Yiě pù cǐ hā cēi ā rī gǎ dō; sī bā pù cǐ měi pǔ lǎ ā rī pǔ dǒ.","Yier puv cir hax ceix ax rix gar dox; six bax puv cir meir pur lar ax rix pur dor.","饭少多吃菜，衣少多捆带。","When rice is scarce, eat more vegetables; when clothes are scarce, bind more sashes.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Kā pū bà cǎ sēi kō kī; lǒ gǎ nī bà cǎ kà kō kī.","Kax pux bav car seix kox kix; lor gar nix bav car kav kox kix.","花好看难栽，老婆好看难守。","Beautiful flowers are hard to grow; a beautiful wife is hard to guard.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Lò séi lì kō lō séi dā; wò séi niě pǔ séi dā.","Lov seif liv kox lox seif dax; wov seif nier pur seif dax.","人死心不死，蛇死尾不死。","A person dies but the heart does not; a snake dies but its tail does not.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Jié rī lǔn cá, réi hǔ sǐ gá.","Jief rix lunr caf, reif hur sir gaf.","务农年成好，有酒喝有肉吃。","When the farming year is good, there is wine to drink and meat to eat.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Zì pū niě pú bá dǒ; zò sí liě niě bà dǒ.","Ziv pux nier puf baf dor; zov sif lier nier bav dor.","买猪要看猪尾巴，问亲要看丈母娘。","When buying a pig, inspect its tail; when arranging a marriage, inspect the mother-in-law.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Zá qī céi cěi, měi wǒ tū tá sěi.","Zaf qix ceif ceir, meir wor tux taf seir.","嘴巴上有蜂糖，肚子里有刺笼。","There is honey on the lips, but thorns inside the belly.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Sǎ lǐ dié niàn dǐ; wǔn hǔ mié niàn dǐ.","Sar lir dief nianv dir; wunr hur mief nianv dir.","说之前想一下，坐之前吹一下。","Think before speaking; blow on the seat before sitting.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Mì lō kǎ cá dō; lō rī měi cá dò.","Miv lox kar caf dox; lox rix meir caf dov.","烧火柴要好，做人心要好。","Firewood should be good for burning; a person's heart should be good.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Yí lā lū gǎ tái — ní dǒ diē bǒ lǐ.","Yif lax lux gar taif — nif dor diex bor lir.","舌头无骨——由你讲。","The tongue has no bones—say whatever you like.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Yì zǎ tǔ ǎ lá — mà ngǎ tǐ.","Yiv zar tur ar laf — mav ngar tir.","天坑里扔石头——不得满。","Throw stones into a sinkhole—it can never be filled.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Kā cā kū wō nī — sǎ nī.","Kax cax kux wox nix — sar nix.","草丛找蛇——找事。","Look for a snake in the grass—look for trouble.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Wuán sěi gū lī gǎ qí bū yī — wǔn tā.","Wuanf seir gux lix gar qif bux yix — wunr tax.","牛屁股上撒豆子——不坐。","Scatter beans on an ox's rump—they will not take root.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Ló zī tiè tiě tí — sì zǒ tái.","Lof zix tiev tier tif — siv zor taif.","瞎子点油灯——没有用。","A blind person lights an oil lamp—it is useless.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Méi yiè bǒ lì dǔ — lò tǐ hǎ.","Meif yiev bor liv dur — lov tir har.","扯天盖地——吓唬人。","Pull heaven over earth—to frighten people.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Zó kū pǎ qié rǎ yī — cái rī tǎ.","Zof kux par qief rar yix — caif rix tar.","派野猫关鸡——不做好事。","Send a wildcat to guard chickens—it will do no good.","北部 · 龙山 · 俗语谚语","Northern · Longshan · Proverb"],["n","Jí gà kǎ mǔn bú lī zǐ; bú lī miān zēi lò gǎ gěi.","Jif gav kar munr buf lix zir; buf lix mianx zeix lov gar geir.","绿绿的树结果子，果子红了人怕吃。——辣椒","A green tree bears fruit; when the fruit turns red, people fear to eat it.—Chili pepper","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Sě zǒu ě zǐ kuán lō lō; wú dēi jǐ dá tā tī.","Ser zour er zir kuanf lox lox; wuf deix jir daf tax tix.","神州来了个圆篓子，烧得摔不得。——鼎罐","A round basket came from Shenzhou; it may be heated but not dropped.—Cast-iron hearth pot","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Zī gēi huán liǎn lǎ pǎ zà bǒ; tá niē rá kō pā lā pā yiè bǒ; zūn gā hěi lǎ bǔ kèi bǒ.","Zix geix huanf lianr lar par zav bor; taf niex raf kox pax lax pax yiev bor; zunx gax heir lar bur keiv bor.","前头一把镰刀抓着，后头一把扫帚拖着，中间一个鼓挑着。——水牛","A sickle in front, a broom behind and a drum in the middle.—Water buffalo","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Jié lā pǐ kuān, jié lā pǐ yěi; sǎ bā yiē liē, sǎ niē yiē.","Jief lax pir kuanx, jief lax pir yeir; sar bax yiex liex, sar niex yiex.","巴掌宽，巴掌长，揩了你爹揩你娘。——洗脸毛巾","A palm wide and a palm long; it wipes your father and your mother.—Face towel","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Tá kā gǔ lī gú lī; měi bī hú lī hú lī; ngá cāi kā qiě mǎ, ní cāi lài jiě?","Taf kax gur lix guf lix; meir bix huf lix huf lix; ngaf caix kax qier mar, nif caix laiv jier?","坎坎跳上跳下，肚皮一鼓一鼓，我猜是青蛙，你猜是什么？——青蛙","It hops up and down the terraces and its belly swells; I say frog—what do you say?—Frog","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Kǎ mǔn jié bún lūn dā; cěi jié dǒ dá; sú jié bún lūn dā.","Kar munr jief bunf lunx dax; ceir jief dor daf; suf jief bunf lunx dax.","有树不见动，有水不见流，有鱼不见游。——画儿","Trees do not move, water does not flow and fish do not swim.—A painting","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Ā hū gá dēi jǐ; ā jiē gá dēi jǐ; lì tǐ tú bō yí dēi jǐ.","Ax hux gaf deix jir; ax jiex gaf deix jir; liv tir tuf box yif deix jir.","生的能吃，熟的能吃，倒在地上能行。——水","It can be consumed raw or cooked and can travel when poured on the ground.—Water","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Ruán niē lūn dā dā jī; lā cō lā lā huān jī.","Ruanf niex lunx dax dax jix; lax cox lax lax huanx jix.","两头水牛打架，全家欢喜。——打粑粑","Two buffaloes fight and the whole family rejoices.—Pounding rice cakes","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","Niě māi wūn wūn mǒ zí; bí māi rà rà mǒ wún.","Nier maix wunx wunx mor zif; bif maix rav rav mor wunf.","娘呢嗡嗡地哭，儿呢冉冉地长。——纺纱","The mother hums and cries; the child slowly grows.—Spinning yarn","北部 · 龙山 · 谜语","Northern · Longshan · Riddle"],["n","miězēqībǎhǎohǎoniězě","mierzexqixbarhaorhaornierzer","大雨哗哗地落。","Heavy rain comes pouring down.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","cīgiěhǔbǎqībǎxié","cixgierhurbarqixbarxief","前面有条大河。","A wide river flows ahead.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","gái sīlānkāpēi án āmā diē tà bǒ xí, múlān āidō cái cái","gaif sixlanxkaxpeix anf axmax diex tav bor xif, muflanx aixdox caif caif","这西兰卡普是我祖母织的，现在还好好的。","This Xilankapu brocade was woven by my grandmother, and it is still in fine condition today.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án gě kūcābālā, là hxí kōkī xītái.","anf ger kuxcaxbaxlax, lav hxif koxkix xixtaif.","我们这里的山连绵不断，路难走得不得了。","The mountains around us roll on without end, and the roads are steep to walk.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","ní bà ! mé gǎ mélāwǒng xiè lǎ.","nif bav ! mef gar meflaxwongr xiev lar.","你看！天上云在飘。","Look! Clouds are drifting across the sky.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","gái gāniē sǐkǎcǎ zǒ diú, kǎnkū xín'gāliēliē.","gaif gaxniex sirkarcar zor diuf, kanrkux xinfgaxliexliex.","这阵子草已长出来了，山上青给给的。","The grass has sprouted these days, and the hillsides are vivid green.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","āi ngòu hxētā gǎ cěbúlī cěn-tāi cěntāi gēnkē liě.","aix ngouv hxextax gar cerbuflix cenr-taix cenrtaix genxkex lier.","那荷叶上滚着亮晶晶的水珠。","Sparkling water droplets are rolling on that lotus leaf.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","guíhuākāpēi piǐ liě kóucǎi dō xiān'gālā.","guifhuaxkaxpeix piir lier koufcair dox xianxgaxlax.","桂花开了哪里都香。","Once the osmanthus blossoms open, fragrance fills every corner.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","kāpēi ārī diān sē, tāsē pēi dián sē","kaxpeix axrix dianx sex, taxsex peix dianf sex","多栽点花，少栽点刺。","Plant more flowers and fewer thorns.","北部 · 龙山他砂 · 俗语","Northern · Longshan Tasha · Saying"],["n","kǎmǒng tiébā jǐtǎ mégūlī hì cǎ","karmongr tiefbax jirtar mefguxlix hiv car","大树底下好歇阴。","Beneath a great tree it is good to rest in the shade.","北部 · 龙山他砂 · 俗语","Northern · Longshan Tasha · Saying"],["n","lábū gùcě zú, láozī mézě hǔ","lafbux guvcer zuf, laofzix mefzer hur","盐出汗水，明朝要落雨。","When salt draws moisture, rain will fall tomorrow.","北部 · 龙山他砂 · 农谚","Northern · Longshan Tasha · Weather lore"],["n","ápāi hxí dā, áxī ěnzéi dā.","afpaix hxif dax, afxix enrzeif dax.","旧的不去，新的不来。","If the old does not depart, the new does not arrive.","北部 · 龙山他砂 · 俗语","Northern · Longshan Tasha · Saying"],["n","āi lǎocǐ zú liāo miānjiējiē.","aix laorcir zuf liaox mianxjiexjiex.","那太阳出来了，红艳艳的。","The sun has risen, glowing bright crimson.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","āi hǔpǎ tú sóng gà lǒng xiè lǎ.","aix hurpar tuf songf gav longr xiev lar.","那河里有几条鱼在游。","Several fish are swimming in that river.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án hǔpǎ dǎ liē bū yè.","anf hurpar dar liex bux yev.","我们下河拖船。","We go down to the river to haul the boat.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","hxǐ yí zǔ yèzá piē dǒ.","hxir yif zur yevzaf piex dor.","种小米时要先砍火畲。","Before sowing foxtail millet, one must first clear the hillside plot.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","gái cō yělǒyěqī búlīkǎmǒng sē bō.","gaif cox yerloryerqix buflixkarmongr sex box.","把这房子团团转转栽上果树。","Plant fruit trees all around this house.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","gái césī zǐ liě mǎtǎhǔ，ájiē dō gǎn'gēidiě liǎo.","gaif cefsix zir lier martarhur，afjiex dox ganrgeixdier liaor.","这橘子结得密密麻麻，树枝都（压得）弯弯的了。","The tangerines have fruited so thickly that the branches bend low.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","lǒngbǎi líbū cá, xín'gāqīqī.","longrbair lifbux caf, xinfgaxqixqix.","今年稻秧好，绿茵茵的。","This year the rice seedlings are thriving, lush and green.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","sípōng hxētā xín'gàbùlǔbùlǔ.","sifpongx hxextax xinfgavbuvlurbuvlur.","青菜叶子绿油油的。","The vegetable leaves are glossy green.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","āiliē sà liě, súsū zí hū","aixliex sav lier, sufsux zif hux","冷得很，要下雪了。","It is bitingly cold; snow is about to fall.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","súsū zí liāo, là hxí xīlān.","sufsux zif liaox, lav hxif xixlanx.","下雪了，路难走。","Snow has fallen, and the mountain road is hard to walk.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","mézě lǎ hú, án dā sōngkō gū.","mefzer lar huf, anf dax songxkox gux.","下雨了，我们回家吧。","It has started to rain—let us head home.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","yě ājiē liāo, āi mìkǎtǐ xiè liě.","yer axjiex liaox, aix mivkartir xiev lier.","饭熟了，把那燃烧着的柴火取出来。","The rice is cooked; draw out the burning firewood.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","āi kǎcò áxī niē hōngbā gǎ tǒngyǒusěsí yǒu dǒ.","aix karcov afxix niex hongxbax gar tongryoursersif your dor.","那新的木房子的壁板上要油桐油。","Brush tung oil onto the wall planks of that new wooden house.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","ní lǐ xǐ cá，ngá xī liē měgǔ tú dō kùsǔgá niē.","nif lir xir caf，ngaf xix liex mergur tuf dox kuvsurgaf niex.","你说得好，我听了心里都亮堂些。","You spoke well; hearing it makes my heart feel brighter.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","résū lǎyáo mǒ zì lāniē .","refsux laryaof mor ziv laxniex .","风到晚上才停。","The wind did not die down until nightfall.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","mé mě wǒng xǐ cì，mé gà bǔ lán zě dá.","mef mer wongr xir civ，mef gav bur lanf zer daf.","雷嚜打得大，但没下几滴雨。","The thunder rumbled loudly, yet scarcely a few drops of rain fell.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","cīkā niètáo，húnī jiégǐjiésà.","cixkax nievtaof，hufnix jiefgirjiefsav.","春节临近了，大家都很忙。","As the New Year approaches, every household is bustling.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án lōyōu hǔpǎ bíkuī lá zī xié","anf loxyoux hurpar bifkuix laf zix xief","我们寨上有条小河。","There is a small stream flowing past our village.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án gáojiě cě gān'guī.","anf gaofjier cer ganxguix.","我们这节水宝贵。","Water is precious in our stretch of the hills.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","làbí gǎn'gēidiě lá zī","lavbif ganrgeixdier laf zix","一条弯弯的小路。","A winding little footpath.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","kǎmǒng gǎ niě bēliēsī tié xiē","karmongr gar nier bexliexsix tief xiex","把树上的梨摘下来。","Pick the pears down from the tree.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","wú sǐkǎcǎ gá áhō jiè hèn","wuf sirkarcar gaf afhox jiev henv","牛吃草肯拣新鲜的。","Cattle grazing in the pasture always pick out the freshest grass.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án ǎniē kù, kǎnkū rī liē āidō cù rī dō niē.","anf arniex kuv, kanrkux rix liex aixdox cuv rix dox niex.","我母亲辛苦，做完山里还要做家里的。","My mother works tirelessly—after finishing in the hills, she still tends the house.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","án ǎbā niē ǎkō kǎnkū kǎ lá lǔ.","anf arbax niex arkox kanrkux kar laf lur.","我父亲和我哥哥去山上放树了。","My father and elder brother went up the mountain to fell timber.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","gái xīguā yóu wǒngzēizēi yóu sǔsuī","gaif xixguax youf wongrzeixzeix youf sursuix","这西瓜又甜又脆。","This watermelon is both sweet and crisp.","北部 · 龙山他砂 · 词典例句","Northern · Longshan Tasha · Sentence"],["n","hxéilǎiqiētālā bá duài","hxeiflairqiextaxlax baf duaiv","走到山前必有路。","Walk to the foot of the mountain and there will surely be a path.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","xí'àiqiègǎsòpiěqiáo","xifaivqievgarsovpierqiaof","东山下雾罩了。","Mist has settled over the eastern mountain.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","xìlāirésīmiémiězè zè","xivlaixrefsixmiefmierzev zev","南风一吹有雨落。","Once the south wind blows, rain begins to fall.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","sāqièsǎgǎsǎkāxié","saxqievsargarsarkaxxief","西山顶上有杉树。","Chinese firs grow atop the western ridge.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","bán'ǎsǎgājījǐlǔ","banfarsargaxjixjirlur","老鹰飞到岩坎上去了。","The eagle soared up onto the cliff ledge.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","kāpǎxǐníbīhxěyě","kaxparxirnifbixhxeryer","芒茼鸟吃小米。","Munia birds peck at the foxtail millet.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","múbìhxě mí bì zōng","mufbivhxer mif biv zongx","竹子长竹子短。","Some bamboo culms grow tall, some short.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","múmiēmièdiàosílōsù","mufmiexmievdiaovsifloxsuv","篾条花成织筐筐。","Split bamboo strips are plaited into patterned baskets.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","kāpǔgǒzùrēkiělài","kaxpurgorzuvrexkierlaiv","花布帕子四角方。","A patterned cloth kerchief with four square corners.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","lónggàměpǐ'ǎsǐsúsū","longfgavmerpirarsirsufsux","黑是锅底白是雪。","Black is the bottom of the pot; white is the snow.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","lōgúxiēkǎmǔtǎpāxié","loxgufxiexkarmurtarpaxxief","人有脸树有皮。","People have their face; trees have their bark.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","sōsǐjiénmīlíbūyí","soxsirjienfmixlifbuxyif","三月清明好下秧。","Clear and Bright in the third month is the season to sow rice seedlings.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","rēsǐrětāsǐkiēbán","rexsirrertaxsirkiexbanf","四月八边好种田。","Around the eighth of the fourth month is the season to work the paddies.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","būpō'ǎzǎdǎdǎzē","buxpoxarzardardarzex","好比行船下陡滩。","Like steering a boat down steep rapids.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","kāpǔdázèbārè","kaxpurdafzevbaxrev","花一样的好看。","As lovely to behold as a flower.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","xílàimiězējǐpǎsáo","xiflaivmierzexjirparsaof","东方起了雨脚。","Shafts of rain have risen in the east.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","miěgàpúlìbǔlǐdǎ","miergavpuflivburlirdar","天上下毛雨了。","Fine drizzle is falling from the sky.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["n","ngǎsǐkiètūyànxī","ngarsirkievtuxyanvxix","我在田里薅秧。","I am weeding rice seedlings in the paddy field.","北部 · 保靖碗米坡 · 实录例句","Northern · Baojing Wanmipo · Sentence"],["s","anìliēngıìlěudēudiěyèddè.","a-nì-liē-ngıì-lěu-tēu-tiě-iè-dè.","咱俩点豆子（种豆）去。","Let the two of us go dibble beans.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","gaxièbbǔlīsǐddētěu, yānsēzzéulà.","ka-siè-bǔ-lī-srı̌-dē-thěu, iān-sē-jéu-là.","他们都下田插秧去了。","They have all gone down to the paddy fields to transplant rice seedlings.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","miègùsúladàniè?","miè-kù-sú-la-tà-niè?","天亮了没有？","Has day broken yet?","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","wōddī, wōddī, ànìzèugèunònhòndīyèddèmà!","uō-dī, uō-dī, à-nì-cèu-kèu-nòn-hòn-tī-iè-dè-mà!","过来，过来，咱们快上山吧！","Come over here—let us hurry up the mountain!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","anìcakeunandānxīmà!","a-nì-cha-kheu-nan-tān-sī-mà!","咱们进屋慢慢谈吧！","Let us step inside the house and talk unhurriedly.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","kōnùniwònònbbǒyè!","khō-nù-ni-uò-nòn-bǒ-iè!","明天你去放牛！","Tomorrow you go herd the cattle!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","nidāgarāxǐyè!","ni-tā-ka-rā-sǐ-iè!","你去帮他耕地！","Go help him plough the field!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","nicéyǐyüan'adoyè!","ni-ché-ǐ-üan-a-to-iè!","你去挑一担水。","Go carry back a shoulder-load of water.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","éuteuddī, éuteuddī, lazīximà.","éu-theu-dī, éu-theu-dī, la-crı̄-si-mà.","坐下，坐下，休息一会儿。","Sit down, sit down, and rest for a while.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","kōnùsu, nizāuzāuddǔddī!","khō-nù-su, ni-cāu-cāu-dǔ-dī!","明天你早早起来！","Rise bright and early tomorrow morning!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","jjiàkómudayausìdě!","jià-khó-mu-ta-iau-srı̀-tě!","莫摇动这棵树！","Do not shake this tree!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","zèugèubācē'ēupié!","cèu-kèu-pā-chē-ēu-phié!","快把水烧开！","Bring the water to a boil quickly!","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","ngosǐddēxǐggè, sìddēbbàsìggè.","ngo-srı̌-dē-sǐ-gè, srı̀-dē-bà-srı̀-gè.","我不会耙田只会犁田。","I do not know how to harrow a paddy, only how to plough one.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"],["s","gaxièliēngıìsāsǎbbièrǐdīwu.","ka-siè-liē-ngıì-sā-sǎ-biè-rı̌-tī-u.","他俩从小就认识。","The two of them have known each other since childhood.","南部 · 泸溪潭溪 · 语料例句","Southern · Luxi Tanxi · Sentence"]];
  const ANCHOR_CHIPS = [
    ['水', 'Water'],
    ['否定', 'Negation'],
    ['他砂', 'Tasha'],
    ['哭嫁歌', 'Wedding laments']
  ];
  const FLOW_POOL = [
    ['太阳', 'Sun'],
    ['月亮', 'Moon'],
    ['西兰卡普', 'Xilankapu'],
    ['摆手歌', 'Hand-waving songs'],
    ['山歌', 'Mountain songs'],
    ['谚语', 'Proverbs'],
    ['火', 'Fire'],
    ['鸟', 'Bird'],
    ['鱼', 'Fish'],
    ['竹', 'Bamboo'],
    ['雨', 'Rain'],
    ['树', 'Tree'],
    ['重叠', 'Reduplication'],
    ['体标记', 'Aspect'],
    ['量词', 'Classifiers'],
    ['代词', 'Pronouns'],
    ['坡脚', 'Pojiao'],
    ['靛房', 'Dianfang'],
    ['保靖', 'Baojing'],
    ['泸溪', 'Luxi']
  ];

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  let deck = shuffle(QUOTES);
  let cursor = 0;
  let chosenFlow = shuffle(FLOW_POOL).slice(0, 4);

  function activeLanguage() {
    if (window.TujiaUI && TujiaUI.language) return TujiaUI.language === 'en' ? 'en' : 'zh';
    return document.documentElement.lang === 'en' ? 'en' : 'zh';
  }

  function activeSpelling(dialect) {
    if (dialect === 's') {
      if (typeof southernDisplay !== 'undefined') return southernDisplay === 'poj' ? 'poj' : 'accent';
      try { if (localStorage.getItem('tujia-south-spelling-v1') === 'poj') return 'poj'; } catch {}
      return 'accent';
    }
    if (typeof spellingDisplay !== 'undefined') return spellingDisplay === 'ye' ? 'ye' : 'accent';
    try { if (localStorage.getItem('tujia-north-spelling-v2') === 'ye') return 'ye'; } catch {}
    return 'accent';
  }

  function syncHeroOrder(hero) {
    const dest = hero.querySelector(':scope > .academy-destinations');
    if (!dest) return;
    const chips = hero.querySelector(':scope > .chips');
    const quote = hero.querySelector(':scope > .home-quote-slot');
    if (chips && chips.nextElementSibling !== quote && chips.compareDocumentPosition(dest) & Node.DOCUMENT_POSITION_PRECEDING) {
      dest.before(chips);
    } else if (chips && (dest.compareDocumentPosition(chips) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      dest.before(chips);
    }
    if (quote && (dest.compareDocumentPosition(quote) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      dest.before(quote);
    }
  }

  function renderChips(hero, lang) {
    const box = hero.querySelector('.chips');
    if (!box) return;
    const all = ANCHOR_CHIPS.concat(chosenFlow);
    const same = box.children.length === all.length &&
      Array.from(box.children).every((btn, i) => btn.dataset.query === all[i][0]);
    if (!same) {
      box.replaceChildren(...all.map(([zh, en]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.query = zh;
        const span = document.createElement('span');
        span.dataset.uiSource = zh;
        span.dataset.uiEnglish = en;
        span.textContent = lang === 'en' ? en : zh;
        btn.append(span);
        return btn;
      }));
    } else {
      Array.from(box.children).forEach((btn, i) => {
        const span = btn.firstElementChild || btn;
        const target = lang === 'en' ? all[i][1] : all[i][0];
        if (span.textContent !== target) span.textContent = target;
      });
    }
  }

  function renderQuote(hero, lang) {
    const slot = hero.querySelector('.home-quote-slot');
    if (!slot) return;
    const [d, accent, alt, zh, en, metaZh, metaEn] = deck[cursor];
    const mode = activeSpelling(d);
    const form = (d === 's' ? mode === 'poj' : mode === 'ye') ? alt : accent;
    const tjiEl = slot.querySelector('.hq-b-tji');
    const glossEl = slot.querySelector('.hq-b-gloss');
    const srcEl = slot.querySelector('.hq-b-src');
    const nextBtn = slot.querySelector('.hq-b-next');
    slot.setAttribute('aria-label', lang === 'en' ? 'Tujia example sentence' : '土家语例句');
    if (tjiEl && tjiEl.textContent !== form) tjiEl.textContent = form;
    if (glossEl) {
      glossEl.dataset.uiContent = '';
      const gloss = lang === 'en' ? en : zh;
      if (glossEl.textContent !== gloss) glossEl.textContent = gloss;
    }
    if (srcEl) {
      srcEl.dataset.uiContent = '';
      const meta = lang === 'en' ? metaEn : metaZh;
      if (srcEl.textContent !== meta) srcEl.textContent = meta;
    }
    if (nextBtn) {
      nextBtn.dataset.uiContent = '';
      const label = lang === 'en' ? 'Another' : '换一句';
      if (nextBtn.textContent !== label) nextBtn.textContent = label;
    }
  }

  function refreshHomeSpotlight() {
    const hero = document.querySelector('#main > .hero');
    if (!hero) return;
    syncHeroOrder(hero);
    const lang = activeLanguage();
    renderChips(hero, lang);
    renderQuote(hero, lang);
  }

  function nextQuote() {
    const current = deck[cursor];
    cursor += 1;
    if (cursor >= deck.length) {
      deck = shuffle(QUOTES);
      if (deck[0] === current && deck.length > 1) {
        const swap = deck[1];
        deck[1] = deck[0];
        deck[0] = swap;
      }
      cursor = 0;
    }
    refreshHomeSpotlight();
  }

  document.addEventListener('click', event => {
    const btn = event.target.closest('.hq-b-next');
    if (!btn) return;
    event.preventDefault();
    nextQuote();
  });

  window.HOME_QUOTES_COUNT = QUOTES.length;
  window.refreshHomeSpotlight = refreshHomeSpotlight;
  refreshHomeSpotlight();
})();

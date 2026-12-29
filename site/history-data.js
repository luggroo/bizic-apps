/* Revised Proto-Bizic (PBz, 2026) overlay, 46 new Northern–Southern cognate sets,
 * and Proto-Northern Tujia (PNT) comparative lexicon for the #history view. */
'use strict';

window.HISTORY_REVISIONS = (() => {
  const PBZ_REVISIONS = {
    // Low & checked low rhymes
    '2': {
      proto: '*dɑ¹ᴴ?',
      status: 'revised',
      reasonZh: '调类改拟：TS ta⁵¹ 对 CB do⁵⁵；李（p. 245）居句末，单字调未明。',
      reasonEn: 'Tone revised: TS ta⁵¹ vs. CB do⁵⁵; Li (p. 245) is clause-final, citation tone unclear.'
    },
    '6': {
      proto: '*dzɑ¹ᴸ',
      status: 'revised',
      pnt: '*dzaᴬ',
      reasonZh: '调类改拟：CB dzo¹³；语保 0773 龙山 tsa⁵⁵ 对潭溪 dzo¹³，归 1L。',
      reasonEn: 'Tone revised: CB dzo¹³; Yubao 0773 Longshan tsa⁵⁵ vs. Tanxi dzo¹³ → 1L.',
      extraReflexes: { '语保龙山': 'tsa⁵⁵', '语保潭溪': 'dzo¹³' }
    },
    '8': {
      proto: '*gɑ³',
      status: 'amended',
      zh: '叮（原兼释“咬、吃”）',
      en: 'to sting (orig. to bite)',
      reasonZh: '词义限定：龙山两义同作 ka²⁴，潭溪分“咬”0763 go¹³ 与“叮”1715 go⁵⁵，*gɑ³ 限指“叮”。',
      reasonEn: 'Gloss narrowed: Longshan ka²⁴ covers both, while Tanxi separates “bite” (0763 go¹³) from “sting” (1715 go⁵⁵).',
      extraReflexes: { '语保龙山': 'ka²⁴', '语保潭溪': 'go⁵⁵（叮）/ go¹³（咬）' }
    },
    '14': {
      proto: '*kʰɑ²',
      status: 'amended',
      zh: '柴、树、棺材',
      en: 'firewood, tree, coffin',
      reasonZh: '增补义项“棺材”及新词典实录。',
      reasonEn: 'Added sense “coffin” and new dictionary witnesses.',
      extraReflexes: { '他砂词典': 'kʰa²¹mu²¹', '坡脚词典': 'kʰa²¹muŋ²¹', '语保龙山': 'kʰa²²', '语保潭溪': 'kʰo³⁵gɨ²¹' }
    },
    '19': {
      proto: '*ŋɑ¹ᴹ / *ŋɑ⁴',
      status: 'amended',
      reasonZh: '区分主格与宾格：拉西峒主格 ŋa³⁵、宾格 ŋa⁵³，南部 33 合宾格高调。',
      reasonEn: 'Nom./obj. distinguished: Laxidong nom. ŋa³⁵, obj. ŋa⁵³; Southern 33 matches obj. high tone.'
    },
    '32': {
      proto: '*kɑC¹ᴹ / *kɑC⁴',
      status: 'amended',
      reasonZh: '同 #19“我”，标注主格/宾格调类交替。',
      reasonEn: 'As in #19 “I”, marks nominative/objective tone alternation.'
    },
    '98': {
      proto: '*ȵi¹ᴹ / *ȵi⁴',
      status: 'amended',
      reasonZh: '同 #19“我”，标注主格/宾格调类交替。',
      reasonEn: 'As in #19 “I”, marks nominative/objective tone alternation.'
    },
    '1004': {
      proto: '*bɑᵀ',
      status: 'revised',
      zh: '公、父亲、伯父',
      en: 'male, father, paternal uncle',
      reasonZh: '增补“父亲、伯父”义并补回原词号 #1004，增义后调类暂记 T（原 1M）。',
      reasonEn: 'Expanded with “father, paternal uncle” under #1004; tone provisionally set to T (orig. 1M).',
      extraReflexes: { '他砂词典': 'pa²¹', '坡脚词典': 'a²¹pa⁵³', '语保龙山': 'pa²²tsʰɿ⁵⁵', '语保潭溪': 'bo³³tɕʰi³³' }
    },
    '1005': {
      proto: '*gɑ²',
      status: 'amended',
      zh: '干、渴',
      en: 'dry, thirsty',
      reasonZh: '增补“渴”义及他砂、坡脚实录。',
      reasonEn: 'Added sense “thirsty” and Tasha/Pojiao witnesses.',
      extraReflexes: { '他砂词典': 'ka²¹', '坡脚词典': 'tse³⁵ka²¹' }
    },
    '1006': {
      proto: '*lɑ⁴?',
      status: 'revised',
      zh: '厚、密',
      en: 'thick, dense',
      reasonZh: '调类改拟并增“密”义：他砂、坡脚 la³⁵ 对 CB ʔa²¹lo²¹（潭溪 0982 a²¹lo¹³ 另注）。',
      reasonEn: 'Tone revised & added “dense”: Tasha/Pojiao la³⁵ vs. CB ʔa²¹lo²¹ (Tanxi 0982 a²¹lo¹³ noted separately).',
      extraReflexes: { '他砂词典': 'la³⁵', '坡脚词典': 'la³⁵', '语保潭溪': 'a²¹lo¹³' }
    },
    '1007': {
      proto: '*mɑ¹ᴹ',
      status: 'amended',
      zh: '蚊、蜂、蝇、蠓',
      en: 'mosquito, bee, fly, midge',
      reasonZh: '语义分化考订：潭溪 dzi³³mo³³（苍蝇/蜂）、dzo³³mo³³（蜜蜂/蠓）贯通诸虫名，下都 dzɨ³³mo³³ 应释“苍蝇”。',
      reasonEn: 'Semantic expansion: Tanxi dzi³³mo³³ (“fly/bee”) and dzo³³mo³³ (“honeybee/midge”) link the insect set; Xiadu dzɨ³³mo³³ means “fly”.',
      extraReflexes: { '他砂词典': 'ma⁵⁵kʰu⁵⁵li⁵⁵', '坡脚词典': 'mi⁵³ma⁵³', '语保龙山': 'ma⁵⁵, mi⁵⁵ma⁵⁵', '语保潭溪': 'dzi³³mo³³, dzo³³mo³³' }
    },
    '1014': {
      proto: '*pʰɑ⁴',
      status: 'amended',
      zh: '老太婆、螳螂',
      en: 'old woman, mantis',
      reasonZh: '保留 *pʰɑ⁴，增补“螳螂”（婆落寨在“老太婆”后加 ŋe³³）；CB 单音节 pʰo³³ 与潭溪称谓 a²¹pʰo²¹ 构词不同。',
      reasonEn: 'Retains *pʰɑ⁴; added “mantis” (Poluozhai adds ŋe³³); CB pʰo³³ vs. Tanxi a²¹pʰo²¹ reflect different formations.',
      extraReflexes: { '他砂词典': 'pʰa³⁵ni⁵⁵', '婆落寨': 'a²¹pʰo²¹ni⁴⁵', '语保潭溪': '-ni³⁵' }
    },
    '2007–2008': {
      proto: '*po²-lɑ¹ᴴ',
      status: 'revised',
      zh: '腰带',
      en: 'belt',
      reasonZh: '首节 *pu² → *po²（他砂 mɤ²¹pʰu²¹la⁵³，非 ɨ）；订正原文表 6-14（p. 109）标题误作“肠子”。',
      reasonEn: 'First syllable *pu² → *po² (Tasha u, not ɨ); corrects Table 6-14 heading typo (“intestine”) on p. 109.',
      extraReflexes: { '他砂词典': 'mɤ²¹pʰu²¹la⁵³', '下且己（向亮 411）': 'kʰu⁵³pu³⁵lo⁵¹' }
    },
    '27': {
      proto: '*tæᵀ',
      status: 'revised',
      reasonZh: '调类改拟为未定 T：CB 见 ta³³/ta²¹/ta¹³、潭溪 1181 ta²¹，原拟 1H 与 2 均不合北部高调。',
      reasonEn: 'Tone set to undetermined T: CB ta³³/ta²¹/ta¹³ and Tanxi 1181 ta²¹ fit neither old tone against Northern high.',
      extraReflexes: { '语保潭溪': 'ta²¹' }
    },
    '28': {
      proto: '*tsʰæ²',
      status: 'amended',
      zh: '拔、扯、撕',
      en: 'to pull, tear',
      reasonZh: '增补“撕”义（潭溪 0784“撕”与 0786“拔”同读 tsʰa³⁵）。',
      reasonEn: 'Added sense “tear” (Tanxi 0784 “tear” and 0786 “pull” both read tsʰa³⁵).',
      extraReflexes: { '坡脚词典': 'tsʰi⁵³tsʰa⁵³', '向亮北部': 'tsʰɿ⁵⁵tsʰa⁵³', '语保潭溪': 'tsʰa³⁵' }
    },
    '30': {
      proto: '*dɑC¹ᴸ',
      status: 'amended',
      zh: '剁、砍',
      en: 'to chop, hack',
      reasonZh: '增补“砍”义与龙山、潭溪实录；与原文 p. 20 北 tʰa⁵¹ 对南 da³⁵ 分列。',
      reasonEn: 'Added “hack” and Longshan/Tanxi forms; kept separate from p. 20 Northern tʰa⁵¹ : Southern da³⁵.',
      extraReflexes: { '语保龙山': 'tʰa⁵⁵', '语保潭溪': 'da³⁵' }
    },
    '38': {
      proto: '*pʰɑC¹ᴴ',
      status: 'amended',
      pnt: '*pʰɔᴬ',
      zh: '放、射、嫁女',
      en: 'to put, shoot, marry off',
      reasonZh: '增补“射、嫁女”义及他砂、坡脚、龙山实录。',
      reasonEn: 'Added senses “shoot, marry off” and new Northern witnesses.',
      extraReflexes: { '他砂词典': 'pʰo⁵⁵', '坡脚词典': 'pʰo⁵³', '语保龙山': 'pʰo⁵⁵' }
    },
    '41': {
      proto: '*tsʰɑC¹ᴹ',
      status: 'amended',
      pnt: '*tsʰɔᴬ',
      reasonZh: '订正原录 CB tsʰo³³ → tsʰa³³（CB/CJ tsʰa³³bu²¹、潭溪 0300 tsʰa³³），保留 *tsʰɑC¹ᴹ。',
      reasonEn: 'Corrects CB tsʰo³³ → tsʰa³³ (CB/CJ tsʰa³³bu²¹, Tanxi 0300 tsʰa³³); retains *tsʰɑC¹ᴹ.',
      extraReflexes: { '下都（订正）': 'tsʰa³³bu²¹', '语保潭溪': 'tsʰa³³' }
    },
    '2075–2076': {
      proto: '*kuᵀ-l[u]ᵀ',
      status: 'revised',
      reasonZh: '末节移出 *ɑC：拉西峒 lu⁵³ 对 CB lu⁵⁵ 缺预期南部 a，韵调待考。',
      reasonEn: 'Final syllable removed from *ɑC: Laxidong lu⁵³ vs. CB lu⁵⁵ lacks expected Southern a; rhyme and tone undetermined.'
    },

    // Mid vowels *e / *ɤ & former (*ie) → *e
    '48': {
      proto: '*pʰe¹ᴴ',
      status: 'amended',
      pnt: '*pʰeᴬ',
      zh: '刮、拔',
      en: 'to scrape, pluck',
      reasonZh: '订正原文表 4-14 错栏：拉西峒 pʰie⁵³、仙仁 pʰie⁵⁴，与拉西峒“包”pʰe⁵³ 构成双唇音后 *e/*ɤ 最小对。',
      reasonEn: 'Fixes Table 4-14 column misalignment: Laxidong pʰie⁵³, Xianren pʰie⁵⁴ — minimal pair with “wrap” pʰe⁵³ (*pʰɤ¹ᴴ).'
    },
    '111': {
      proto: '*le⁴',
      status: 'revised',
      pnt: '*liᶜ',
      reasonZh: '原拟 (*ie) 改记为 *e（与原 *ɤ 保持对立），调类不变。',
      reasonEn: 'Former (*ie) re-transcribed as *e (contrasting with *ɤ); tone unchanged.'
    },
    '112': {
      proto: '*tʰe⁴',
      status: 'revised',
      pnt: '*tʰiᶜ',
      reasonZh: '原拟 (*ie) 改记为 *e，调类不变。',
      reasonEn: 'Former (*ie) re-transcribed as *e; tone unchanged.'
    },
    '113': {
      proto: '*tʰe⁴',
      status: 'revised',
      pnt: '*tʰiᶜ',
      reasonZh: '原拟 *tʰie³ 改记 *e 并改归第四调：CB tʰɨ²¹、且/潭 tʰe²¹；向亮 818、836 北 35 对南 21（同“点火”）。',
      reasonEn: 'Re-transcribed as *e and reassigned to Tone 4: CB tʰɨ²¹, CJ/Tanxi tʰe²¹ (Northern 35 : Southern 21, matching “ignite”).',
      extraReflexes: { '语保潭溪': 'tʰe²¹' }
    },
    '1039': {
      proto: '*me¹ᴸ',
      status: 'revised',
      pnt: '*meᴬ',
      reasonZh: '原拟 *m[e/eC]¹ᴸ 暂定为开韵 *me¹ᴸ（*miC¹ᴸ 备选）：南部下且己重叠式见 mie-，与 #60“吹”*miC³ 分立。',
      reasonEn: 'Provisionally fixed as open *me¹ᴸ (*miC¹ᴸ alternative): Xiaqieji reduplication attests mie-, kept distinct from #60 “blow” *miC³.',
      extraReflexes: { '他砂词典': 'miɛ⁵⁵', '坡脚词典': 'mie⁵³' }
    },
    '2049–2050': {
      proto: '*le⁴-bo⁴',
      status: 'revised',
      pnt: '*liᶜ-buᶜ',
      zh: '谷子、籽粒',
      en: 'paddy grain, kernel',
      reasonZh: '原拟 *lie³bu³ 改拟 *le⁴-bo⁴：前节 *ie → *e 且北升对南 21 归第四调；后节 *bu → *bo（他砂 pu⁵⁵）；词序见语义分化考释。',
      reasonEn: 'Revised from *lie³bu³ to *le⁴-bo⁴: *ie → *e, Northern rising : Southern 21 → Tone 4, and *bu → *bo (Tasha u).',
      extraReflexes: { '他砂词典': 'li³⁵pu⁵⁵（谷）/ pu³⁵li⁵⁵（粒）', '坡脚词典': 'li³⁵pu³⁵ / pu³⁵li³⁵', '语保潭溪': 'bu²¹le²¹- / no²¹le²¹' }
    },
    '2061–2062': {
      proto: '*ʔæ-le¹ᴴ',
      status: 'revised',
      pnt: '*liᴬ',
      reasonZh: '末节原拟 *lie¹ᴴ 改记为 *le¹ᴴ，与 *lɤ¹ᴴ（下蛋 -liɛ⁵⁵）在北部清晰对立。',
      reasonEn: 'Final syllable *lie¹ᴴ re-transcribed as *le¹ᴴ, contrasting cleanly with *lɤ¹ᴴ in Northern dialects.',
      extraReflexes: { '他砂词典': 'li⁵⁵' }
    },
    '2069–2070': {
      proto: '*ʔæ-ɣe¹ᴴ',
      status: 'revised',
      pnt: '*ɣiᴬ',
      reasonZh: '末节原拟 *ɣ[i/e/ɤ]¹ᴴ 确立为 *ɣe¹ᴴ：多谷 ɣa²⁴ɣɨ⁴⁴ 对婆落寨 a¹³ɣie⁵³，与新收量词“张”*ɣe¹ᴴ 对应完全一致。',
      reasonEn: 'Final syllable *ɣ[i/e/ɤ]¹ᴴ established as *ɣe¹ᴴ: Duogu ɣa²⁴ɣɨ⁴⁴ vs. Poluozhai a¹³ɣie⁵³, matching new CLF “sheet” *ɣe¹ᴴ.',
      extraReflexes: { '多谷': 'ɣa²⁴ɣɨ⁴⁴', '婆落寨': 'a¹³ɣie⁵³' }
    },
    '2085–2086': {
      proto: '*ʔæ-tʰe³',
      status: 'revised',
      pnt: '*tʰiᶜ',
      reasonZh: '末节原拟 *tʰie³ 改记为 *tʰe³，与 #80“摘”*tʰɤ³（小龙热 tʰi³⁵ 对 tʰe³⁵）清晰对立。',
      reasonEn: 'Final syllable *tʰie³ re-transcribed as *tʰe³, contrasting with #80 “pick” *tʰɤ³ (Xiaolongre tʰi³⁵ vs. tʰe³⁵).'
    },
    '2103–2104': {
      proto: '*m̩¹ᴸ-tʰeᵀ',
      status: 'revised',
      reasonZh: '末节原拟 *tʰie? 改记为 *tʰeᵀ（补齐原 *ie 八例改记 *e）。',
      reasonEn: 'Final syllable *tʰie? re-transcribed as *tʰeᵀ (completing the 8 former *ie roots).'
    },
    '?11': {
      proto: '*neᵀ',
      status: 'revised',
      zh: '眨、闭眼',
      en: 'to blink, close eyes',
      reasonZh: '原拟 *nie? 改记为 *neᵀ，增补“闭眼”义（潭溪 nie¹³“闭”；sai⁵⁵“眨”另词）。',
      reasonEn: 'Re-transcribed from *nie? to *neᵀ; added “close eyes” (Tanxi nie¹³ “close”).',
      extraReflexes: { '语保碗米坡': 'kʰɤe⁵⁵nie³³', '语保仙仁': 'tɕʰi⁵³ȵe³³', '语保潭溪': 'nie¹³' }
    },

    // Xiaolongre-only *e → *ɤ mergers & *[e/ɤ] → *ɤ
    '44': {
      proto: '*ɕɤ¹ᴹ',
      status: 'revised',
      pnt: '*ɕeᴬ',
      reasonZh: '仅据小龙热建立的 *e 归入 *ɤ；订正拉西峒 ɕe⁵⁴ → ɕe⁵³（54 为仙仁调值，据张伟权 2002, p. 247）。',
      reasonEn: 'Xiaolongre-only *e merged into *ɤ; fixes Laxidong ɕe⁵⁴ → ɕe⁵³ (54 is Xianren tone; Zhang 2002, p. 247).'
    },
    '45': { proto: '*ɕɤ²', status: 'revised', reasonZh: '仅据小龙热建立的 *e/*ɤ 对立合并为 *ɤ。', reasonEn: 'Xiaolongre-only *e/*ɤ split collapsed into *ɤ.' },
    '49': { proto: '*ɹɤ²', status: 'revised', pnt: '*zɤᴮ', reasonZh: '仅据小龙热建立的 *e/*ɤ 对立合并为 *ɤ（与“下雨”*zɤ² 同韵同调，声母仍分 *ɹ、*z）。', reasonEn: 'Xiaolongre-only *e/*ɤ split collapsed into *ɤ (rhyming with “rain” *zɤ², keeping *ɹ vs. *z).' },
    '50': { proto: '*ɹɤ⁴', status: 'revised', pnt: '*zɤᶜ', reasonZh: '仅据小龙热建立的 *e/*ɤ 对立合并为 *ɤ（与“嘴”*zɤ⁴ 同韵同调）。', reasonEn: 'Xiaolongre-only *e/*ɤ split collapsed into *ɤ (rhyming with “mouth” *zɤ⁴).' },
    '51': { proto: '*ɹɤ⁴', status: 'revised', reasonZh: '仅据小龙热建立的 *e/*ɤ 对立合并为 *ɤ。', reasonEn: 'Xiaolongre-only *e/*ɤ split collapsed into *ɤ.' },
    '52': { proto: '*sɤ²', status: 'revised', pnt: '*sɤᴮ', reasonZh: '齿龈咝音后小龙热 e : ə 跨类率 4/12（计 əu 为 5/13，p = 0.321），“药”与 #77“屎”暂同拟 *sɤ²（仍分两根）。', reasonEn: 'Xiaolongre sibilant e : ə shows 4/12 cross-class (5/13 with əu, p = 0.321); “medicine” merged with #77 “feces” as *sɤ² (kept separate etyma).' },
    '53': { proto: '*sɤ⁴', status: 'revised', pnt: '*sɤᶜ', reasonZh: '仅据小龙热建立的 *e/*ɤ 对立合并为 *ɤ。', reasonEn: 'Xiaolongre-only *e/*ɤ split collapsed into *ɤ.' },
    '54': {
      proto: '*tsʰɤ²',
      status: 'revised',
      pnt: '*tsʰɤᴮ',
      zh: '水、井',
      en: 'water, well',
      reasonZh: '仅据小龙热建立的 *e 归入 *ɤ；增补“井”义及他砂、坡脚、语保实录。',
      reasonEn: 'Xiaolongre-only *e merged into *ɤ; added “well” and new dialect forms.',
      extraReflexes: { '他砂词典': 'tsʰɤ²¹', '坡脚词典': 'tsʰe²¹', '语保龙山': 'tsʰɘ²²muŋ⁵⁵', '语保潭溪': 'tsʰe³⁵pu²¹' }
    },
    '55': { proto: '*ʔɤᵀ', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '56': { status: 'unchanged', reasonZh: '双唇音后保留 *e/*ɤ 对立，此词北部读 pɤ/pe（*ɤ）、南部读 bie（*e），维持原拟两可形式 *b[e/ɤ]?，不归并入 *ɤ。', reasonEn: 'Bilabials retain the *e/*ɤ contrast; Northern pɤ/pe (*ɤ) conflicts with Southern bie (*e), so *b[e/ɤ]? is kept unchanged.' },
    '57': { proto: '*ȵɤ⁴', status: 'revised', pnt: '*ȵeᶜ', reasonZh: '原拟 *[e/ɤ] 统一归入 *ɤ。', reasonEn: 'Former *[e/ɤ] unified under *ɤ.' },
    '58': { proto: '*ȵɤ¹ᴹ', status: 'revised', pnt: '*ȵeᴬ', reasonZh: '原拟 *[e/ɤ] 统一归入 *ɤ。', reasonEn: 'Former *[e/ɤ] unified under *ɤ.' },
    '61': { proto: '*ɣɤ³', status: 'amended', reasonZh: '确定声母 *ɣ-：拉西峒 e³⁵ 对下且己 ɣɯe⁵³；与 #62 为异读，外比不重复计根。', reasonEn: 'Initial *ɣ- confirmed (FX e³⁵ : CJ ɣɯe⁵³); variant pair with #62.' },
    '62': { proto: '*xɤᵀ', status: 'revised', reasonZh: '声母 *x-、调类未定：他砂 xɤ²¹ 对 CB ʕe⁵⁵（与 #61 同根异读，外比不重复计根）。', reasonEn: 'Initial *x-, tone T (Tasha xɤ²¹ : CB ʕe⁵⁵; variant entry of #61, not counted separately).' },
    '71': {
      proto: '*lɤ¹ᴴ',
      status: 'amended',
      pnt: '*leᴬ',
      zh: '下蛋、掉、丢、日落、咽气',
      en: 'to lay (egg), drop, lose, sunset, expire',
      reasonZh: '语义分化考订：五义同出一根，保留“下蛋”*lɤ¹ᴴ，另记无法仅用词位解释的低调式（坡脚 pi⁵³lie²¹、潭溪各位置均读 lie¹³）。',
      reasonEn: 'Semantic study: all 5 senses share one root; retains *lɤ¹ᴴ for “lay egg” beside an unexplained low-tone variant (Tanxi lie¹³ in all positions).',
      extraReflexes: { '他砂词典': 'liɛ⁵⁵', '坡脚词典': 'pi⁵³lie²¹', '语保龙山': 'pi⁵⁵lie²²', '语保潭溪': 'lie¹³, lie¹³lo⁵⁵' }
    },
    '81': {
      proto: '*tsɤ²',
      status: 'amended',
      reasonZh: '订正 CB ze²¹ → ze³⁵（李敬忠 p. 181）；p. 229“下雨”ze¹³dzi⁵⁵，动词 #83 *zɤ² 另列。',
      reasonEn: 'Corrects CB ze²¹ → ze³⁵ (Li 2000, p. 181); verbal #83 *zɤ² listed separately.'
    },
    '1031': {
      proto: '*ɕɤᵀ',
      status: 'revised',
      reasonZh: '仅据小龙热建立的 *e 归入 *ɤ（他砂 kʰa²¹ɕiɛ²¹、潭溪 ɕi¹³bie³³）。',
      reasonEn: 'Xiaolongre-only *e merged into *ɤ (Tasha kʰa²¹ɕiɛ²¹, Tanxi ɕi¹³bie³³).',
      extraReflexes: { '他砂词典': 'kʰa²¹ɕiɛ²¹', '坡脚词典': 'kʰa²¹ɕie²¹', '保靖': 'sai²¹', '语保潭溪': 'ɕi¹³bie³³' }
    },
    '1032': { proto: '*ɕɤ³', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '1033': { proto: '*kʰɤᵀ', status: 'revised', reasonZh: '舌根音后小龙热 e/ɯe : ə/əu 跨类 2/8（p = 0.189），合并入 *ɤ。', reasonEn: 'Xiaolongre velar e/ɯe : ə/əu shows 2/8 cross-class (p = 0.189); collapsed into *ɤ.' },
    '1034': { proto: '*ɹɤ¹ᴹ', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '1035': { proto: '*ɹɤ⁴', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ（小龙热“风/刮风”ze³⁵ ∼ zəu³⁵ 本身跨类）。', reasonEn: 'Xiaolongre-only *e merged into *ɤ (XL “wind/blow” ze³⁵ ∼ zəu³⁵ itself cross-classifies).' },
    '1036': { proto: '*sɤ⁴', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '1037': { proto: '*xɤ²', status: 'revised', reasonZh: '舌根音后仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only velar *e merged into *ɤ.' },
    '1038': { proto: '*zɤᵀ', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '1040': { proto: '*ɹɤ¹ᴴ', status: 'revised', reasonZh: '原拟 *[e/ɤ] 统一归入 *ɤ。', reasonEn: 'Former *[e/ɤ] unified under *ɤ.' },
    '1041': {
      proto: '*ȵɤ¹ᴹ',
      status: 'revised',
      zh: '日、天、生命、寿命',
      en: 'day, life, lifespan',
      reasonZh: '原拟 *[e/ɤ] 归入 *ɤ，增补“生命、寿命”义（向亮 151、575 独用 ȵie⁵³，复合式及“寿命”读 ȵie²¹）。',
      reasonEn: 'Unified under *ɤ and expanded with “life, lifespan” (Xiang 151, 575 solo ȵie⁵³ vs. compound ȵie²¹).',
      extraReflexes: { '他砂词典': 'niɛ²¹ɣɤ³⁵', '坡脚词典': 'nie²¹ɣie³⁵', '婆落寨': 'nie¹³', '下且己': 'ȵie³⁵ħo²¹' }
    },
    '1042': { proto: '*tsʰɤ¹ᴹ', status: 'revised', reasonZh: '原拟 *[e/ɤ] 统一归入 *ɤ。', reasonEn: 'Former *[e/ɤ] unified under *ɤ.' },
    '1046': {
      proto: '*ɣɤ¹ᴸ?',
      status: 'revised',
      reasonZh: '调类改拟：拉西峒、小龙热 53，仙仁 ɣə⁵³ 对潭溪 ɣe¹³（CB 另见 35）。',
      reasonEn: 'Tone revised: FX/XL 53, XR ɣə⁵³ vs. Tanxi ɣe¹³ (CB also attests 35).',
      extraReflexes: { '语保潭溪': 'ɣe¹³' }
    },
    '1051': {
      proto: '*nɤ¹ᴹ',
      status: 'amended',
      zh: '种子、火种',
      en: 'seed, tinder',
      reasonZh: '增补“火种”义及他砂、坡脚、潭溪实录。',
      reasonEn: 'Added “tinder” and Tasha, Pojiao, Tanxi forms.',
      extraReflexes: { '他砂词典': 'niɛ⁵⁵lã⁵⁵', '坡脚词典': 'nie⁵³na⁵³', '语保潭溪': 'a³³le³³, mi⁵⁵lie³³' }
    },
    '1055': {
      proto: '*zɤ⁴',
      status: 'amended',
      zh: '嘴、口、句',
      en: 'mouth, CLF (mouthful/sentence)',
      reasonZh: '增补量词“口、句”义（他砂“嘴/讲”35、量词 55；多谷 tse⁴⁴、婆落寨 dze²¹）。',
      reasonEn: 'Added classifier senses “mouthful, sentence” (Tasha 35 vs. CLF 55; Duogu tse⁴⁴, Poluozhai dze²¹).',
      extraReflexes: { '他砂词典': 'tsɤ³⁵ / tsɤ⁵⁵', '多谷': 'tse⁴⁴', '婆落寨': 'dze²¹' }
    },
    '2031–2032': { proto: '*ʔæ-ʑɤ²', status: 'revised', reasonZh: '末节仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Final syllable Xiaolongre-only *e merged into *ɤ.' },
    '2111–2112': {
      proto: '*m̩¹ᴸ-sɤ¹ᴴ',
      status: 'amended',
      zh: '竹席、棕垫',
      en: 'bamboo mat, palm pad',
      reasonZh: '成音节鼻音 *m̩ 另注；增补“棕垫”义及碗米坡、潭溪实录。',
      reasonEn: 'Syllabic *m̩ noted separately; added “palm pad” and Wanmipo/Tanxi forms.',
      extraReflexes: { '语保碗米坡': 'mu⁵⁵sɤe³³', '语保潭溪': '-mu¹³se⁵⁵' }
    },
    '1088': { proto: '*s[iC/ɤ]ᵀ', status: 'revised', reasonZh: '原拟 *s[iC/e]? 随齿龈后 *e → *ɤ 改记为 *s[iC/ɤ]ᵀ。', reasonEn: 'Revised from *s[iC/e]? to *s[iC/ɤ]ᵀ following the alveolar *e → *ɤ merger.' },
    '?2': { proto: '*ʔɤ³', status: 'revised', reasonZh: '仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only *e merged into *ɤ.' },
    '?8': { proto: '*ɣɤ²', status: 'revised', reasonZh: '舌根音后小龙热 *e 归入 *ɤ，与“长、偷”*ɣɤ 同韵。', reasonEn: 'Velar *e collapsed into *ɤ alongside “long, steal” *ɣɤ.' },
    '?14': { proto: '*sɤ²', status: 'revised', reasonZh: '原拟 *[e/ɤ] 统一归入 *ɤ；订正原文 p. 72 动词“刺”误抄“绳子”（据杨 2011 p. 108 应为 xɯe⁵⁵）。', reasonEn: 'Unified under *ɤ; notes p. 72 “pierce” miscopied “rope” (Yang 2011, p. 108: xɯe⁵⁵).' },
    '?15': { proto: '*kʰɤᵀ', status: 'revised', reasonZh: '舌根音后仅据小龙热建立的 *e 归入 *ɤ。', reasonEn: 'Xiaolongre-only velar *e merged into *ɤ.' },

    // *ɑj additions (following published Zhihu Note 2)
    '72': {
      proto: '*m[ɤ/ɑj]⁴',
      status: 'revised',
      pnt: '*mɤᶜ / *mɛᶜ?',
      reasonZh: '龙山语保见孤例 mai²⁴/mɘ²⁴，其余南北各点（他砂 mɤ³⁵、下都 mɨe²¹、潭溪 me²¹）呈 *ɤ 反映；因两类反映高度重叠，暂记 *m[ɤ/ɑj]⁴。',
      reasonEn: 'Yubao Longshan attests isolated mai²⁴/mɘ²⁴ against regular *ɤ elsewhere (Tasha mɤ³⁵, Xiadu mɨe²¹); written *m[ɤ/ɑj]⁴ given overlapping reflexes.',
      extraReflexes: { '他砂词典': 'mɤ³⁵', '坡脚词典': 'me³⁵', '语保龙山': 'mai²⁴ / mɘ²⁴', '语保潭溪': 'me²¹' }
    },
    '1049': {
      proto: '*maiᵀ',
      status: 'revised',
      zh: '肚脐、肚子（首节）',
      en: 'navel, belly (1st syll.)',
      reasonZh: '增设 *ɑj 讨论后，知乎修订稿表 10 将首节试拟为 *maiᵀ（下都 mai¹³tɕi⁵⁵- 对潭溪 me¹³tɕi⁵⁵-，他砂 mɤ²¹tʰi⁵⁵-）。',
      reasonEn: 'Tentatively revised to *maiᵀ in Zhihu Note 2 Table 10 (Xiadu mai¹³tɕi⁵⁵- vs. Tanxi me¹³tɕi⁵⁵-, Tasha mɤ²¹tʰi⁵⁵-).',
      extraReflexes: { '他砂词典': 'mɤ²¹tʰi⁵⁵-', '坡脚词典': 'me²¹tʰi⁵³-', '小龙热': 'mɯe²¹tʰi³⁵', '语保潭溪': 'me¹³tɕi⁵⁵-' }
    },
    '1053': {
      proto: '*pʰɑj⁴',
      status: 'revised',
      pnt: '*pʰɛᶜ',
      reasonZh: '改拟新增韵类 *ɑj：北部多点呈独立 *ɛ 格局（他砂、拉西峒 pʰai⁵³，仙仁 pʰɛ³⁵，坡脚 pʰie³⁵），单元音化为 e/ɤ 解释坡脚 pʰe⁵³ 与南部 pʰe²¹。',
      reasonEn: 'Reassigned to new *ɑj: multi-site Northern *ɛ (Tasha/FX pʰai⁵³, XR pʰɛ³⁵, Pojiao pʰie³⁵); monophthongization yields Pojiao pʰe⁵³ and Southern pʰe²¹.',
      extraReflexes: { '他砂词典': 'pʰai⁵³ / pʰɤ⁵⁵', '坡脚词典': 'pʰe⁵³ / pʰie³⁵', '语保潭溪': 'la²¹pʰe²¹-' }
    },
    '1054': {
      proto: '*tɕʰɑj²',
      status: 'revised',
      pnt: '*tɕʰɛᴮ',
      reasonZh: '改拟新增韵类 *ɑj：与新收“嚼”*tɕʰe²（南部塞擦音 tɕʰe³⁵）构成最小对；后元音为南部塞化提供条件（*tɕʰɑj > *tai > *te > tie），仙仁 tsʰɛ³³。',
      reasonEn: 'Reassigned to new *ɑj: contrasts with “chew” *tɕʰe² (Southern affricate tɕʰe³⁵); back nucleus conditions Southern stop fortition (*tɕʰɑj > *tai > *te > tie).',
      extraReflexes: { '他砂词典': 'tɕʰiɛ²¹', '坡脚词典': 'tɕʰie²¹', '语保潭溪': 'tʰe¹³' }
    },

    // Checked rhymes *iC & *ɯC
    '60': {
      proto: '*miC³',
      status: 'revised',
      pnt: '*meᶜ',
      reasonZh: '原 *eC（仅见 *m 后）与原 *iC（仅见齿音后）声母互补，合并为 *iC；北部在带 C 条件下松化/低化为 ie/iɛ，南部读 i。',
      reasonEn: 'Old *eC (only after *m) merged with complementary *iC (only after coronals); Northern laxes/lowers to ie/iɛ vs. Southern i.',
      extraReflexes: { '他砂词典': 'miɛ³⁵', '坡脚词典': 'mie³⁵' }
    },
    '59': {
      proto: '*bɯC¹ᴴ?',
      status: 'revised',
      reasonZh: '原拟 *beC[¹ᴹ/¹ᴴ] 改归 *ɯC：CB 实作 bɯ⁵⁵（原误抄 33），潭溪 2864“熟”、1015“软”均读 bʉ⁵⁵。',
      reasonEn: 'Revised from *beC[¹ᴹ/¹ᴴ] to *bɯC¹ᴴ?: CB actually reads bɯ⁵⁵ (miscopied 33); Tanxi 2864 “ripe” and 1015 “soft” both read bʉ⁵⁵.',
      extraReflexes: { '下都（订正）': 'bɯ⁵⁵', '语保潭溪': 'bʉ⁵⁵' }
    },
    '84': {
      proto: '*bɯCᵀ',
      status: 'revised',
      reasonZh: '原拟 *bɤC¹ᴴ 改记 *ɯC 且调类暂记 T（CB 又读 bɯ³⁵，潭溪 1015 bʉ⁵⁵）。',
      reasonEn: 'Former *ɤC renamed *ɯC; tone set to T (CB also attests bɯ³⁵; Tanxi 1015 bʉ⁵⁵).',
      extraReflexes: { '语保潭溪': 'bʉ⁵⁵' }
    },
    '85': {
      proto: '*dzɯC²',
      status: 'revised',
      pnt: '*dzɤᴮ',
      reasonZh: '原拟 *dzɤC² 改记 *ɯC；他砂 tsɤ²¹ 与 #116“饭”tsɿ²¹ 同调不同韵，证实与 *dzɿ² 对立。',
      reasonEn: 'Former *dzɤC² renamed *dzɯC²; Tasha tsɤ²¹ contrasts under the same tone with #116 “rice” tsɿ²¹ (*dzɿ²).',
      extraReflexes: { '他砂词典': 'tsɤ²¹', '坡脚词典': 'ta⁵³tse²¹' }
    },
    '2011–2012': {
      proto: '*tɯC¹ᴹ-pʰɤ²',
      status: 'revised',
      pnt: '*tʰeᴬ-pʰɤᴮ',
      zh: '虫、蛆、小指',
      en: 'insect, maggot, pinky finger',
      reasonZh: '首节原拟 *tɤC¹ᴹ 改记 *tɯC¹ᴹ（CB tɨ³³ ∼ tei³³）；增补“蛆、小指”义。',
      reasonEn: 'First syllable *tɤC¹ᴹ renamed *tɯC¹ᴹ (CB tɨ³³ ∼ tei³³); added “maggot, pinky”.',
      extraReflexes: { '他砂词典': 'tʰiɛ⁵⁵pʰɤ²¹', '坡脚词典': 'tʰie⁵³pʰe²¹', '语保碗米坡': 'tʰie⁵⁵pʰɤe⁵⁵', '婆落寨': 'tie³³pʰie⁴⁵bie²¹' }
    },

    // *u → *u / *o / *oC split & *ɯ / *uŋ revisions
    '125': {
      proto: '*bo¹ᴸ',
      status: 'revised',
      pnt: '*buᴬ',
      reasonZh: '唇塞音后 *u 分立：他砂 pu⁵³、坡脚 pu⁵³ 对下都 bu¹³（北 u : 南 u → *o）；小龙热 pei⁵³ 不定韵。',
      reasonEn: 'Labial *u split: Tasha pu⁵³, Pojiao pu⁵³ vs. Xiadu bu¹³ (N u : S u → *o); XL pei⁵³ not diagnostic.',
      extraReflexes: { '他砂词典': 'pu⁵³', '坡脚词典': 'pu⁵³' }
    },
    '126': {
      proto: '*bu³',
      status: 'amended',
      pnt: '*bɨᶜ',
      reasonZh: '保留 *u 类：他砂读不圆唇 pɨ³⁵（与“船”*bo 分立）。',
      reasonEn: 'Retained in *u: Tasha reads unrounded pɨ³⁵ (contrasting with *bo).',
      extraReflexes: { '他砂词典': 'pɨ³⁵', '坡脚词典': 'pu³⁵' }
    },
    '127': {
      proto: '*dʑu¹ᴹ',
      status: 'amended',
      pnt: '*dzuᴬ',
      reasonZh: '补潭溪 0788 du³³ 佐证；非唇音后 *u/*o 无从区分，沿用 *u。',
      reasonEn: 'Corroborated by Tanxi 0788 du³³; *u retained after non-labials.',
      extraReflexes: { '语保潭溪': 'du³³' }
    },
    '129': {
      proto: '*lu²',
      status: 'amended',
      reasonZh: '补潭溪 lu³⁵ 佐证（CB lu¹³）。',
      reasonEn: 'Corroborated by Tanxi lu³⁵ (CB lu¹³).',
      extraReflexes: { '语保潭溪': 'lu³⁵' }
    },
    '131': {
      proto: '*pʰu¹ᴴ',
      status: 'amended',
      pnt: '*pʰɨᴬ',
      reasonZh: '保留 *u 类：他砂 pʰɨ⁵⁵、小龙热 pʰɯ⁵⁵ 对下都 pʰu⁵⁵。',
      reasonEn: 'Retained in *u: Tasha pʰɨ⁵⁵, Xiaolongre pʰɯ⁵⁵ vs. Xiadu pʰu⁵⁵.',
      extraReflexes: { '他砂词典': 'pʰɨ⁵⁵', '坡脚词典': 'pʰu⁵³', '小龙热': 'pʰɯ⁵⁵' }
    },
    '132': {
      proto: '*pʰu⁴',
      status: 'amended',
      pnt: '*pʰɨᶜ',
      reasonZh: '保留 *u 类：他砂 pʰɨ³⁵、小龙热 pʰɯ³⁵ 对下都 pʰu²¹-、潭溪 pʰu²¹（与 #133“龙”构成最小对）。',
      reasonEn: 'Retained in *u: Tasha pʰɨ³⁵, Xiaolongre pʰɯ³⁵ vs. Xiadu/Tanxi pʰu²¹ (minimal pair with #133 “dragon”).',
      extraReflexes: { '他砂词典': 'pʰɨ³⁵', '坡脚词典': 'pʰu³⁵', '语保龙山': 'pʰu²⁴', '语保潭溪': 'pʰu²¹' }
    },
    '133': {
      proto: '*pʰoC⁴',
      status: 'revised',
      pnt: '*pʰuᶜ',
      reasonZh: '增设 *oC：他砂 pʰu³⁵、小龙热 pʰu³⁵（辰）对下都 pʰo²¹、潭溪 pʰo²¹；五份南部词表证实 /o/ 与 /u/ 稳定对立（κ = 0.947–0.985）。',
      reasonEn: 'Reassigned to new *oC: Tasha/XL pʰu³⁵ vs. Xiadu/Tanxi pʰo²¹; 5-source Southern audit confirms /o/ vs. /u/ (κ = 0.947–0.985).',
      extraReflexes: { '他砂词典': 'pʰu³⁵', '坡脚词典': 'pʰu³⁵', '语保潭溪': 'pʰo²¹' }
    },
    '134': {
      proto: '*ɹu¹ᴸ',
      status: 'amended',
      zh: '轻、松',
      en: 'light, loose',
      reasonZh: '增补“松”义。',
      reasonEn: 'Added sense “loose”.'
    },
    '135': {
      proto: '*ɹuŋ⁴?',
      status: 'revised',
      pnt: '*zuŋᶜ',
      reasonZh: '原拟 *ɹu⁴ 试改 *ɹuŋ⁴?：北部多点带鼻韵（TS zɔ̃²⁴、拉 zoŋ³⁵、仙 zõ³⁵、小 zuŋ³⁵），向亮 893 南 zɯ²¹。',
      reasonEn: 'Tentatively revised from *ɹu⁴ to *ɹuŋ⁴?: Northern reflexes are nasalized (FX zoŋ³⁵, XL zuŋ³⁵) vs. Xiang 893 S zɯ²¹.'
    },
    '136': {
      proto: null,
      status: 'withdrawn',
      reasonZh: '撤回：原附录所引 to³⁵ 实属 #24“浮”（潭溪 2578 to³⁵；2418“浇”另作 tsʰe³⁵tɕiau³³）。',
      reasonEn: 'Withdrawn: cited to³⁵ belongs to #24 “float” (Tanxi 2578 to³⁵ vs. 2418 “water” tsʰe³⁵tɕiau³³).'
    },
    '142': {
      proto: '*ʔuᵀ',
      status: 'revised',
      reasonZh: '调类暂记未定 T（CB 见 wu³³/wu¹³ 两读）。',
      reasonEn: 'Tone set to undetermined T (CB attests both wu³³ and wu¹³).'
    },
    '153': {
      proto: null,
      status: 'withdrawn',
      reasonZh: '撤回：下且己实读 bu⁵³，他砂、下都与语保均未见同源词，无法支持归入 *ɯ。',
      reasonEn: 'Withdrawn: CJ actually reads bu⁵³, with no cognates in Tasha, Xiadu, or Yubao.'
    },
    '155': {
      proto: '*dɯ¹ᴸ',
      status: 'amended',
      zh: '重、紧',
      en: 'heavy, tight',
      reasonZh: '增补“紧”义。',
      reasonEn: 'Added sense “tight”.'
    },
    '157': {
      proto: null,
      status: 'withdrawn',
      reasonZh: '撤回：正文与 #79 错行，且附录南部 dzʉ¹³ 不合北部 35 调。',
      reasonEn: 'Withdrawn: misaligned with #79 in original text; Southern dzʉ¹³ misfits Northern 35.'
    },
    '1097': {
      proto: '*bo⁴',
      status: 'revised',
      pnt: '*buᶜ',
      zh: '个、颗、粒',
      en: 'CLF (general / grain)',
      reasonZh: '唇塞音后 *u → *o：他砂 pu⁵⁵、坡脚 pu³⁵、小龙热 bu³⁵ 对下都/潭溪 bu²¹；增“颗、粒”义。',
      reasonEn: 'Labial *u → *o: Tasha pu⁵⁵, Pojiao pu³⁵, XL bu³⁵ vs. Xiadu/Tanxi bu²¹; expanded gloss.',
      extraReflexes: { '他砂词典': 'pu⁵⁵', '坡脚词典': 'pu³⁵', '语保龙山': 'pu²⁴', '语保潭溪': 'bu²¹' }
    },
    '1098': {
      proto: '*bo⁴',
      status: 'revised',
      pnt: '*buᶜ',
      reasonZh: '唇塞音后 *u → *o：他砂 -pu⁵⁵ 对下都 bu²¹。',
      reasonEn: 'Labial *u → *o: Tasha -pu⁵⁵ vs. Xiadu bu²¹.',
      extraReflexes: { '他砂词典': 'tɕʰi³⁵pu⁵⁵' }
    },
    '1099': {
      proto: '*bo¹ᴸ',
      status: 'revised',
      pnt: '*buᴬ',
      reasonZh: '唇塞音后 *u → *o：他砂 pu⁵³pu²¹ 对下都 su⁵⁵bu¹³。',
      reasonEn: 'Labial *u → *o: Tasha pu⁵³pu²¹ vs. Xiadu su⁵⁵bu¹³.',
      extraReflexes: { '他砂词典': 'pu⁵³pu²¹' }
    },
    '1101': {
      proto: '*moᵀ',
      status: 'revised',
      reasonZh: '双唇鼻音 m- 后北部只见 u（无 mɨ/mɯ 对立），暂归 *mo。',
      reasonEn: 'Northern dialects attest only u after m- (no mɨ/mɯ contrast); provisionally assigned to *mo.'
    },
    '1102': {
      proto: '*moᵀ-',
      status: 'revised',
      zh: '竹子、笋',
      en: 'bamboo, bamboo shoot',
      reasonZh: 'm- 后暂归 *mo，增补“笋”义（北部末节可比下都“笋”a⁵⁵ȵi²¹；潭溪“竹子”mu³³tʉ³⁵）。',
      reasonEn: 'Assigned to provisional *mo; added “bamboo shoot” (Northern final compares with Xiadu a⁵⁵ȵi²¹).',
      extraReflexes: { '他砂词典': 'mu⁵³niɛ²¹', '坡脚词典': 'mu⁵³nie²¹', '语保潭溪': 'mu³³tʉ³⁵' }
    },
    '1103': {
      proto: '*poᵀ',
      status: 'revised',
      reasonZh: '唇塞音后 *u → *o（他砂 pʰu²¹，非 ɨ；或即早期汉借“缚”）。',
      reasonEn: 'Labial *u → *o (Tasha pʰu²¹, not ɨ; possibly early loan “bind”).',
      extraReflexes: { '他砂词典': 'pʰu²¹' }
    },
    '1104': {
      proto: '*pu¹ᴸ',
      status: 'amended',
      reasonZh: '暂留 *u：撤回初稿“/ei/ 为 /ɨ/ 变体”说；小龙热“花开/凋谢/画”均见 pʰɯ⁵⁵（杨表 #279“画”kʰa⁵⁵pʰɯ⁵⁵ 应即“花”同源词）。',
      reasonEn: 'Provisionally retained in *u: /ei/-as-allophone claim withdrawn; Xiaolongre attests pʰɯ⁵⁵ in “bloom, wither, painting” (#279).',
      extraReflexes: { '他砂词典': 'kʰa⁵⁵pʰei⁵⁵（花）/ pʰɨ²¹∼pʰu²¹（开花）', '小龙热': 'kʰa⁵⁵pʰei⁵³ / pʰɯ⁵⁵（开花、画）' }
    },
    '1105': {
      proto: '*pʰu¹ᴹ',
      status: 'amended',
      pnt: '*pʰɨᴬ',
      reasonZh: '保留 *u：杨再彪（2011）#553 小龙热读 pʰɯ⁵³，支持归入 *u 类。',
      reasonEn: 'Retained in *u: Yang (2011) #553 Xiaolongre reads pʰɯ⁵³, supporting *u.',
      extraReflexes: { '他砂词典': 'pʰu⁵³tsʰɿ²¹ / pʰei⁵³', '坡脚词典': 'pʰu⁵³tsʰi²¹', '小龙热': 'pʰɯ⁵³' }
    },
    '1106': {
      proto: '*ɹu¹ᴴ',
      status: 'amended',
      zh: '害羞、丑',
      en: 'ashamed, ugly',
      reasonZh: '增补“丑”义（潭溪 1050 ku¹³zu⁵⁵ 与北部“害羞”首节 zu 相合；0892“害羞”nia³³dzo³³ 另属他词）。',
      reasonEn: 'Added sense “ugly” (Tanxi 1050 ku¹³zu⁵⁵ matches Northern “ashamed” zu-).',
      extraReflexes: { '他砂词典': 'zu⁵⁵ka²¹', '坡脚词典': 'zu⁵³ka²¹', '语保龙山': 'zu⁵⁵ka²¹', '语保潭溪': 'ku¹³zu⁵⁵' }
    },
    '2010': {
      proto: '*su²',
      status: 'amended',
      zh: '亮、天亮、早晨',
      en: 'bright, dawn, morning',
      reasonZh: '增补“天亮、早晨”义及他砂、坡脚、潭溪实录。',
      reasonEn: 'Added senses “dawn, morning” and new dialect witnesses.',
      extraReflexes: { '他砂词典': 'mɤ³⁵su²¹', '坡脚词典': 'me³⁵su²¹', '语保龙山': 'mɘ²⁴su²²', '语保潭溪': 'me²¹su³⁵' }
    },
    '2055–2056': {
      proto: '*t[uŋ/u]¹ᴹ-mo²',
      status: 'revised',
      reasonZh: '末节 m- 后暂改归 *mo²（他砂 tʰũ⁵³mũ²¹）。',
      reasonEn: 'Final syllable provisionally assigned to *mo² (Northern m- only takes u).'
    },
    '2099–2100': {
      proto: '*pʰoᵀ-ȵiᵀ',
      status: 'revised',
      reasonZh: '首节唇塞音后 *u → *o（暂拟：他砂 pʰũ²¹ni²¹、TS pʰu²¹ȵi²¹、小龙热 pʰu²¹ȵe⁵⁵）。',
      reasonEn: 'First syllable *pʰu → *pʰo (tentative: Tasha pʰũ²¹ni²¹, TS pʰu²¹ȵi²¹, XL pʰu²¹ȵe⁵⁵).'
    },
    '?3': {
      proto: '*tʰoC¹ᴴ?',
      status: 'revised',
      reasonZh: '暂改归 *oC：潭溪单说 tʰo⁵⁵，入“拐杖”又作 tʰu⁵⁵lu²¹kuẽ¹³，北部调值参差，借层未明故存疑。',
      reasonEn: 'Tentatively assigned to *oC: Tanxi tʰo⁵⁵ in isolation vs. tʰu⁵⁵- in “walking stick”; Northern tones vary.',
      extraReflexes: { '他砂词典': 'tʰu²¹', '坡脚词典': 'tʰu⁵³', '语保龙山': 'tʰu⁵⁵', '语保潭溪': 'tʰo⁵⁵' }
    },
    '?4': {
      proto: '*kʰɯᵀ',
      status: 'amended',
      zh: '渗、吸、吻',
      en: 'to seep, suck, kiss',
      reasonZh: '增补“吸、吻”义及他砂、坡脚、潭溪实录。',
      reasonEn: 'Added senses “suck, kiss” and new dialect forms.',
      extraReflexes: { '他砂词典': 'kʰu²¹', '坡脚词典': 'kʰu²¹, kʰu³⁵zu³⁵', '语保潭溪': 'xʉ³⁵, kʰʉ³⁵' }
    },
    '1113': {
      proto: '*duŋ²',
      status: 'amended',
      zh: '洞、穿透、捅',
      en: 'hole, pierce, poke',
      reasonZh: '增补“穿透、捅”义（潭溪名词 35、动词 55）。',
      reasonEn: 'Added senses “pierce, poke” (Tanxi noun 35, verb 55).',
      extraReflexes: { '他砂词典': 'tũ²¹ka³⁵, tũ²¹', '语保潭溪': 'dʉ³⁵, dʉ⁵⁵' }
    },
    '1114': {
      proto: '*ɣuŋᵀ',
      status: 'amended',
      zh: '雷、响、犬吠',
      en: 'thunder, sound, bark',
      reasonZh: '增补“响、犬吠”义（犬吠北升对南 35，调类未定）。',
      reasonEn: 'Added “sound, bark” (tone undetermined for “bark”).',
      extraReflexes: { '坡脚词典': 'ɣuŋ³⁵', '语保潭溪': 'gʉ³⁵' }
    },

    // High front *i & *ɿ errata & additions
    '86': {
      proto: '*bi¹ᴴ',
      status: 'amended',
      zh: '湿、稀、泥',
      en: 'wet, thin, mud',
      reasonZh: '增补“稀、泥”义及仙仁、潭溪实录。',
      reasonEn: 'Added senses “thin, mud” and Xianren/Tanxi forms.',
      extraReflexes: { '语保仙仁': 'kʰa⁵³pi³³le³³', '语保潭溪': 'ka²¹pi²¹, bi⁵⁵' }
    },
    '87': {
      proto: '*biᵀ',
      status: 'revised',
      reasonZh: '调类改记未定 T（北 21 对南 33，不合 1M 常规对应）。',
      reasonEn: 'Tone set to T (Northern 21 vs. Southern 33 does not fit 1M).'
    },
    '92': {
      proto: '*ɣi⁴',
      status: 'amended',
      pnt: '*ɣiᶜ',
      reasonZh: '补婆落寨 ɣɨ²¹（走亲戚 -ɣie²¹）。',
      reasonEn: 'Corroborated by Poluozhai ɣɨ²¹ (“visit” -ɣie²¹).',
      extraReflexes: { '婆落寨': 'ɣɨ²¹' }
    },
    '93': {
      proto: '*ɣ[i/e]²',
      status: 'revised',
      reasonZh: '原拟 *ɣi² 改记两可 *ɣ[i/e]²：婆落寨读 ɣie¹³，CB 读 ʔɨ³⁵。',
      reasonEn: 'Revised from *ɣi² to *ɣ[i/e]²: Poluozhai ɣie¹³ vs. CB ʔɨ³⁵.',
      extraReflexes: { '婆落寨': 'ɣie¹³' }
    },
    '94': {
      proto: null,
      status: 'withdrawn',
      reasonZh: '撤回：北部 35/24 对南部 33 疑为晚近汉语借词。',
      reasonEn: 'Withdrawn: Northern 35/24 vs. Southern 33 likely a late Chinese loan.'
    },
    '109': {
      proto: '*ʔiᵀ',
      status: 'amended',
      zh: '有（北：没有 -i）',
      en: 'to have (N: -i in tʰa-i “not have”)',
      reasonZh: '北部仅见于否定合音“没有” tʰa-i（他砂 tʰai³⁵/tʰai²⁴、坡脚 tʰai³⁵、碗米坡 tʰai¹³、仙仁 tʰɛ³⁵）中的 -i 后缀，不配北部另一词根“有、富” ɕiɛ³⁵/ɕe³⁵。',
      reasonEn: 'Northern only attested as the -i suffix in fused “not have” tʰa-i (tʰai³⁵/tʰai²⁴/tʰai¹³/tʰɛ³⁵), not the separate Northern root ɕiɛ³⁵/ɕe³⁵ “have/rich”.',
      extraReflexes: { '他砂词典': 'tʰai³⁵（没有）', '坡脚词典': 'tʰai³⁵（没有）', '语保碗米坡': 'tʰai¹³（没有）', '语保潭溪': 'ji³⁵' },
      dropReflexes: ['XL']
    },
    '115': {
      proto: '*dzɿ¹ᴸ',
      status: 'amended',
      pnt: '*dzɿᴬ',
      zh: '猪（参猪草）',
      en: 'pig (cf. pigweed)',
      reasonZh: '与 #2089–90 猪草合参，补他砂、坡脚、仙仁、潭溪实录。',
      reasonEn: 'Cross-referenced with #2089–90 “pigweed” and new witnesses.',
      extraReflexes: { '他砂词典': 'tsɿ⁵⁵', '坡脚词典': 'tsi⁵³', '语保潭溪': 'zi¹³ɕi³³' }
    },
    '116': {
      proto: '*dzɿ²',
      status: 'amended',
      reasonZh: '删除原文 p. 113 重出；与 #85“像”*dzɯC² 在他砂（tsɿ²¹ 对 tsɤ²¹）清晰对立。',
      reasonEn: 'Deletes duplicate on p. 113; contrasts cleanly with #85 “resemble” *dzɯC² in Tasha (tsɿ²¹ vs. tsɤ²¹).'
    },
    '121': {
      proto: '*sɿ²',
      status: 'amended',
      zh: '肉、兽',
      en: 'meat, game/beast',
      reasonZh: '与 #1093 合参，增“兽”义及碗米坡、潭溪实录。',
      reasonEn: 'Cross-referenced with #1093; added “game/beast” and Wanmipo/Tanxi forms.',
      extraReflexes: { '他砂词典': 'sɿ²¹', '坡脚词典': 'si²¹', '语保碗米坡': 'sɿ³³', '语保潭溪': 'si³⁵, dza³³si³⁵' }
    },
    '122': {
      proto: '*sɿ⁴',
      status: 'amended',
      zh: '肥、胖、油',
      en: 'fat, oil',
      reasonZh: '增补“油”义（潭溪 si²¹tsʰe³⁵）及新词典实录。',
      reasonEn: 'Added sense “oil” (Tanxi si²¹tsʰe³⁵) and new witnesses.',
      extraReflexes: { '他砂词典': 'sɿ³⁵', '坡脚词典': 'si³⁵', '语保龙山': 'sɿ²⁴', '语保潭溪': 'si²¹, si²¹tsʰe³⁵' }
    },
    '1057': {
      proto: '*bi⁴',
      status: 'amended',
      pnt: '*biᶜ',
      zh: '儿子、幼崽、小称',
      en: 'son, young (of animals), diminutive',
      reasonZh: '语义分化考订：他砂/坡脚“儿子”pi³⁵ 对合音式“女儿”piou³⁵/piu³⁵；潭溪分 0650 bie²¹ 与 0652 bie²¹je²¹，并见小称 -bie²¹（豆腐脑、蝌蚪）。',
      reasonEn: 'Semantic study: Northern contracted “daughter” piou³⁵/piu³⁵ vs. Tanxi bie²¹je²¹; diminutive -bie²¹ attested in “tofu pudding, tadpole”.',
      extraReflexes: { '他砂词典': 'pi³⁵（儿）/ piou³⁵（女）', '坡脚词典': 'pi³⁵ / piu³⁵', '语保潭溪': 'bie²¹ / bie²¹je²¹ / -bie²¹' }
    },
    '1065': {
      proto: '*kʰi³',
      status: 'amended',
      zh: '苦、咸',
      en: 'bitter, salty',
      reasonZh: '增补“咸”义及坡脚、向北、且己、潭溪实录。',
      reasonEn: 'Added sense “salty” and new dialect witnesses.',
      extraReflexes: { '坡脚词典': 'kʰi³⁵tsi³⁵tsi⁵³', '向亮北部': 'kʰɯ³⁵tsɿ⁵⁵tsɿ⁵⁵', '语保潭溪': 'kʰɨ⁵⁵' }
    },
    '1067': {
      proto: '*li¹ᴸ (^)',
      status: 'amended',
      zh: '心、高兴',
      en: 'heart, happy',
      reasonZh: '增补“高兴”义；所比在首节 li-，南北调差沿袭原表 ^ 复合词变调标记。',
      reasonEn: 'Added “happy”; comparison targets first syllable li- with ^ compound-tone marking.',
      extraReflexes: { '他砂词典': 'li⁵⁵kʰo⁵⁵lo⁵⁵', '坡脚词典': 'li⁵³kʰo⁵³luo⁵³', '语保龙山': 'li²⁴sɿ⁵⁵', '语保潭溪': 'li²¹si¹³' }
    },
    '1073': {
      proto: '*si¹ᴴ',
      status: 'amended',
      reasonZh: '订正原文表 7-3 误作 *sɿ²。',
      reasonEn: 'Corrects Table 7-3 misprint *sɿ².'
    },
    '1082': {
      proto: '*tsʰi¹ᴹ',
      status: 'amended',
      zh: '字、书',
      en: 'character/script, book',
      reasonZh: '增补“书”义及他砂、仙仁、潭溪实录。',
      reasonEn: 'Added sense “book” and Tasha/Xianren/Tanxi forms.',
      extraReflexes: { '他砂词典': 'tsʰɿ⁵⁵tsʰɿ⁵⁵', '语保仙仁': 'tsʰɿ⁵³tsʰɿ³³', '语保潭溪': 'mu³³tsʰi³⁵' }
    },
    '1091': {
      proto: '*sɿ¹ᴴ',
      status: 'amended',
      zh: '虱、虮',
      en: 'louse, nit',
      reasonZh: '增补“虮”义及龙山、潭溪实录。',
      reasonEn: 'Added sense “nit” and Longshan/Tanxi forms.',
      extraReflexes: { '他砂词典': 'sɿ⁵⁵sɿ⁵⁵', '坡脚词典': 'si⁵³si⁵³', '语保龙山': 'sɿ⁵⁵sɿ⁵⁵a⁵⁵lie⁵⁵', '语保潭溪': 'a¹³si⁵⁵a¹³lie⁵⁵' }
    },
    '1094': {
      proto: '*sɿ¹ᴹ',
      status: 'amended',
      reasonZh: '由原 *i 组改归 *ɿ 组。',
      reasonEn: 'Moved from *i group to *ɿ group.'
    },
    '2017–2018': {
      proto: '*tɑᵀ-k[i/ɤ]⁴',
      status: 'amended',
      reasonZh: '保留 *tɑ? k[i/ɤ]⁴；补婆落寨 tie²¹kie²¹（疑同化）对 CB ti²¹kɨ²¹。',
      reasonEn: 'Retains *tɑ? k[i/ɤ]⁴; adds Poluozhai tie²¹kie²¹ (possible assimilation) vs. CB ti²¹kɨ²¹.',
      extraReflexes: { '婆落寨': 'tie²¹kie²¹' }
    }
  };

  // 46 newly established / reconstructed Northern–Southern cognate sets (2026)
  const PBZ_NEW_COGNATES = [
    // Low & Mid Rhymes (22 sets)
    { id:'pbz-new-01', no:'新增 01', proto:'*gɑ²', zh:'傻、痴', en:'foolish', rhyme:'*ɑ', pnt:'*gaᴮ', reflexes:{'坡脚词典':'ka²¹','下都':'go³⁵','语保潭溪':'go³⁵'} },
    { id:'pbz-new-02', no:'新增 02', proto:'*-bɑ¹ᴹ', zh:'臂 : 大腿', en:'arm : thigh', rhyme:'*ɑ', pnt:'*-baᴬ', reflexes:{'多谷':'-pa⁴⁴','婆落寨':'-bo³³'}, noteZh:'身体部位词交叉比对：多谷“臂”不送气 -pa⁴⁴ 对婆落寨“大腿”-bo³³。', noteEn:'Cross-matched anatomical final: Duogu “arm” -pa⁴⁴ vs. Poluozhai “thigh” -bo³³.' },
    { id:'pbz-new-03', no:'新增 03', proto:'*-pʰɑᵀ', zh:'腿脚 : 臂', en:'leg/foot : arm', rhyme:'*ɑ', pnt:'*-pʰaᴮ', reflexes:{'多谷':'-pʰa²¹','婆落寨':'-pʰo²¹'}, noteZh:'与新增 02 互补交叉：多谷“腿脚”-pʰa²¹ 对婆落寨“臂”-pʰo²¹。', noteEn:'Complementary cross-match with New 02: Duogu “leg” -pʰa²¹ vs. Poluozhai “arm” -pʰo²¹.' },
    { id:'pbz-new-04', no:'新增 04', proto:'*ɹɑᵀ', zh:'扇风、扇翅', en:'to fan, flap wings', rhyme:'*ɑ', pnt:'*zaᴬ', reflexes:{'他砂词典':'za⁵³','坡脚词典':'za⁵³','向亮南部':'zo³⁵'} },
    { id:'pbz-new-05', no:'新增 05', proto:'*kɑ-tɕe?', zh:'茄子', en:'eggplant', rhyme:'*ɑ', reflexes:{'他砂词典':'kʰa⁵⁵-','坡脚词典':'kʰa⁵³tɕʰie⁵³tɕʰi⁵³','多谷':'kʰa⁴⁴tɕʰie⁵³-','下都':'ko³³tɕie⁵⁵','婆落寨':'ko¹³tɕie⁵³'}, noteZh:'北部 kʰ、tɕʰ 对南部 k、tɕ 同于“青蛙”（或涉送气同化）。', noteEn:'Northern kʰ-, tɕʰ- : Southern k-, tɕ- parallels “frog” (possible aspiration assimilation).' },
    { id:'pbz-new-06', no:'新增 06', proto:'*bɑ²', zh:'山坡', en:'slope', rhyme:'*ɑ', reflexes:{'他砂词典':'pa²¹','坡脚词典':'pa²¹','语保潭溪':'bo³⁵','婆落寨':'bo¹³'} },
    { id:'pbz-new-07', no:'新增 07', proto:'*kʰɑ¹ᴴ', zh:'过年、路过', en:'to pass (year/by)', rhyme:'*ɑ', reflexes:{'他砂词典':'-kʰa⁵⁵','坡脚词典':'-kʰa⁵³','下都':'kʰo⁵⁵'}, noteZh:'原表 5-2 仅列北调；他砂词典 p. 77 指为汉借，有别于 #12“渡过”*ɣɑ³。', noteEn:'Zhou Table 5-2 listed Northern tone only; flagged as Chinese loan in Li et al. (2021, p. 77), distinct from #12 *ɣɑ³.' },
    { id:'pbz-new-08', no:'新增 08', proto:'*-tæ¹ᴴ?', zh:'前肢 : 翅、鳍', en:'forelimb : wing, fin', rhyme:'*æ', reflexes:{'他砂词典':'tɕiɛ³⁵ta⁵⁵','保靖':'tɕie³⁵ta⁵⁵','下都':'tɕie¹³ta⁵⁵'}, noteZh:'首节见原 #46“手”，此处补拟末节。', noteEn:'First syllable belongs to #46 “hand”; final syllable reconstructed here.' },
    { id:'pbz-new-09', no:'新增 09', proto:'*kæᵀ-tɕiC?ᵀ-bɑ²', zh:'青蛙、蝌蚪', en:'frog, tadpole', rhyme:'*æ', reflexes:{'坡脚词典':'kʰa⁵³tɕʰie²¹pa²¹','小龙热':'kʰa⁵⁵tɕʰe²¹pa²¹','下都':'ka²¹tɕi²¹po³⁵','语保潭溪':'ka²¹tɕi²¹po³⁵'}, noteZh:'原表 3-2 仅列南部，或为汉借但是符合南北对应规律；末节 pa²¹ 对 po³⁵ 规则，潭溪“蝌蚪”后加小称 -bie²¹。', noteEn:'Zhou Table 3-2 Southern only; possibly a Chinese loan yet follows regular N–S correspondences; Tanxi “tadpole” adds diminutive -bie²¹.' },
    { id:'pbz-new-10', no:'新增 10', proto:'*d[æ/ɤ]ᵀ', zh:'大前、后天', en:'2 days before/after', rhyme:'*æ', reflexes:{'他砂词典':'mi³⁵ta⁵⁵niɛ²¹','坡脚词典':'mi³⁵ta⁵³ni²¹','语保仙仁':'-ta⁵⁵-','语保潭溪':'a²¹de²¹niã³³'} },
    { id:'pbz-new-11', no:'新增 11', proto:'*tsʰæ-g[u/ɯ]?', zh:'螃蟹、蟛蜞', en:'crab', rhyme:'*æ', pnt:'*tsʰaᴬ-guᴬ', reflexes:{'坡脚词典':'tsʰa⁵³ku⁵³','下都':'tsʰa⁵⁵gu⁵⁵','语保潭溪':'tsʰa⁵⁵ku²¹'} },
    { id:'pbz-new-12', no:'新增 12', proto:'*gɑC¹ᴴ', zh:'同伴、伙伴', en:'companion, partner', rhyme:'*ɑC', reflexes:{'他砂词典':'a³⁵ko⁵³','坡脚词典':'a³⁵kuo³⁵','语保龙山':'a²⁴kuo⁵⁵','语保潭溪':'a¹³ga⁵⁵'}, noteZh:'潭溪见语保 2337。', noteEn:'Tanxi Yubao 2337.' },
    { id:'pbz-new-13', no:'新增 13', proto:'*kʰɑC¹ᴴ?', zh:'困难', en:'difficult', rhyme:'*ɑC', reflexes:{'他砂词典':'kʰo⁵⁵kʰɨ⁵⁵','坡脚词典':'kʰo⁵³kʰi⁵³','语保龙山':'kʰo⁵⁵kʰɨ⁵⁵','下都':'kʰõ⁵⁵kʰi³³'}, noteZh:'李敬忠 p. 256 首节作 kʰõ⁵⁵，疑借汉语“困”，鼻化未解，不列为 *oC 例。', noteEn:'Li (2000, p. 256) kʰõ⁵⁵, likely borrowed from Chinese kùn with unexplained nasalization; excluded from *oC.' },
    { id:'pbz-new-14', no:'新增 14', proto:'*ɣe¹ᴴ', zh:'张、片（纸）', en:'CLF sheet (of paper)', rhyme:'*e', pnt:'*ɣiᴬ', reflexes:{'他砂词典':'ɣɨ⁵⁵','坡脚词典':'ɣi⁵³','多谷':'ɣɨ⁴⁴','下都':'gie⁵⁵','婆落寨':'ɣie⁵³'}, noteZh:'与 #2070“学”末节同呈多谷 ɣɨ⁴⁴ 对婆落寨 ɣie⁵³，共同确立 *ɣe¹ᴴ。', noteEn:'Matches #2070 “learn” (Duogu ɣɨ⁴⁴ vs. Poluozhai ɣie⁵³), jointly establishing *ɣe¹ᴴ.' },
    { id:'pbz-new-15', no:'新增 15', proto:'*tɕʰe²', zh:'嚼', en:'to chew', rhyme:'*e', reflexes:{'坡脚词典':'tɕʰie²¹','语保潭溪':'tɕʰe³⁵'}, noteZh:'南部保留塞擦音 tɕʰ-，与 #1054“碗”*tɕʰɑj²（南部塞化 tʰ-）构成最小对；借源待查。', noteEn:'Southern retains affricate tɕʰ-, contrasting with #1054 “bowl” *tɕʰɑj² (Southern stop tʰ-); loan status to check.' },
    { id:'pbz-new-16', no:'新增 16', proto:'*ɣɤ¹ᴴ', zh:'针、针眼', en:'needle, eye of needle', rhyme:'*ɤ', pnt:'*Øaᴬ-ɣɤᴬ', reflexes:{'语保仙仁':'a⁵³ɣə³³','小龙热':'a⁵⁵ɣə⁵³','语保潭溪':'a¹³ɣe⁵⁵'} },
    { id:'pbz-new-17', no:'新增 17', proto:'*dɤ[¹ᴴ/³]', zh:'腰、脊背', en:'waist, back', rhyme:'*ɤ', pnt:'*Øaᴬ-deᴮ', reflexes:{'他砂词典':'a⁵⁵tiɛ²¹','语保仙仁':'a⁵³ti³³','语保潭溪':'a¹³de⁵⁵'} },
    { id:'pbz-new-18', no:'新增 18', proto:'*tsʰɤ⁴', zh:'舀', en:'to ladle out', rhyme:'*ɤ', reflexes:{'他砂词典':'tsʰɤ³⁵','坡脚词典':'tsʰe³⁵','下都':'tsʰe²¹','语保潭溪':'-tsʰe²¹'}, noteZh:'与 #54“水”*tsʰɤ² 同声韵不同调。', noteEn:'Shares initial and rhyme with #54 “water” *tsʰɤ² but differs in tone.' },
    { id:'pbz-new-19', no:'新增 19', proto:'*ɣɤ¹ᴴ', zh:'萎、瘦', en:'withered, thin', rhyme:'*ɤ', pnt:'*ɣɤᴬ', reflexes:{'他砂词典':'ɣɤ⁵⁵','坡脚词典':'ɣie⁵³','婆落寨':'ɣie⁵³','语保潭溪':'ɣe⁵⁵'} },
    { id:'pbz-new-20', no:'新增 20', proto:'*-ɣɤᵀ', zh:'米', en:'husked rice', rhyme:'*ɤ', reflexes:{'他砂词典':'tsɿ²¹ɣɤ²¹','坡脚词典':'tsi²¹ɣie²¹','婆落寨':'si¹³ɣie⁵³','语保潭溪':'si¹³ɣe⁵⁵'} },
    { id:'pbz-new-21', no:'新增 21', proto:'*ɹɤ?ᵀ', zh:'脓', en:'pus', rhyme:'*ɤ', reflexes:{'他砂词典':'zɤ³⁵','坡脚词典':'ze³⁵','语保碗米坡':'zɤe³³-','语保潭溪':'zi¹³tsʰe³³-'} },
    { id:'pbz-new-22', no:'新增 22', proto:'*pɤ¹ᴴ', zh:'睾丸', en:'testicle', rhyme:'*ɤ', reflexes:{'他砂词典':'-pʰɤ⁵⁵-','坡脚词典':'-pʰe⁵³-','向亮北部':'le³⁵pʰɯe⁵⁵','下且己':'la³⁵pɯe⁵³'}, noteZh:'原表 1-11 仅列北部，此次补南部下且己对应。', noteEn:'Zhou Table 1-11 Northern only; Southern Xiaqieji cognate added here.' },

    // High, Checked & Nasal Rhymes (24 sets)
    { id:'pbz-new-23', no:'新增 23', proto:'*tsʰiC⁴?', zh:'放屁、响屁', en:'to fart', rhyme:'*iC', pnt:'*tsʰiᶜ', reflexes:{'他砂词典':'sɤ²¹tsʰɿ³⁵','语保仙仁':'sə³³tɕʰi³⁵','语保潭溪':'lɨ²¹tɕi²¹'}, noteZh:'南部不送气；北部龙山舌尖化对保靖舌面化，支持 PNT *tsʰi。', noteEn:'Southern unaspirated; Longshan apical vs. Baojing palatal supports PNT *tsʰi.' },
    { id:'pbz-new-24', no:'新增 24', proto:'*tsʰiC²?', zh:'一只 : 独眼', en:'single : one-eyed', rhyme:'*iC', reflexes:{'他砂词典':'tsʰɿ²¹','语保仙仁':'-tɕʰi⁵⁵','下都':'-tɕi³⁵','语保潭溪':'-tɕi³⁵'}, noteZh:'南部不送气。', noteEn:'Unaspirated in Southern Tujia.' },
    { id:'pbz-new-25', no:'新增 25', proto:'*b[o/oC]ᵀ', zh:'疙瘩、疮', en:'boil, sore', rhyme:'*o', pnt:'*buᴮ-sɿᴮ', reflexes:{'他砂词典':'pu²¹sɿ²¹','坡脚词典':'pu²¹si²¹','下都':'tso²¹bo²¹','向亮南部':'tsʰo²¹bu²¹','语保潭溪':'-bo²¹'}, noteZh:'南部向亮（117、978）记 bu、李敬忠（pp. 196–197）记 bo，暂记两可。', noteEn:'Xiang (117, 978) writes bu while Li (pp. 196–197) writes bo; provisionally written *b[o/oC]ᵀ.' },
    { id:'pbz-new-26', no:'新增 26', proto:'*moC¹ᴹ', zh:'朋友、亲戚', en:'friend, kin', rhyme:'*oC', reflexes:{'他砂词典':'mu-','坡脚词典':'mu⁵³ni²¹','语保龙山':'mu⁵⁵ȵi²²','下都':'la³³mo³³','婆落寨':'na³³mo³³','语保潭溪':'a³³mo³³'}, noteZh:'向亮（189、229）与李敬忠（pp. 199、202）均记 mo，支持 *oC。', noteEn:'Both Xiang (189, 229) and Li (pp. 199, 202) record mo, supporting *oC.' },
    { id:'pbz-new-27', no:'新增 27', proto:'*soC³', zh:'饭勺 : 水瓢', en:'rice ladle : water dipper', rhyme:'*oC', pnt:'*pʰaᴮ-suᶜ', reflexes:{'他砂词典':'pʰa²¹su³⁵','坡脚词典':'pʰa²¹su³⁵','语保龙山':'pʰa²¹su²⁴','下都':'m̩²¹so⁵⁵','语保潭溪':'mo¹³so⁵⁵'}, noteZh:'末节 su³⁵ 对 so⁵⁵ 韵母同“龙”、升调对高调合第三调；向亮（471）与李敬忠（p. 214）均记 so。', noteEn:'Final su³⁵ vs. so⁵⁵ matches “dragon” in rhyme and Tone 3 (rising : high); both Xiang and Li record so.' },
    { id:'pbz-new-28', no:'新增 28', proto:'*pʰu⁴', zh:'薅、锄草', en:'to weed, hoe', rhyme:'*u', pnt:'*pʰɨᶜ', reflexes:{'他砂词典':'pʰɨ³⁵','坡脚词典':'pʰu³⁵','小龙热':'pʰu³⁵','婆落寨':'za⁵³pʰu²¹'} },
    { id:'pbz-new-29', no:'新增 29', proto:'*xu²', zh:'河沟 : 溪', en:'ditch : stream', rhyme:'*u', reflexes:{'他砂词典':'xu²¹pʰa²¹','坡脚词典':'xu²¹pʰa²¹','语保龙山':'ɸu²²pʰai²⁴','语保潭溪':'fu³⁵'} },
    { id:'pbz-new-30', no:'新增 30', proto:'*lu¹ᴸ', zh:'捞鱼、挽袖', en:'scoop fish, roll up sleeves', rhyme:'*u', reflexes:{'他砂词典':'lu⁵³∼lu⁵⁵','语保龙山':'lu⁵⁵','语保潭溪':'lu¹³'}, noteZh:'“挽袖”或涉汉语借词“撸、捋”。', noteEn:'“Roll up sleeves” may involve Chinese lū/luō.' },
    { id:'pbz-new-31', no:'新增 31', proto:'*buᵀ', zh:'摔跤、摔破', en:'to wrestle, fall/smash', rhyme:'*u', pnt:'*bɨᴮ', reflexes:{'他砂词典':'ta⁵⁵pɨ²¹','坡脚词典':'ta⁵³pu²¹','语保潭溪':'bu¹³'}, noteZh:'析出北部交互前缀 ta⁵³- 后词根 -pɨ²¹/-pu²¹ 对潭溪 bu¹³（北 21 对南 13 调类非常规）。', noteEn:'After removing reciprocal ta⁵³-, root -pɨ²¹/-pu²¹ matches Tanxi bu¹³ (non-regular tone correspondence).' },
    { id:'pbz-new-32', no:'新增 32', proto:'*kɯ⁴-', zh:'掐、弯缩', en:'to pinch, bend/shrink', rhyme:'*ɯ', reflexes:{'他砂词典':'kʰu³⁵su⁵⁵, kʰu³⁵tʰu⁵⁵','坡脚词典':'kʰu³⁵su³⁵','语保龙山':'kʰu²⁴su⁵⁵','语保潭溪':'kʉ²¹dzʉ¹³, kʉ³³dʉ³³'}, noteZh:'“掐”潭溪 0778、2669 均读 kʉ²¹dzʉ¹³，据此定第四调；末节对应不规则暂不拟。', noteEn:'Tanxi 0778/2669 “pinch” kʉ²¹dzʉ¹³ fixes Tone 4; irregular final syllables left unreconstructed.' },
    { id:'pbz-new-33', no:'新增 33', proto:'*bɯᵀ', zh:'散开、崩缺', en:'to scatter, chip/collapse', rhyme:'*ɯ', pnt:'*buᴬ-sɿᴮ', reflexes:{'坡脚词典':'pu⁵³si²¹','语保潭溪':'bʉ²¹'}, noteZh:'他砂“松开”pu⁵⁵lo²¹ 读 u 不读 ɨ，证 PBz *ɯ 在他砂归 u。', noteEn:'Tasha “loosen” pu⁵⁵lo²¹ reads u (not ɨ), confirming PBz *ɯ > Tasha u.' },
    { id:'pbz-new-34', no:'新增 34', proto:'*tʰɯᵀ', zh:'读', en:'to read', rhyme:'*ɯ', reflexes:{'他砂词典':'tʰu⁵⁵','坡脚词典':'tʰu⁵³','语保龙山':'tʰu⁵⁵','语保潭溪':'-tʰʉ²¹'} },
    { id:'pbz-new-35', no:'新增 35', proto:'*mu[ŋ]⁴', zh:'棵、根（量）', en:'CLF (plant)', rhyme:'*uŋ', reflexes:{'多谷':'mũ⁴⁴','婆落寨':'mu²¹'} },
    { id:'pbz-new-36', no:'新增 36', proto:'*duŋ¹ᴸ', zh:'过水、蘸 : 浸', en:'rinse/dip : soak', rhyme:'*uŋ', pnt:'*duŋᴬ', reflexes:{'他砂词典':'tũ⁵³','坡脚词典':'-tuŋ⁵³','语保潭溪':'dʉ¹³'} },
    { id:'pbz-new-37', no:'新增 37', proto:'*pʰuŋ?ᵀ', zh:'一摊、一泡', en:'CLF (puddle)', rhyme:'*uŋ', pnt:'*pʰuŋᶜ', reflexes:{'向亮北部':'pʰoŋ³⁵','下且己':'pʰo⁵³'} },
    { id:'pbz-new-38', no:'新增 38', proto:'*duŋ¹ᴹ?', zh:'柱子', en:'pillar', rhyme:'*uŋ', reflexes:{'语保龙山':'kʰa²¹tʰũ³⁵','语保潭溪':'tsu³⁵dʉ²¹ / tsu¹³dʉ³³'} },
    { id:'pbz-new-40', no:'新增 40', proto:'*-di¹ᴴ', zh:'趋向“来”', en:'venitive “-come”', rhyme:'*i', reflexes:{'他砂词典':'-ti⁵⁵','下都':'-di⁵⁵'}, noteZh:'可参 #2029“前”*di¹ᴴ。', noteEn:'Compare #2029 “front” *di¹ᴴ.' },
    { id:'pbz-new-41', no:'新增 41', proto:'*mi³', zh:'脚印、手印', en:'footprint, handprint', rhyme:'*i', reflexes:{'他砂词典':'tɕi²¹mi³⁵','坡脚词典':'tɕi²¹mi³⁵','语保龙山':'tɕi²²mi²⁴','语保潭溪':'dʑĩ¹³mi⁵⁵'} },
    { id:'pbz-new-42', no:'新增 42', proto:'*dʑi¹ᴸ', zh:'骑马', en:'to ride (horse)', rhyme:'*i', reflexes:{'他砂词典':'tɕi²¹','坡脚词典':'tɕi⁵³','语保龙山':'tɕi⁵⁵','语保潭溪':'mo²¹dʑi¹³'}, noteZh:'北部似较早借词、南部或近借，但龙山 tɕi⁵⁵ 对潭溪 dʑi¹³ 仍合规则。', noteEn:'Possibly an older loan in North and newer in South, yet Longshan tɕi⁵⁵ : Tanxi dʑi¹³ is regular.' },
    { id:'pbz-new-43', no:'新增 43', proto:'*si?ᵀ', zh:'醒', en:'to wake up', rhyme:'*i', reflexes:{'他砂词典':'niɛ³⁵sɿ⁵⁵','坡脚词典':'nie³⁵si³⁵','语保龙山':'ne³⁵si³⁵','语保潭溪':'nie²¹ɕi³⁵'} },
    { id:'pbz-new-44', no:'新增 44', proto:'*sɿ⁴', zh:'气、气息', en:'breath, air', rhyme:'*ɿ', pnt:'*sɿᶜ', reflexes:{'向亮北部':'sɿ³⁵sɿ⁵³','向亮南部':'sɿ²¹sɿ³¹'} },
    { id:'pbz-new-45', no:'新增 45', proto:'*sɿ⁴?', zh:'纱 : 绳', en:'yarn : rope', rhyme:'*ɿ', reflexes:{'他砂词典':'tsɿ³⁵la⁵⁵','下都':'si²¹lo⁵⁵'}, noteZh:'末节参 #2008。', noteEn:'For final syllable, cf. #2008.' },
    { id:'pbz-new-46', no:'新增 46', proto:'*sɿᵀ', zh:'青苔', en:'moss', rhyme:'*ɿ', pnt:'*-sɿᴮ', reflexes:{'语保仙仁':'laŋ³³sɿ³³','语保龙山':'a²¹sɿ²¹','语保潭溪':'la¹³si³³'}, noteZh:'只比末节。', noteEn:'Compares final syllable only.' }
  ];

  // Representative Proto-Northern Tujia (PNT) reconstructions from PNT-Long (2,207-set study)
  const PNT_LEXICON = [
    // Low vowels *a, *ɔ
    { id:'pnt-01', pnt:'*baᴬ', tone:'A2', cat:'monophthong', zh:'看', en:'to look', pbz:'*bɑ¹ᴸ (#1)', reflexes:{'他砂':'pa⁵³ (po²¹)','坡脚':'pa⁵³ (po²¹)','语保龙山':'pa⁵⁵'}, noteZh:'PBz *b > PNT *b，*ɑ > *a；两地助词 po 均读低调，归 A2。', noteEn:'PBz *b > PNT *b, *ɑ > *a; takes low particle po²¹ in both Tasha and Pojiao (A2).' },
    { id:'pnt-02', pnt:'*daᶜ', tone:'C', cat:'monophthong', zh:'穿', en:'to wear', pbz:'*dɑ⁴ (#5)', reflexes:{'他砂':'ta³⁵','坡脚':'ta³⁵','拉西峒':'ta³⁵','仙仁':'ta³⁵'} },
    { id:'pnt-03', pnt:'*dzaᴬ', tone:'A2', cat:'monophthong', zh:'握、拿', en:'to grip, hold', pbz:'*dzɑ¹ᴸ (#6)', reflexes:{'他砂':'tsa⁵³ (po²¹)','坡脚':'tsa⁵³ (po²¹)','语保龙山':'tsa⁵⁵'}, noteZh:'PBz #6 改归 ¹ᴸ 后与北部 A2 完全相合。', noteEn:'Matches A2 after #6 is reassigned to PBz *1L.' },
    { id:'pnt-04', pnt:'*dzaᶜ', tone:'C', cat:'monophthong', zh:'踩', en:'to step on', pbz:'*dʑɑ⁴ (#7)', reflexes:{'他砂':'tsa³⁵','坡脚':'tsa³⁵'}, noteZh:'PBz 龈腭音在后元音前去腭化为齿龈音。', noteEn:'PBz palatal affricate depalatalizes before back vowel.' },
    { id:'pnt-05', pnt:'*tsʰaᶜ', tone:'C', cat:'monophthong', zh:'好', en:'good', pbz:'*tsʰɑ⁴ (#25)', reflexes:{'他砂':'tsʰa³⁵','坡脚':'tsʰa³⁵','碗米坡':'tsʰa¹³','仙仁':'tsʰa³³'} },
    { id:'pnt-06', pnt:'*ɣaᶜ', tone:'C', cat:'monophthong', zh:'写', en:'to write', pbz:'—', reflexes:{'他砂':'a³⁵','坡脚':'a³⁵','旧录仙仁':'ɣa³⁵'}, noteZh:'旧录仙仁保留舌根擦音 ɣ-，证 PNT *ɣ-。', noteEn:'Older Xianren preserves ɣ-, establishing PNT *ɣ-.' },
    { id:'pnt-07', pnt:'*pʰɔᴬ', tone:'A1', cat:'monophthong', zh:'放', en:'to put', pbz:'*pʰɑC¹ᴴ (#38)', reflexes:{'他砂':'pʰo⁵⁵ (po⁵⁵)','坡脚':'pʰo⁵³','语保龙山':'pʰo⁵⁵'}, noteZh:'PBz *ɑC > PNT *ɔ；他砂后接高调助词，合 A1 = PBz 1H。', noteEn:'PBz *ɑC > PNT *ɔ; takes high particle in Tasha (A1 = PBz 1H).' },
    { id:'pnt-08', pnt:'*lɔᶜ', tone:'C', cat:'monophthong', zh:'煮', en:'to boil', pbz:'*lɑC³ (#34)', reflexes:{'他砂':'lo³⁵','坡脚':'luo³⁵','碗米坡':'lo¹³','仙仁':'lɔ³³'}, noteZh:'坡脚舌尖音后常带 u 介音作 uo，他点合一，故不另立 *uo。', noteEn:'Pojiao adds u-glide after coronals (uo); unified under PNT *ɔ.' },
    { id:'pnt-09', pnt:'*zɔᶜ', tone:'C', cat:'monophthong', zh:'羊', en:'sheep', pbz:'*ɹɑC⁴ (#40)', reflexes:{'他砂':'zo³⁵','坡脚':'zuo³⁵','碗米坡':'zo¹³','仙仁':'zɔ³³'}, noteZh:'PBz *ɹ > PNT *z，*ɑC > *ɔ。', noteEn:'PBz *ɹ > PNT *z, *ɑC > *ɔ.' },
    { id:'pnt-10', pnt:'*tsʰɔᴬ', tone:'A', cat:'monophthong', zh:'房子', en:'house', pbz:'*tsʰɑC¹ᴹ (#41)', reflexes:{'他砂':'tsʰo⁵³','坡脚':'tsʰuo⁵³','碗米坡':'tsʰo⁵⁵','仙仁':'tsʰɔ⁵³'} },
    { id:'pnt-11', pnt:'*nɔᴬ', tone:'A', cat:'monophthong', zh:'人', en:'person', pbz:'*ȵɑC¹ᴹ', reflexes:{'他砂':'lo⁵³','坡脚':'nuo⁵³'}, noteZh:'PBz *ȵ 在后元音前并入 PNT *n（他砂读 l-）。', noteEn:'PBz *ȵ merges into PNT *n before back vowels (Tasha l-).' },

    // Mid vowels *e, *ɤ
    { id:'pnt-12', pnt:'*pʰeᴬ', tone:'A', cat:'monophthong', zh:'刮、拔', en:'to scrape, pluck', pbz:'*pʰe¹ᴴ (#48)', reflexes:{'拉西峒':'pʰie⁵³','旧录仙仁':'pʰie⁵⁴'}, noteZh:'与“包”*pʰɤᴬ 在拉西峒分 pʰie⁵³/pʰe⁵³，支持双唇音后 PNT *e : *ɤ。', noteEn:'Minimal pair with “wrap” *pʰɤᴬ in Laxidong (pʰie⁵³ vs. pʰe⁵³), supporting labial *e : *ɤ.' },
    { id:'pnt-13', pnt:'*pʰɤᴬ', tone:'A1', cat:'monophthong', zh:'包', en:'to wrap', pbz:'*pʰɤ¹ᴴ (#74)', reflexes:{'他砂':'pʰɤ⁵⁵ (po⁵⁵)','拉西峒':'pʰe⁵³'}, noteZh:'PBz *pʰɤ¹ᴴ > PNT *pʰɤᴬ（A1）。', noteEn:'PBz *pʰɤ¹ᴴ > PNT *pʰɤᴬ (A1).' },
    { id:'pnt-14', pnt:'*tʰeᶜ', tone:'C', cat:'monophthong', zh:'摘', en:'to pick', pbz:'*tʰɤ³ (#80)', reflexes:{'他砂':'tʰiɛ³⁵','小龙热':'tʰe³⁵'}, noteZh:'舌尖音后 PBz *ɤ > PNT *e，与“绑”*tʰiᶜ (< PBz *tʰe³) 清晰对立。', noteEn:'PBz *ɤ > PNT *e after coronals, contrasting with “tie” *tʰiᶜ (< PBz *tʰe³).' },
    { id:'pnt-15', pnt:'*leᴬ', tone:'A', cat:'monophthong', zh:'下蛋', en:'to lay (egg)', pbz:'*lɤ¹ᴴ (#71)', reflexes:{'他砂':'liɛ⁵⁵','旧录仙仁':'lie³³'}, noteZh:'与“换”*liᴬ (< PBz *le¹ᴴ) 对立。', noteEn:'Contrasts with “exchange” *liᴬ (< PBz *le¹ᴴ).' },
    { id:'pnt-16', pnt:'*dʑeᶜ', tone:'C', cat:'monophthong', zh:'手', en:'hand', pbz:'*dʑe³ (#46)', reflexes:{'他砂':'tɕiɛ³⁵','坡脚':'tɕie³⁵','碗米坡':'tɕie¹³','仙仁':'tɕe³³'}, noteZh:'前元音前保留龈腭音；仙仁 33 合流 B 与 C，不可单据仙仁定调。', noteEn:'Retains palatal affricate before front vowel; Xianren 33 merges B and C.' },
    { id:'pnt-17', pnt:'*dʑeᴮ', tone:'B', cat:'monophthong', zh:'醉', en:'drunk', pbz:'*dʑɤ² (#67)', reflexes:{'他砂':'tɕiɛ²¹','仙仁':'tɕe³³'}, noteZh:'PBz *dʑe 与 *dʑɤ 在北部合归 PNT *dʑe。', noteEn:'PBz *dʑe and *dʑɤ merge into PNT *dʑe in the North.' },
    { id:'pnt-18', pnt:'*ɕeᴬ', tone:'A', cat:'monophthong', zh:'铁', en:'iron', pbz:'*ɕɤ¹ᴹ (#44)', reflexes:{'拉西峒':'ɕe⁵³','仙仁':'ɕe⁵⁴'} },
    { id:'pnt-19', pnt:'*ȵeᴬ', tone:'A', cat:'monophthong', zh:'笑', en:'to laugh', pbz:'*ȵɤ¹ᴹ (#58)', reflexes:{'仙仁':'ȵe⁵³'}, noteZh:'前元音前保留龈腭鼻音 *ȵ。', noteEn:'Retains palatal nasal *ȵ before front vowel.' },
    { id:'pnt-20', pnt:'*meᶜ', tone:'C', cat:'monophthong', zh:'吹（气）', en:'to blow (with mouth)', pbz:'*miC³ (#60)', reflexes:{'他砂':'miɛ³⁵','坡脚':'mie³⁵','小龙热':'mie³⁵'}, noteZh:'PBz *miC³ 与 *me¹ᴸ（血）在北部合归 *me，故 PNT 不另设 *iC。', noteEn:'PBz *miC³ and *me¹ᴸ (“blood”) merge into PNT *me; no PNT *iC needed.' },
    { id:'pnt-21', pnt:'*meᴬ', tone:'A', cat:'monophthong', zh:'血', en:'blood', pbz:'*me¹ᴸ (#1039)', reflexes:{'他砂':'miɛ⁵⁵','坡脚':'mie⁵³','拉西峒':'mie⁵³'} },
    { id:'pnt-22', pnt:'*zɤᴮ', tone:'B', cat:'monophthong', zh:'鼠', en:'mouse', pbz:'*ɹɤ² (#49)', reflexes:{'他砂':'zɤ²¹'}, noteZh:'PBz *ɹ > PNT *z，与“下雨”*dzɤᴮ (< PBz *zɤ²) 对立。', noteEn:'PBz *ɹ > PNT *z, contrasting with “to rain” *dzɤᴮ (< PBz *zɤ²).' },
    { id:'pnt-23', pnt:'*dzɤᴮ', tone:'B', cat:'monophthong', zh:'下雨（动）', en:'to rain', pbz:'*zɤ² (#83)', reflexes:{'他砂':'tsɤ²¹','小龙热':'dzə²¹ / dze²¹'}, noteZh:'PBz *z > PNT *dz；小龙热名词“雨”tse²¹ 对动词 dzə²¹/dze²¹。', noteEn:'PBz *z > PNT *dz; Xiaolongre noun tse²¹ vs. verb dzə²¹/dze²¹.' },
    { id:'pnt-24', pnt:'*sɤᴮ', tone:'B', cat:'monophthong', zh:'药 / 屎', en:'medicine / feces', pbz:'*sɤ² (#52, #77)', reflexes:{'坡脚':'se²¹','小龙热':'se²¹ / sə²¹'}, noteZh:'两词在 PNT 与 PBz 均合归 *sɤ（仍分两根）。', noteEn:'Both roots merge in *sɤ at both PNT and revised PBz (kept as separate etyma).' },
    { id:'pnt-25', pnt:'*dzɤᴮ', tone:'B', cat:'monophthong', zh:'像', en:'to resemble', pbz:'*dzɯC² (#85)', reflexes:{'他砂':'tsɤ²¹','坡脚':'ta⁵³tse²¹','拉西峒':'ta⁵³tse²¹'}, noteZh:'PBz *ɯC 在齿龈音后并入 PNT *ɤ，PNT 不另设 *ɯC。', noteEn:'PBz *ɯC merges into PNT *ɤ after alveolars; no PNT *ɯC needed.' },
    { id:'pnt-26', pnt:'*tʰeᴬ-pʰɤᴮ', tone:'A', cat:'monophthong', zh:'虫', en:'insect', pbz:'*tɯC¹ᴹ-pʰɤ² (#2011–12)', reflexes:{'他砂':'tʰiɛ⁵⁵pʰɤ²¹','坡脚':'tʰie⁵³pʰe²¹','碗米坡':'tʰie⁵⁵pʰɤe⁵⁵'}, noteZh:'首节 PBz *tɯC > PNT *tʰe。', noteEn:'First syllable PBz *tɯC > PNT *tʰe.' },

    // High front *i, *ɿ & 3-way coronal/palatal contrast
    { id:'pnt-27', pnt:'*tʰiᶜ', tone:'C', cat:'coronal', zh:'绑', en:'to tie up', pbz:'*tʰe³ (#2086)', reflexes:{'拉西峒':'tʰi³⁵','小龙热':'tʰi³⁵'}, noteZh:'原 PBz *ie 八例在北部高化为 PNT *i。', noteEn:'All 8 former PBz *ie roots raise to PNT *i.' },
    { id:'pnt-28', pnt:'*liᴬ', tone:'A', cat:'coronal', zh:'交换', en:'to exchange', pbz:'*le¹ᴴ (#2062)', reflexes:{'他砂':'li⁵⁵','语保龙山':'-li⁵⁵'} },
    { id:'pnt-29', pnt:'*kʰiᴬ', tone:'A', cat:'coronal', zh:'硬', en:'hard', pbz:'*kʰi', reflexes:{'他砂':'kʰɨ⁵³','坡脚':'kʰi⁵³','语保龙山':'kʰɯ⁵³'}, noteZh:'舌根音后 PNT *i 在他砂读 ɨ、龙山读 ɯ、坡脚读 i，在碗米坡/仙仁常与 *ɤ 合流。', noteEn:'Velar PNT *i surfaces as ɨ (Tasha), ɯ (Longshan), i (Pojiao), merging with *ɤ in Baojing.' },
    { id:'pnt-30', pnt:'*ɣiᴬ', tone:'A', cat:'coronal', zh:'张（纸）/ 学（末节）', en:'CLF sheet / learn (final)', pbz:'*ɣe¹ᴴ (新增 14, #2070)', reflexes:{'他砂':'ɣɨ⁵⁵','坡脚':'ɣi⁵³','多谷':'ɣɨ⁴⁴'}, noteZh:'PBz *ɣe¹ᴴ 与 *ɣi⁴（走）在北部合归 PNT *ɣi。', noteEn:'PBz *ɣe¹ᴴ and *ɣi⁴ (“walk”) merge into PNT *ɣi.' },
    { id:'pnt-31', pnt:'*ɣiᶜ', tone:'C', cat:'coronal', zh:'走', en:'to walk', pbz:'*ɣi⁴ (#92)', reflexes:{'坡脚':'ɣi³⁵ ∼ ei³⁵'}, noteZh:'坡脚见 *ɣ 弱化为 ei³⁵。', noteEn:'Pojiao shows *ɣ- lenition to ei³⁵.' },
    { id:'pnt-32', pnt:'*Øiᴮ', tone:'B', cat:'coronal', zh:'看见', en:'to see', pbz:'*ʔi²', reflexes:{'拉西峒':'i-','旧录仙仁':'ʑi-'}, noteZh:'旧 *ʔi² 与 *ʑi⁴（舌头首节）拉西峒均以 i 起首、旧仙仁均作 ʑi，暂归 *Øi。', noteEn:'Laxidong i- vs. older Xianren ʑi- grouped provisionally under PNT *Øi.' },
    { id:'pnt-33', pnt:'*tsʰɿᶜ', tone:'C', cat:'coronal', zh:'灰（末节）', en:'ash (final)', pbz:'*tsʰɿ', reflexes:{'坡脚':'tsʰi³⁵','仙仁':'tsʰɿ³⁵'}, noteZh:'三组对立之一 *TSɿ：龙山与保靖均保持齿龈音（尖/尖）。', noteEn:'*TSɿ of the 3-way contrast: alveolar in both Longshan and Baojing.' },
    { id:'pnt-34', pnt:'*tsʰiᶜ', tone:'C', cat:'coronal', zh:'放屁（末节）', en:'fart (final)', pbz:'*tsʰiC⁴? (新增 23)', reflexes:{'他砂':'-tsʰɿ³⁵','坡脚':'-tsʰi³⁵','仙仁':'-tɕʰi³⁵'}, noteZh:'三组对立之二 *TSi：龙山舌尖化、保靖舌面化（尖/面）；四组交叉计数逆向例外均为 0。', noteEn:'*TSi of the 3-way contrast: Longshan apical vs. Baojing palatal (0 reverse exceptions across 4 pairs).' },
    { id:'pnt-35', pnt:'*tɕʰiᴬ', tone:'A', cat:'coronal', zh:'秤', en:'steelyard', pbz:'*tɕʰi', reflexes:{'坡脚':'tɕʰi⁵³','仙仁':'tɕʰi⁵³'}, noteZh:'三组对立之三 *Tɕi：龙山与保靖均读龈腭音（面/面）。', noteEn:'*Tɕi of the 3-way contrast: palatal in both Longshan and Baojing.' },
    { id:'pnt-36', pnt:'*dziᶜ', tone:'C', cat:'coronal', zh:'哭', en:'to cry', pbz:'*dziC⁴ (#110)', reflexes:{'他砂':'tsɿ³⁵','坡脚':'tsi³⁵','语保龙山':'tsɿ²⁴','碗米坡':'tɕi¹³','仙仁':'tɕi³³'}, noteZh:'PBz *dziC⁴ > PNT *dziᶜ：龙山 tsɿ 对保靖 tɕi，与“猪”*dzɿᴬ 对立。', noteEn:'PBz *dziC⁴ > PNT *dziᶜ: Longshan tsɿ vs. Baojing tɕi, contrasting with “pig” *dzɿᴬ.' },
    { id:'pnt-37', pnt:'*dzɿᴬ', tone:'A', cat:'coronal', zh:'猪', en:'pig', pbz:'*dzɿ¹ᴸ (#115)', reflexes:{'他砂':'tsɿ⁵⁵','坡脚':'tsi⁵³','碗米坡':'tsɿ⁵⁵','仙仁':'tsɿ³³'}, noteZh:'南北及龙山/保靖一律保持齿龈音。', noteEn:'Remains alveolar across Longshan, Wanmipo, and Xianren.' },
    { id:'pnt-38', pnt:'*siᴬ-', tone:'A', cat:'coronal', zh:'衣服（首节）', en:'clothes (1st syll.)', pbz:'*siC¹ᴹ (#1086)', reflexes:{'他砂':'sɿ⁵⁵-','坡脚':'si⁵³-','碗米坡':'ɕi⁵³-','仙仁':'ɕi⁵³-'}, noteZh:'龙山 sɿ/si 对保靖 ɕi，证 PBz *iC 在北部合入 PNT *TSi。', noteEn:'Longshan s- vs. Baojing ɕ- confirms PBz *iC merges into PNT *TSi.' },
    { id:'pnt-39', pnt:'*-dziᴮ', tone:'B', cat:'coronal', zh:'梦（末节）', en:'dream (final)', pbz:'*dziC² (#2016)', reflexes:{'他砂':'-tsɿ²¹','坡脚':'-tsi²¹','碗米坡':'-tɕi¹³'} },

    // High back *ɨ, *u
    { id:'pnt-40', pnt:'*bɨᶜ', tone:'C', cat:'labial_high', zh:'舂', en:'to pound', pbz:'*bu³ (#126)', reflexes:{'他砂':'pɨ³⁵','坡脚':'pu³⁵'}, noteZh:'唇塞音后 PNT *ɨ（< PBz *u）；坡脚并入 u。', noteEn:'Labial-stop PNT *ɨ (< PBz *u); merges into u in Pojiao.' },
    { id:'pnt-41', pnt:'*pʰɨᴬ', tone:'A', cat:'labial_high', zh:'买', en:'to buy', pbz:'*pʰu¹ᴴ (#131)', reflexes:{'他砂':'pʰɨ⁵⁵','坡脚':'pʰu⁵³','小龙热':'pʰɯ⁵⁵'} },
    { id:'pnt-42', pnt:'*pʰɨᶜ', tone:'C', cat:'labial_high', zh:'儿媳', en:'daughter-in-law', pbz:'*pʰu⁴ (#132)', reflexes:{'他砂':'pʰɨ³⁵','坡脚':'pʰu³⁵','语保龙山':'pʰu²⁴','小龙热':'pʰɯ³⁵'}, noteZh:'与“龙”*pʰuᶜ 在他砂（pʰɨ³⁵ 对 pʰu³⁵）与小龙热（pʰɯ³⁵ 对 pʰu³⁵）均构成最小对。', noteEn:'Minimal pair with “dragon” *pʰuᶜ in both Tasha (pʰɨ³⁵ vs. pʰu³⁵) and Xiaolongre (pʰɯ³⁵ vs. pʰu³⁵).' },
    { id:'pnt-43', pnt:'*buᴬ', tone:'A', cat:'labial_high', zh:'船', en:'boat', pbz:'*bo¹ᴸ (#125)', reflexes:{'他砂':'pu⁵³','坡脚':'pu⁵³','小龙热':'pei⁵³'}, noteZh:'PBz *o、*oC、*ɯ 在 PNT 合归 *u。', noteEn:'PBz *o, *oC, and *ɯ merge into PNT *u.' },
    { id:'pnt-44', pnt:'*pʰuᶜ', tone:'C', cat:'labial_high', zh:'龙（辰）', en:'dragon', pbz:'*pʰoC⁴ (#133)', reflexes:{'他砂':'pʰu³⁵','坡脚':'pʰu³⁵','小龙热':'pʰu³⁵'} },
    { id:'pnt-45', pnt:'*buᴬ', tone:'A2', cat:'labial_high', zh:'浸泡', en:'to soak', pbz:'*bɯ¹ᴸ (#154)', reflexes:{'他砂':'pu⁵³ (po²¹)','坡脚':'pu⁵³ (po²¹)'}, noteZh:'PBz *bɯ¹ᴸ > PNT *buᴬ（A2）；未参与他砂 *Pu > Pɨ。', noteEn:'PBz *bɯ¹ᴸ > PNT *buᴬ (A2); did not undergo Tasha *Pu > Pɨ.' },
    { id:'pnt-46', pnt:'*dzuᴬ', tone:'A', cat:'labial_high', zh:'站', en:'to stand', pbz:'*dʑu¹ᴹ (#127)', reflexes:{'坡脚':'tsu⁵³','语保龙山':'tsu⁵⁵'}, noteZh:'后元音前去腭化（*dʑu > *dzu）。', noteEn:'Depalatalizes before back vowel (*dʑu > *dzu).' },
    { id:'pnt-47', pnt:'*tsʰuᴬ', tone:'A2', cat:'labial_high', zh:'装入', en:'to fill, load', pbz:'*tɕu¹ᴸ (#137)', reflexes:{'他砂':'tsʰu⁵³ (po²¹)','坡脚':'tsʰu⁵³ (po²¹)'}, noteZh:'兼涉去腭化与清不送气送气化（*tɕu > *tsʰu）；两地助词 po 均低（A2）。', noteEn:'Shows both depalatalization and aspiration (*tɕu > *tsʰu); A2 in both dictionaries.' },
    { id:'pnt-48', pnt:'*xuᴮ', tone:'B', cat:'labial_high', zh:'喝', en:'to drink', pbz:'*xu²', reflexes:{'他砂':'xu²¹','坡脚':'xu²¹','语保龙山':'ɸu²¹'} },

    // *ɛ (< PBz *ɑj) & Diphthongs
    { id:'pnt-49', pnt:'*kʰɔᴬ-lɛᴬ', tone:'A', cat:'diphthong', zh:'炕、炕架', en:'heated bed, rack', pbz:'—', reflexes:{'他砂':'kʰo⁵⁵lai⁵⁵ / kʰo⁵⁵liɛ⁵⁵','坡脚':'kʰo⁵³lie⁵³','拉西峒':'kʰo⁵³le⁵³'}, noteZh:'他砂同点同调同前字兼记 lai⁵⁵ ∼ liɛ⁵⁵，为 PNT 独立音位 *ɛ 核心证据。', noteEn:'Same-site, same-tone lai⁵⁵ ∼ liɛ⁵⁵ alternation in Tasha; core evidence for independent PNT *ɛ.' },
    { id:'pnt-50', pnt:'*sɿᴮ-lɛᴮ', tone:'B', cat:'diphthong', zh:'兔、卯', en:'rabbit, mǎo', pbz:'—', reflexes:{'他砂':'sɿ²¹liɛ²¹','坡脚':'si²¹lai²¹ / si²¹lie³⁵','拉西峒':'si²¹lai²¹','小龙热':'sɿ²¹le²¹'}, noteZh:'坡脚同点兼记 lai²¹ ∼ lie³⁵。', noteEn:'Within-site lai²¹ ∼ lie³⁵ alternation in Pojiao.' },
    { id:'pnt-51', pnt:'*-tsʰɛᴬ', tone:'A', cat:'diphthong', zh:'木耳（末节）', en:'wood ear mushroom (final)', pbz:'—', reflexes:{'他砂':'pʰã⁵⁵tɕʰiɛ⁵⁵','坡脚':'pʰan³⁵tɕʰie²¹','碗米坡':'pʰa³³mu⁵⁵tsʰai³³'}, noteZh:'化石化关键例：他砂/坡脚在 ie/iɛ 前触发声母腭化（*tsʰ- > tɕʰ-），碗米坡在 ai 前保留 tsʰ-。', noteEn:'Key fossilization evidence: Tasha/Pojiao palatalize *tsʰ- > tɕʰ- before ie/iɛ, whereas Wanmipo preserves tsʰ- before ai.' },
    { id:'pnt-52', pnt:'*-bɛᴮ', tone:'B', cat:'diphthong', zh:'今年（末节）', en:'this year (final)', pbz:'—', reflexes:{'他砂':'lũ²¹pai²¹','坡脚':'nuŋ²¹pai³⁵','保靖':'luŋ²¹pie²¹'} },
    { id:'pnt-53', pnt:'*-bɛᶜ', tone:'C', cat:'diphthong', zh:'附近（末节）', en:'nearby (final)', pbz:'—', reflexes:{'他砂':'ta²¹pi³⁵','坡脚':'ta²¹pai³⁵','仙仁':'tʰa³³pie³⁵','小龙热':'ta²¹pai³⁵'} },
    { id:'pnt-54', pnt:'*pʰɛᶜ', tone:'C', cat:'diphthong', zh:'夜', en:'night', pbz:'*pʰɑj⁴ (#1053)', reflexes:{'他砂':'pʰai⁵³ / pʰɤ⁵⁵','坡脚':'pʰe⁵³ / pʰie³⁵','拉西峒':'pʰai⁵³','仙仁':'pʰɛ³⁵'} },
    { id:'pnt-55', pnt:'*tɕʰɛᴮ', tone:'B', cat:'diphthong', zh:'碗', en:'bowl', pbz:'*tɕʰɑj² (#1054)', reflexes:{'他砂':'tɕʰiɛ²¹','坡脚':'tɕʰie²¹','仙仁':'tsʰɛ³³'} },
    { id:'pnt-56', pnt:'*tɕʰiaᴮ', tone:'B', cat:'diphthong', zh:'拃', en:'handspan', pbz:'—', reflexes:{'他砂':'tɕʰia²¹','坡脚':'tɕʰia²¹','碗米坡':'tɕʰia⁵⁵'}, noteZh:'复元音 *ia 代表例。', noteEn:'Representative of diphthong *ia.' },
    { id:'pnt-57', pnt:'*zuaᴮ', tone:'B', cat:'diphthong', zh:'搓', en:'to rub, twist', pbz:'—', reflexes:{'他砂':'zua²¹','碗米坡':'zua³³','仙仁':'zua³³'}, noteZh:'复元音 *ua 代表例。', noteEn:'Representative of diphthong *ua.' },
    { id:'pnt-58', pnt:'*lauᶜ-', tone:'C', cat:'diphthong', zh:'明天（首节）', en:'tomorrow (1st syll.)', pbz:'—', reflexes:{'他砂':'lau³⁵-','语保龙山':'lau²⁴-','仙仁':'nau³³-'}, noteZh:'复元音 *au 代表例。', noteEn:'Representative of diphthong *au.' },
    { id:'pnt-59', pnt:'*auᶜ', tone:'C', cat:'diphthong', zh:'牛（au 式）', en:'cattle (au variant)', pbz:'*ʔɑw⁴ (#43)', reflexes:{'坡脚':'au³⁵ / wu³⁵','拉西峒':'au³⁵','他砂':'wu³⁵'}, noteZh:'坡脚 p. 398 兼录 au³⁵ 与 wu³⁵，两式并存原因未明。', noteEn:'Pojiao (p. 398) records both au³⁵ and wu³⁵; dual-form origin remains open.' },
    { id:'pnt-60', pnt:'*ɕiauᴬ / *dʑiauᶜ', tone:'A / C', cat:'diphthong', zh:'推 / 踢', en:'to push / kick', pbz:'—', reflexes:{'他砂':'ɕiau⁵⁵ / tɕiau³⁵','坡脚':'ɕiau⁵³ / tɕiau³⁵'}, noteZh:'复元音 *iau 代表例（小龙热“推”ɕo⁵⁵ 孤例）。', noteEn:'Representative of diphthong *iau.' },
    { id:'pnt-61', pnt:'*uaiᴬ', tone:'A', cat:'diphthong', zh:'瘦', en:'thin', pbz:'—', reflexes:{'坡脚':'wai⁵³','语保龙山':'uai⁵⁵','碗米坡':'uai⁵⁵','仙仁':'uɛ⁵⁵'}, noteZh:'复元音 *uai 代表例。', noteEn:'Representative of diphthong *uai.' },
    { id:'pnt-62', pnt:'*biəuᶜ', tone:'C', cat:'diphthong', zh:'女儿', en:'daughter', pbz:'*bi⁴- (#1057)', reflexes:{'他砂':'piou³⁵','坡脚':'piu³⁵','碗米坡':'piɤu¹³','小龙热':'biəu³⁵','仙仁':'pi³³ u³³'}, noteZh:'复元音 *iəu 含合音式：仙仁尚存两节 pi³³ u³³（南部潭溪 bie²¹je²¹）。', noteEn:'Diphthong *iəu includes contraction: Xianren preserves disyllabic pi³³ u³³ (Tanxi bie²¹je²¹).' },

    // Nasal rhymes & syllabic *ŋ̩
    { id:'pnt-63', pnt:'*bã-', tone:'A', cat:'nasal', zh:'老鹰（首节）', en:'eagle (1st syll.)', pbz:'—', reflexes:{'他砂':'pã','坡脚':'pan','语保龙山':'pan','碗米坡':'pã','仙仁':'paŋ'}, noteZh:'鼻韵 *ã 代表例（略声调）。', noteEn:'Representative of nasalized rhyme *ã (tones omitted).' },
    { id:'pnt-64', pnt:'*ɕĩ', tone:'A', cat:'nasal', zh:'绿', en:'green', pbz:'—', reflexes:{'他砂':'ɕĩ','坡脚':'ɕin','碗米坡':'ɕĩ'}, noteZh:'鼻韵 *ĩ 代表例。', noteEn:'Representative of *ĩ.' },
    { id:'pnt-65', pnt:'*Øẽ-', tone:'A', cat:'nasal', zh:'鼻孔（首节）', en:'nostril (1st syll.)', pbz:'—', reflexes:{'他砂':'ẽ','坡脚':'en','语保龙山':'ɘŋ','仙仁':'eŋ'}, noteZh:'鼻韵 *ẽ 代表例。', noteEn:'Representative of *ẽ.' },
    { id:'pnt-66', pnt:'*liã', tone:'A', cat:'nasal', zh:'脾', en:'spleen', pbz:'—', reflexes:{'坡脚':'lian','语保龙山':'lian','碗米坡':'liã','仙仁':'liaŋ'}, noteZh:'鼻韵 *iã 代表例。', noteEn:'Representative of *iã.' },
    { id:'pnt-67', pnt:'*zuã-', tone:'A', cat:'nasal', zh:'水牛（首节）', en:'water buffalo (1st syll.)', pbz:'—', reflexes:{'他砂':'zuã','坡脚':'zuan','语保龙山':'zua','碗米坡':'zuã','仙仁':'zuaŋ'}, noteZh:'鼻韵 *uã 代表例。', noteEn:'Representative of *uã.' },
    { id:'pnt-68', pnt:'*tʰuŋᴬ', tone:'A', cat:'nasal', zh:'蒸', en:'to steam', pbz:'*tuŋ¹ᴹ (#149)', reflexes:{'他砂':'tʰũ⁵³','坡脚':'tʰuŋ⁵³','语保龙山':'tʰuŋ⁵³','仙仁':'tʰɔŋ'}, noteZh:'直接承袭 PBz *uŋ，兼见清不送气送气化 *t > *tʰ。', noteEn:'Direct reflex of PBz *uŋ with voiceless-stop aspiration *t > *tʰ.' },
    { id:'pnt-69', pnt:'*dzuŋᴬ', tone:'A', cat:'nasal', zh:'短', en:'short', pbz:'*dzuŋ¹ᴸ', reflexes:{'他砂':'tsũ','坡脚':'tsuŋ','语保龙山':'tsuŋ','仙仁':'tsɔŋ'} },
    { id:'pnt-70', pnt:'*tʰuŋᶜ', tone:'C', cat:'nasal', zh:'打开', en:'to open', pbz:'*tʰuŋ⁴ (#150)', reflexes:{'他砂':'tʰũ³⁵','坡脚':'tʰuŋ³⁵'} },
    { id:'pnt-71', pnt:'*nuŋᴮ', tone:'B', cat:'nasal', zh:'年', en:'year', pbz:'*ȵuŋ²', reflexes:{'他砂':'lũ²¹','坡脚':'nuŋ²¹'}, noteZh:'PBz *ȵ 在后元音前并入 PNT *n。', noteEn:'PBz *ȵ merges into PNT *n before back vowel.' },
    { id:'pnt-72', pnt:'*zuŋᶜ', tone:'C', cat:'nasal', zh:'啼', en:'to crow', pbz:'*ɹuŋ⁴? (#135)', reflexes:{'拉西峒':'zoŋ³⁵','旧录仙仁':'zõ³⁵','小龙热':'zuŋ³⁵'} },
    { id:'pnt-73', pnt:'*ŋ̩ᶜ-', tone:'C', cat:'nasal', zh:'鼻子（首节）', en:'nose (1st syll.)', pbz:'—', reflexes:{'他砂':'ẽ³⁵','坡脚':'en³⁵','语保龙山':'uŋ²⁴','小龙热':'uŋ³⁵'}, noteZh:'北部各点韵核不一，与“耳朵”（坡脚 uŋ²¹）首节暂拟成音节鼻音 *ŋ̩。', noteEn:'Divergent vowel nuclei across Northern sites; provisionally written syllabic *ŋ̩ (with “ear”).' },

    // A1 / A2 word-tone diagnostic verbs
    { id:'pnt-74', pnt:'*zɿᴬ¹', tone:'A1', cat:'wordtone', zh:'做', en:'to do', pbz:'*dzɿ¹ᴸ (#114)', reflexes:{'他砂':'zɿ⁵⁵ (po⁵⁵, la⁵⁵)','坡脚':'zi⁵³ (po⁵³, la⁵³)'}, noteZh:'PBz 1L 唯一在两地均后接高调助词的例外；坡脚单读 53 隐性保留 A1。', noteEn:'Sole PBz 1L exception taking high particles in both Tasha and Pojiao; Pojiao preserves A1 covertly under citation 53.' },
    { id:'pnt-75', pnt:'*woᴬ¹', tone:'A1', cat:'wordtone', zh:'洗', en:'to wash', pbz:'—', reflexes:{'他砂':'wo⁵⁵ (po⁵⁵)','坡脚':'wo⁵⁵'}, noteZh:'与“背负”wo⁵³ 在明写词干例句中构成最小对（wo⁵⁵ po⁵⁵ 对 wo⁵⁵ po²¹），证助词承担词调对立。', noteEn:'Minimal pair with “carry on back” in sandhi (wo⁵⁵ po⁵⁵ vs. wo⁵⁵ po²¹), showing particle carries lexical contrast.' },
    { id:'pnt-76', pnt:'*woᴬ²', tone:'A2', cat:'wordtone', zh:'背负', en:'to carry on back', pbz:'*ʔo¹ᴹ', reflexes:{'他砂':'wo⁵³ (wo⁵⁵ po²¹)','坡脚':'wo⁵³ (wo⁵³ po²¹)'}, noteZh:'连读时前字可同化为 55，后接低调 po²¹ 稳定表 A2。', noteEn:'Stem can neutralize to 55 in sandhi; following low po²¹ marks A2.' },
    { id:'pnt-77', pnt:'*tʰaᴬ¹', tone:'A1', cat:'wordtone', zh:'接', en:'to receive', pbz:'—', reflexes:{'他砂':'tʰa⁵⁵ (po⁵⁵)','坡脚':'tʰa⁵⁵ (tʰa⁵⁵po⁵⁵ ∼ tʰa⁵³po⁵³)'}, noteZh:'两地单读皆 55 的五个高调动词之一，助词稳定读高（A1）。', noteEn:'One of 5 verbs with citation 55 in both Tasha and Pojiao; takes high particles (A1).' },
    { id:'pnt-78', pnt:'*zaᴬ', tone:'A (分歧)', cat:'wordtone', zh:'飞', en:'to fly', pbz:'—', reflexes:{'他砂':'za⁵⁵ (la²¹)','坡脚':'za⁵³ (za⁵³ la⁵³)'}, noteZh:'他砂—坡脚三项分歧之一：与“扇风”呈互补定位（他砂分单读 55/53、坡脚分助词 la⁵³/la²¹），暂记 PNT A。', noteEn:'Complementary contrast with “fan”: Tasha splits citation (55 vs. 53) while Pojiao splits particle (la⁵³ vs. la²¹); provisionally PNT A.' },
    { id:'pnt-79', pnt:'*suᴬ', tone:'A (分歧)', cat:'wordtone', zh:'吹（风）', en:'to blow (wind)', pbz:'—', reflexes:{'他砂':'su⁵⁵ (la⁵⁵)','坡脚':'su⁵³ (su⁵³ la²¹)'}, noteZh:'他砂—坡脚三项分歧之一（有别于 #60 *miC³“吹气”），暂记 PNT A。', noteEn:'One of 3 Tasha–Pojiao divergences (distinct from #60 *miC³ “blow with mouth”); provisionally PNT A.' },
    { id:'pnt-80', pnt:'*tʰiᴬ', tone:'A (分歧)', cat:'wordtone', zh:'等', en:'to wait', pbz:'*tʰi¹ᴹ', reflexes:{'他砂':'tʰi⁵⁵ (po²¹ ∼ po⁵⁵)','坡脚':'tʰi⁵³ (tʰi⁵³ po²¹)'}, noteZh:'他砂另见 tʰi⁵⁵ po⁵⁵ la⁵⁵ 与 tʰi⁵³ po²¹，后字 la 的影响待控，暂记 PNT A。', noteEn:'Tasha attests both tʰi⁵⁵ po⁵⁵ la⁵⁵ and tʰi⁵³ po²¹; provisionally PNT A.' }
  ];

  // Apply typography normalization for Zhou (2020) IPA ligatures (ǳ/ʥ/ʦ/ʨ → dz/dʑ/ts/tɕ)
  function normProto(s) {
    return String(s ?? '')
      .replaceAll('ǳ', 'dz')
      .replaceAll('ʥ', 'dʑ')
      .replaceAll('ʦ', 'ts')
      .replaceAll('ʨ', 'tɕ');
  }

  function inferRhyme(proto) {
    const s = normProto(proto);
    if (!s || s === '未重建') return 'other';
    if (/ɑj|ai/.test(s)) return '*ɑj';
    if (/ɑw/.test(s)) return '*ɑw';
    if (/uŋ/.test(s)) return '*uŋ';
    if (/oC/.test(s)) return '*oC';
    if (/ɑC/.test(s)) return '*ɑC';
    if (/iC/.test(s)) return '*iC';
    if (/ɯC|ɤC/.test(s)) return '*ɯC';
    if (/o/.test(s)) return '*o';
    if (/ɯ/.test(s)) return '*ɯ';
    if (/u/.test(s)) return '*u';
    if (/ɿ/.test(s)) return '*ɿ';
    if (/i/.test(s)) return '*i';
    if (/ɤ/.test(s)) return '*ɤ';
    if (/e/.test(s)) return '*e';
    if (/æ/.test(s)) return '*æ';
    if (/ɑ/.test(s)) return '*ɑ';
    return 'other';
  }

  // Derived PNT forms for PBz entries not present in PNT-2207 (keeps revStatus unchanged)
  const PBZ_PNT_FALLBACKS = {
    '2': '*daᴬ', '3': '*daᶜ', '29': '*dɔᴮ', '45': '*ɕeᴮ', '47': '*beᴮ',
    '59': '*bɤᴮ', '62': '*xɤᴮ', '87': '*biᴮ', '97': '*miᴮ', '105': '*tɕʰiᶜ',
    '142': '*Øuᴮ', '1013': '*pʰaᴬ', '1014': '*pʰaᶜ-ȵiᴬ', '1023': '*tʰaᶜ',
    '1033': '*kʰɤᴮ', '1042': '*tsʰɤᴬ', '1056': '*pʰiᴬ', '1076': '*tʰiᵀ',
    '1084': '*Øiᴬ?', '1089': '*ȵeᶜ-dɔᴬ', '1095': '*tsʰɿᴬ', '1107': '*suᴬ',
    '1111': '*Øaᴬ-Øuᴬ', '1116': '*suŋᴮ', '1120': '*-guᶜ', '?5': '*tʰuᴬ',
    '?7': '*tʰuŋᴬ', '?8': '*ɣɤᴮ', '?9': '*dzuᶜ',
    '2025–2026': '*siᴮ-tʰe(ᴬ~ᶜ)',
    '2029–2030': '*diᴬ-gaᴮ', '2041–2042': '*kʰuᶜ-luᴬ',
    '2057–2058': '*Øaᴬ-saᴬ', '2111–2112': '*m̩ᴬ-sɤᴬ',
    '2119–2120': '*Øaᴬ-leᴬ'
  };
  const PBZ_NORTH_EXTRA = {
    '8': { '他砂词典': 'ka³⁵' },
    '2025–2026': { 'TS': 'sɿ²¹ tʰiɛ²⁴ / sɿ²¹ tʰiɛ²⁴ kʰɤ²¹' },
    '2041–2042': { '坡脚词典': 'kʰu³⁵lu⁵³lu²¹' },
    '?7': { '坡脚词典': 'tʰuŋ⁵³' }
  };
  const PBZ_DROP_REFLEXES = {
    '65': ['TS'],
    '2025–2026': ['XR']
  };

  // Enrich D.reconstructions in place with 2026 revisions + 46 new cognates (idempotent)
  function applyRevisions(data) {
    if (!data || !Array.isArray(data.reconstructions) || data._pbzRevisionsApplied) return;
    const cleanZhGloss = s => String(s || '')
      .replace(/\s*༴\s*'[^']*'/g, '')
      .replace(/\s*'[^']*'/g, '')
      .replace(/\s+v\.$/i, '（动）')
      .trim();
    const enriched = data.reconstructions.map(r => {
      const no = String(r.no || '');
      const rev = PBZ_REVISIONS[no];
      const origProto = String(r.proto || '');
      const normOrig = normProto(origProto);
      const fallbackPnt = PBZ_PNT_FALLBACKS[no] || '';
      const fallbackExtra = PBZ_NORTH_EXTRA[no] || null;
      const baseZh = cleanZhGloss(r.zh);
      const dropList = [...(rev?.dropReflexes || []), ...(PBZ_DROP_REFLEXES[no] || [])];
      let reflexes = r.reflexes;
      if (dropList.length && reflexes) {
        reflexes = { ...reflexes };
        for (const k of dropList) reflexes[k] = null;
      }
      if (!rev) {
        return {
          ...r,
          reflexes,
          zh: baseZh,
          origProto,
          proto: normOrig || origProto,
          revStatus: 'unchanged',
          pnt: fallbackPnt,
          extraReflexes: fallbackExtra,
          rhymeGroup: inferRhyme(normOrig)
        };
      }
      const nextProto = rev.status === 'withdrawn' ? '' : (rev.proto || normOrig);
      const protoChanged = rev.status === 'withdrawn' || normProto(nextProto) !== normOrig;
      const glossChanged = Boolean(rev.zh && rev.zh !== baseZh);
      return {
        ...r,
        reflexes,
        origProto,
        origZh: baseZh,
        origEn: r.en,
        proto: nextProto,
        zh: rev.zh || baseZh,
        en: rev.en || r.en,
        revStatus: rev.status,
        protoChanged,
        glossChanged,
        reasonZh: rev.reasonZh || '',
        reasonEn: rev.reasonEn || '',
        extraReflexes: rev.extraReflexes || fallbackExtra,
        pnt: rev.pnt || fallbackPnt,
        rhymeGroup: rev.status === 'withdrawn' ? inferRhyme(normOrig) : inferRhyme(nextProto)
      };
    });

    for (const item of PBZ_NEW_COGNATES) {
      enriched.push({
        id: item.id,
        dataset: '2026 新增同源词组',
        source: 'pbz-revision-2026',
        locator: '原始土家语构拟修订（2026）',
        no: item.no,
        zh: item.zh,
        en: item.en,
        proto: item.proto,
        origProto: '',
        revStatus: 'new',
        protoChanged: false,
        glossChanged: false,
        reasonZh: item.noteZh || '2026 年增补南北同源词组。',
        reasonEn: item.noteEn || 'Newly established Northern–Southern cognate set (2026).',
        reflexes: item.reflexes,
        pnt: item.pnt || '',
        rhymeGroup: item.rhyme || inferRhyme(item.proto),
        versions: [],
        conflicts: []
      });
    }

    data.reconstructions = enriched;
    data._pbzRevisionsApplied = true;
    if (typeof R === 'object' && R) {
      for (const item of enriched) R[item.id] = item;
    }
  }

  // Verified Sino-Tibetan external comparisons (Tibetic, Gyalrongic, Lolo-Burmese)
  // Consolidated from Bizic Historical Phonology (Tables 2, 3, 5, 6, 7, 8, 9 & Appendices A–C).
  const ST_COMPARISONS = {
    // --- Table A / §3.1: Low vowels & dorsal-coda rhymes (Group I) ---
    '1018': { status: 'I', sec: '§3.1', wt: '’thag (btags)', gy: '*taq (茶堡 taʁ)', noteZh: '舌尖塞音相合；Zbu 有 tɐ̂χ / tə́χ 两读。藏文现在时词干 ’thag 本身即为 -ag 韵。', noteEn: 'Dental stops match; Zbu attests tɐ̂χ / tə́χ. WT present stem ’thag already shows -ag.' },
    '1009': { status: 'I', sec: '§3.1', wt: 'nag-po', gy: '*ɲaq (茶堡 ɲaʁ)', plb: '*naʔ²', noteZh: 'PBz 开韵 *ɑ 规则对应藏文 -ag、嘉绒 *-aq、PLB *-aʔ；参 Zbu kə-ɲɐ̂χ、卓克基 kə-nɐ̄k。', noteEn: 'PBz *ɑ regularly matches WT -ag, Gyalrongic *-aq, and PLB *-aʔ; cf. Zbu kə-ɲɐ̂χ, Cogtse kə-nɐ̄k.' },
    '15':   { status: 'I', sec: '§3.1', wt: 'ldag-pa', noteZh: 'PBz *l- 对应藏文复声母 ld-；开韵 *ɑ 对应藏文 -ag。', noteEn: 'PBz *l- corresponds to WT cluster ld-; open *ɑ matches WT -ag.' },
    '18':   { status: 'I', sec: '§3.1', wt: 'mag-pa', gy: '卓克基 tə-nmak', noteZh: '下都 mo²¹ ŋɨ²¹；茶堡 tɤ-nmaʁ 语义转为“丈夫”。', noteEn: 'Xiadu mo²¹ ŋɨ²¹; Japhug tɤ-nmaʁ shifted to “husband”.' },
    '1006': { status: 'I', sec: '§3.1', gy: '茶堡 kɯ-jaʁ', noteZh: 'Zbu 读 -ɐχ（指向 *-aq）；下都 4 调；*l- 对 j- 尚待旁证。与“手”同嘉绒词干但 PBz 元音保持 *ɑ。', noteEn: 'Zbu -ɐχ points to *-aq; Xiadu tone 4; *l- : j- awaits parallels. Shares Gyalrong stem with “hand” yet keeps PBz *ɑ.' },
    '7':    { status: 'I', sec: '§3.1', gy: '茶堡 kɤ-rɤtɕaʁ', noteZh: '卓克基 -ak，Zbu -ɐχ（又读 -əχ）。', noteEn: 'Cogtse -ak, Zbu -ɐχ (variant -əχ).' },

    // --- Table A / §3.2: High unrounded vowels (*i, *ɿ) & open *-a (Group I) ---
    '100':       { status: 'I', sec: '§3.2', wt: 'lnga', gy: '茶堡 kɯmŋu', plb: '*ŋa²', noteZh: '开音节低元音 *-a 规则高化为 PBz *i；与未高化的“我”*ŋɑ¹ᴹ、“割”*ŋɑ¹ᴸ 相对。', noteEn: 'Open *-a regularly raises to PBz *i; contrasts with unraised “me” *ŋɑ¹ᴹ and “cut” *ŋɑ¹ᴸ.' },
    '2027–2028': { status: 'I', sec: '§3.2', wt: 'nya', plb: '*ŋa²', noteZh: '仅次节 *-ŋi² 同源；首节 *sɿ¹ᴹ- 在藏文 nya 与 PLB *ŋa² 中均无对应（表 A 列排除项）。', noteEn: 'Cognate in 2nd syllable *-ŋi² only; 1st syllable *sɿ¹ᴹ- has no match in WT nya or PLB *ŋa².' },
    '1065':      { status: 'I', sec: '§3.2', wt: 'kha-ba', plb: '*kha²', noteZh: '舌根塞音声母后开韵 *-a 高化为 PBz *i。', noteEn: 'Open *-a raises to PBz *i after velar stop onset.' },
    '99':        { status: 'I', sec: '§3.2', wt: 'rnya', plb: '*ŋʔa² (借)', noteZh: '藏文 rnya 义为借还物品；PBz 开韵 *-a 高化为 *i。', noteEn: 'WT rnya “borrow objects”; open *-a raises to PBz *i.' },
    '121':       { status: 'I', sec: '§3.2', wt: 'sha', gy: '茶堡 ɕa', plb: '*ša²', noteZh: '与同声母“盐”*si¹ᴴ 保持 *ɿ / *i 对立；茶堡 ɕa“生肉”疑借自藏语。', noteEn: 'Maintains *ɿ vs. *i contrast with “salt” *si¹ᴴ after *s-; Japhug ɕa “raw meat” may be a Tibetan loan.' },
    '116':       { status: 'I', sec: '§3.2', plb: '*tsa¹', noteZh: 'PLB 1 调（有别于“肉”PLB 2 调），开韵 *-a 高化为 PBz *ɿ。', noteEn: 'PLB tone 1 (unlike “meat” tone 2); open *-a raises to PBz *ɿ.' },
    '1073':      { status: 'I', sec: '§3.2', wt: 'tshwa', gy: '茶堡 tsʰa', noteZh: '依 2026 修订订正为 *si¹ᴴ；Burling *tsha² 仅见于原始缅语支。', noteEn: 'Corrected to *si¹ᴴ in 2026 revision; Burling *tsha² is Proto-Burmish only.' },

    // --- Table A / §§3.1, 3.2, 3.4: Partial matches (Group II) ---
    '46':  { status: 'II', sec: '§3.1, §3.4', wt: 'lag', gy: '*ljaq (茶堡 tɯ-jaʁ)', plb: '*laʔ¹', noteZh: '藏、嘉绒、缅彝均属 *-aK 类，但 PBz 作中前元音 *dʑe³（可能为伴随前化的部分升高，为 *-aK → *ɑ 规律的唯一例外）。', noteEn: 'WT, Gyalrongic, and PLB all show *-aK, whereas PBz has mid-front *dʑe³ (sole exception to *-aK → *ɑ).' },
    '22':  { status: 'II', sec: '§3.1', wt: 'gshog-pa (将来 gshag)', noteZh: '藏文现在时词干为 -og（将来时 gshag 呈 -ag 韵），按现在时标准列为部分不合。', noteEn: 'WT present stem has -og (future gshag shows -ag); placed in Group II under the present-stem rule.' },
    '19':  { status: 'II', sec: '§3.2, §3.4', wt: 'nga', gy: '卓克基 ŋā', plb: '*ŋa¹ᵃ', noteZh: '宾格 *ŋɑ¹ᴹ（主格 *ŋɑ⁴）未参与开韵高化，可能源于带滑音异形 *-aj（参景颇 ŋai³³）；与同声母高化的“五、鱼、借出”相对。', noteEn: 'Object *ŋɑ¹ᴹ (subject *ŋɑ⁴) failed to raise, possibly from a diphthongal variant *-aj (cf. Jingpho ŋai³³); contrasts with raised “five, fish, lend”.' },
    '111': { status: 'II', sec: '§3.2, §3.4', plb: '*kla²', noteZh: '由原 *lie⁴ 改记 *le⁴；对应 PLB 开韵 *-a 但呈中元音 *e，属部分升高。', noteEn: 'Revised from *lie⁴ to *le⁴; reflects partial raising to mid *e beside open PLB *-a.' },
    '20':  { status: 'II', sec: '§3.2, §3.4', wt: 'rnga-ba', noteZh: '开韵 *-a 未高化而保留低元音 *ŋɑ¹ᴸ，原因尚待考（义都 ŋe⁵³、达木 ŋaː-ra 亦将其与“五、鱼”分开）。', noteEn: 'Unraised low vowel *ŋɑ¹ᴸ beside open WT *-a remains unexplained (Yidu ŋe⁵³ and Damu ŋaː-ra also separate it from “five, fish”).' },

    // --- Table A / §3.1: Excluded lookalikes (Group III) ---
    '25':     { status: 'III', sec: '§3.1', wt: 'yag-po', noteZh: '曾有比较将其与藏文 yag-po 相联，但 *tsʰ- 对 y- 缺乏平行对应，判为不同源（附录 A 表 A 第三类）。', noteEn: 'Excluded comparison with WT yag-po: no parallel for *tsʰ- : y- (Appendix A, Table A, Group III).' },
    '115':    { status: 'III', sec: '§3.1, §3.2', wt: 'phag', gy: '茶堡 paʁ', noteZh: '土家语塞擦音声母 *dz- 与藏文 phag、茶堡 paʁ 的唇音声母无法相合，判为不同源。', noteEn: 'Excluded: Bizic affricate *dz- cannot be reconciled with labial initial of WT phag / Japhug paʁ.' },
    '1053':   { status: 'III', sec: '§3.1, §3.4', wt: 'zhag', gy: '*rə-ljaq (茶堡 tɤ-rʑaʁ)', noteZh: '唇音声母 *pʰ- 及韵母 *ɑj（旧 *ɤ）与藏文 zhag、PGR *rə-ljaq 均无旁例，判为不同源。', noteEn: 'Excluded: labial *pʰ- and rhyme *ɑj (formerly *ɤ) lack parallels with WT zhag / PGR *rə-ljaq.' },
    '4':      { status: 'III', sec: '§3.1', wt: '’thig-pa', gy: '卓克基 nthɐ̄k (茶堡 tɯ-ntɕʰaʁ)', noteZh: '土家语动词与藏文、嘉绒语名词的声母及韵母对应均无旁例，判为不同源。', noteEn: 'Excluded: unparallelled onset/rhyme beside WT ’thig-pa and Gyalrong nouns.' },
    '新增 45': { status: 'III', sec: '§3.1, App. C', wt: 'thag-pa', noteZh: '土家语“绳”实为复合词，末节 -la/-lo 源于“路”*lɑ¹ᴹ，首节与“纱”*sɿ⁴ 或“藤”相联，不具与藏文 thag-pa 同源所预期的 *ɑ，判为不同源。', noteEn: 'Excluded: Bizic “rope” is a compound with final “road” *lɑ¹ᴹ and initial *sɿ⁴ (“yarn”) / Northern “vine”, lacking *ɑ expected for WT thag-pa.' },

    // --- Table B / §4.1: PBz *ɤ series (Group I) ---
    '72':        { status: 'I', sec: '§4.1', gy: '茶堡 tɯ-mɯ', plb: '*mo²ᶜ', noteZh: '茶堡 mɯ 义为“天气、雨”；干木鸟与 gSar-rdzong 均作 -ɯ（PGR *-ɯ），规则对应 PBz *ɤ 及 PLB *-o。', noteEn: 'Japhug mɯ “weather, rain” (PGR *-ɯ); regularly matches PBz *ɤ and PLB *-o.' },
    '1047':      { status: 'I', sec: '§4.1', gy: '茶堡 tɤ-kʰɯ / ta-kʰu', plb: '*kho² (Lama *kəw²)', noteZh: '茶堡 gSar-rdzong 作 -u（PGR *-u），在 PBz 中与 *-ɯ 合流为 *ɤ；北部首节对应缅语末节。', noteEn: 'Japhug gSar-rdzong -u (PGR *-u) merges with *-ɯ into PBz *ɤ; Northern 1st syllable matches Burmese final.' },
    '61':        { status: 'I', sec: '§4.1', wt: 'rku-ba', gy: '茶堡 kɤ-mɯrkɯ', plb: '*kho² (Lama *kəw²)', noteZh: 'PGR *-ɯ 与 PLB *-o 规则对应 PBz *ɤ（第 62 号 *xɤᵀ 属异读不另计）；*ɣ- 对 rk- 尚待旁证。', noteEn: 'Regularly matches PGR *-ɯ and PLB *-o (entry #62 *xɤᵀ is an alternate reading); *ɣ- : rk- tentative.' },
    '2011–2012': { status: 'I', sec: '§4.1', plb: '*po²', noteZh: '比较末节 *-pʰɤ²（除去首节 *tɯC¹ᴹ），韵母规则对应 PLB *-o，唯送气有别。', noteEn: 'Compares 2nd syllable *-pʰɤ² (excluding *tɯC¹ᴹ); matches PLB *-o, differing in aspiration.' },
    '1048':      { status: 'I', sec: '§4.1', wt: 'rwa', gy: '茶堡 ta-ʁrɯ / ta-ʁru', plb: '*khyo¹ᵇ', noteZh: '在茶堡语（PGR *-u）中与“烟”同归第一类；在 PLB 中带介音 *-yo（表 B 另列第二类）。', noteEn: 'Aligns with “smoke” in Japhug (PGR *-u, Group I); PLB shows medial *-yo (Group II).' },
    '49':        { status: 'I', sec: '§4.1, §4.2', gy: '茶堡 βʑɯ', noteZh: '干木鸟与 gSar-rdzong 均作 -ɯ，对应 PBz *ɤ；声母 *ɹ- 对 βʑ- 尚存疑。', noteEn: 'Japhug -ɯ matches PBz *ɤ; onset correspondence *ɹ- : βʑ- remains uncertain.' },

    // --- Table B / §4.1: Partial match & Excluded (Group II & III) ---
    '131':     { status: 'II', sec: '§4.1', plb: '*pho² (价)', noteZh: '同为送气唇音 *pʰ-，但 PBz 元音作 *u 而非 *ɤ，为 PLB *-o → PBz *ɤ 的唯一例外。', noteEn: 'Shares aspirated *pʰ-, but PBz has *u rather than *ɤ (sole exception to PLB *-o → PBz *ɤ).' },
    '42':      { status: 'III', sec: '§4.1', plb: '*po² (背负)', noteZh: 'PBz“背”*ʔɑC¹ᴹ 为喉塞声母且带韵尾，与 PLB *po² 不同源（PLB *po² 更近南部“扛、挑”）。', noteEn: 'Excluded: *ʔɑC¹ᴹ has glottal onset and coda; PLB *po² aligns instead with Southern “carry on shoulder/pole”.' },
    '110':     { status: 'III', sec: '§4.1', plb: '*ŋo¹ᵃ (啜泣)', noteZh: '声母与带尾韵 *iC 均与 PLB *ŋo¹ᵃ 不合，判为不同源。', noteEn: 'Excluded: neither onset nor closed rhyme *iC matches PLB *ŋo¹ᵃ “sob”.' },
    '1046':    { status: 'III', sec: '§4.1', gy: '茶堡 ɣzɯ', plb: '*myok¹', noteZh: '声母既无 PLB *myok¹ 也无茶堡 ɣzɯ 旁证，判为不同源；早期汉语借词仍待考虑。', noteEn: 'Excluded: onset lacks parallels with PLB *myok¹ or Japhug ɣzɯ; early Chinese loan remains possible.' },
    '新增 21': { status: 'III', sec: '§4.1', wt: 'rnag', gy: '茶堡 tɤ-spɯ', plb: '*pyiŋ¹ᵃ', noteZh: '声母与韵尾均缺旁例，判为不同源（藏文 rnag 仅列作同义参照）。', noteEn: 'Excluded: lacks onset or coda parallels (WT rnag cited for gloss comparison only).' },

    // --- Table 7 / §4.2 & Table 8 / §4.3: Mid vowels (*ɤ / *e) ---
    '1034':      { status: 'I', sec: '§4.2', wt: 'bzhi', gy: '茶堡 kɯ-βde', plb: '*ʔ-ləy² / *b-ləy² (Lama)', noteZh: '舌冠声母后藏文 -i、茶堡 -e、PLB *-əy 均合流入 PBz *ɤ；喜德彝语 l̩³³ 亦与“孙子”同音。', noteEn: 'WT -i, Japhug -e, and PLB *-əy merge into PBz *ɤ after coronals; Xide Yi l̩³³ shares the same homophony with “grandchild”.' },
    '1035':      { status: 'I', sec: '§4.2', gy: '茶堡 qa-le', noteZh: '茶堡前元音 -e 在 *ɹ- 后亦合流入 PBz *ɤ（Zbu 反映不规则）。', noteEn: 'Japhug front vowel -e merges into PBz *ɤ after *ɹ- (irregular in Zbu).' },
    '53':        { status: 'I', sec: '§4.2', wt: '’chi (过去 shi)', gy: '茶堡 kɤ-si', plb: '*səy¹ (Lama)', noteZh: '舌冠声母后藏文 -i、茶堡 -i 与 PLB *-əy（Burling *šei¹ᵃ）均规则合流入 PBz *ɤ。', noteEn: 'WT -i, Japhug -i, and PLB *-əy (Burling *šei¹ᵃ) regularly merge into PBz *ɤ after coronals.' },
    '54':        { status: 'I', sec: '§4.2', gy: '茶堡 tɯ-ci', noteZh: '舌冠声母后茶堡高前元音 -i 合流入 PBz *ɤ。', noteEn: 'Japhug high front -i merges into PBz *ɤ after a coronal initial.' },
    '2085–2086': { status: 'II', sec: '§4.2', gy: '茶堡 kɤ-tsʰi (暂比)', noteZh: '存疑比较：茶堡声母有别，且 Somang ka-tsʰik“绑紧”提示早先可能来自带尾韵 *-ik。', noteEn: 'Tentative: Japhug initial differs, and Somang ka-tsʰik “tie tightly” points to an earlier checked rhyme *-ik.' },
    '79':        { status: 'II', sec: '§4.2', gy: '茶堡 tɯ-ɕtɯ (暂比)', noteZh: '存疑比较：与“绑”*tʰe³ 在 *tʰ- 后构成 *e/*ɤ 对照，但茶堡声母不同。', noteEn: 'Tentative: contrasts with “tie” *tʰe³ after *tʰ-, though Japhug initials differ.' },
    '48':        { status: 'I', sec: '§4.3', gy: '茶堡 pʰɯt', noteZh: '与“包”*pʰɤ¹ᴴ（茶堡 mpʰɯr）在 PBz 中构成 *pʰ- 后最小对；茶堡二词韵腹同为 ɯ，差在韵尾 -t 对 -r 及前置辅音。', noteEn: 'Minimal pair with “wrap” *pʰɤ¹ᴴ (Japhug mpʰɯr); both Japhug stems share nucleus ɯ, differing in coda (-t vs. -r) and preinitial.' },
    '74':        { status: 'I', sec: '§4.3', gy: '茶堡 mpʰɯr', noteZh: '与“拔”*pʰe¹ᴴ（茶堡 pʰɯt）构成唇音后 *e/*ɤ 最小对立。', noteEn: 'Forms a labial *e/*ɤ minimal pair with “pluck” *pʰe¹ᴴ (Japhug pʰɯt).' },
    '60':        { status: 'I', sec: '§4.3', gy: '茶堡 kɤ-ɣɤmɯt', noteZh: '茶堡同具唇音与 -ɯt 韵，但在 PBz 中保留带尾闭韵 *miC³，说明不能仅由 -t 韵尾导出开韵 *e。', noteEn: 'Also a labial -ɯt verb in Japhug, yet retains closed *miC³ in PBz, ruling out a simple -t → *e fronting rule.' },
    '52':        { status: 'III', sec: '§4.2, §4.3', plb: '*chei² (Burling, 存疑)', noteZh: 'PBz *sɤ² 与 Burling *chei² 声母对应未明，暂不列入确证同源。', noteEn: 'Onset relationship between PBz *sɤ² and Burling *chei² remains obscure.' },
    '77':        { status: 'III', sec: '§4.3', wt: 'skyag-pa (排除)', noteZh: '按第 3.1 节规律，藏文 -ag 预期对应 PBz *ɑ 而非 *ɤ，故不采纳与藏文 skyag-pa 同源之说。', noteEn: 'Excluded: WT -ag predicts PBz *ɑ rather than *ɤ under §3.1.' },

    // --- Table 9 / §5: Supplementary verified double-branch cognates ---
    '96':        { status: 'I', sec: '§5 表 9', wt: 'me (古藏 mye)', gy: '茶堡 smi', plb: '*s/ʔ-mey²', noteZh: '唇音声母后茶堡 -i 与 PLB *-əy 保持高前元音 PBz *i（与舌冠声母后合流入 *ɤ 的“四、死、水”形成声母条件分流）。', noteEn: 'After a labial initial, Japhug -i and PLB *-əy yield PBz *i (splitting cleanly from coronal roots “four, die, water” → *ɤ).' },
    '1050':      { status: 'I', sec: '§5 表 9', wt: 'gnyis', gy: '茶堡 ʁnɯz', plb: '*ni² ~ *ʔ-nit', noteZh: '舌冠/硬腭鼻音声母前元音韵在 PBz 中合流入 *ɤ。', noteEn: 'Coronal/palatal-nasal front rhyme merges into PBz *ɤ.' },
    '1028':      { status: 'I', sec: '§5 表 9', wt: 'gsum', gy: '茶堡 χsɯm', plb: '*sum²', noteZh: '鼻音尾 *-um 对应 PBz 闭韵 *ɑC。', noteEn: 'Nasal-final *-um corresponds to PBz closed rhyme *ɑC.' },
    '1121':      { status: 'I', sec: '§5 表 9', wt: 'drug', gy: '茶堡 kɯtʂɤɣ', plb: '*d-kruk', noteZh: '带舌根塞尾高后圆唇韵对应 PBz *ɯ。', noteEn: 'Dorsal-checked high back rhyme corresponds to PBz *ɯ.' },
    '1091':      { status: 'I', sec: '§5 表 9', wt: 'shig', gy: '茶堡 zrɯɣ', noteZh: 'Zhou（2020）原英译 flea；高前闭韵对应 PBz *ɿ。', noteEn: 'Glossed “flea” in Zhou (2020); high front checked rhyme corresponds to PBz *ɿ.' },
    '1094':      { status: 'I', sec: '§5 表 9', wt: 'so (< *swa)', gy: '茶堡 tɯ-ɕɣa', plb: '*swa²', noteZh: '依 2026 修订由 *i 改归 *ɿ；开韵低元音/介音韵高化为 PBz *ɿ。', noteEn: 'Reclassified from *i to *ɿ in 2026; open low/glide rhyme raises to PBz *ɿ.' },
    '17':        { status: 'I', sec: '§5 表 9, App. C', wt: 'lam', plb: '*lam¹', noteZh: '鼻音尾 *-am 亦汇入 PBz *ɑ；茶堡 tʂu 不同源。细长物末节（腰带、肠子、绳）多源于此根。', noteEn: 'Nasal-final *-am also merges into PBz *ɑ (Japhug tʂu unrelated); grammaticalized as final morpheme in elongated-object nouns.' },
    '2065–2066': { status: 'I', sec: '§5 表 9', gy: '茶堡 kɤ-jmɯt', noteZh: '比较末节 *-mɑ²；茶堡闭韵 -ɯt 在 PBz 分流至 *pʰe¹ᴴ（拔）、*miC³（吹）、*-mɑ²（忘）。藏文 brjed-pa 不同源。', noteEn: 'Compares 2nd syllable *-mɑ²; Japhug -ɯt scatters across PBz *pʰe¹ᴴ (“pluck”), *miC³ (“blow”), *-mɑ² (“forget”). WT brjed-pa unrelated.' },
    '2043–2044': { status: 'I', sec: '§5 表 9', gy: '茶堡 ɕɤɣ', plb: '*C-sik', noteZh: '比较末节 *-siC⁴（藏文 gsar 不同源）。', noteEn: 'Compares 2nd syllable *-siC⁴ (WT gsar unrelated).' },
    '36':        { status: 'I', sec: '§5 表 9', wt: 'dngul', plb: '*C-ŋwe¹', noteZh: '茶堡 rŋɯl 疑借自藏语故不计入独立嘉绒语证据。', noteEn: 'Japhug rŋɯl omitted as a possible Tibetan loan.' },
    '2087–2088': { status: 'I', sec: '§5 表 9, App. C', plb: '*ʔ-l(y)a¹', noteZh: '比较末节 *-læ⁴（与“路”*lɑ¹ᴹ 分属不同词根）。', noteEn: 'Compares 2nd syllable *-læ⁴ (distinct from “road” *lɑ¹ᴹ).' },
    '1041':      { status: 'I', sec: '§5 表 9', wt: 'nyi-ma', gy: '茶堡 sŋi', noteZh: '2026 修订由 *ȵ[e/ɤ]¹ᴹ 统一为 *ȵɤ¹ᴹ；硬腭鼻音后藏文 -i、茶堡 -i 规则合流入 PBz *ɤ。', noteEn: 'Unified from *ȵ[e/ɤ]¹ᴹ to *ȵɤ¹ᴹ in 2026; WT -i and Japhug -i regularly merge into PBz *ɤ after palatal nasal.' }
  };

  return { PBZ_REVISIONS, PBZ_NEW_COGNATES, PNT_LEXICON, ST_COMPARISONS, applyRevisions, normProto, inferRhyme };
})();

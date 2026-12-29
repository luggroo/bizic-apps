'use strict';
// This page is loaded independently of the full dictionary and grammar readers.
window.LanguageAtlas = (() => {
  const { lines, districts, waterways } = knowledgeMap;
  // Loaded with this reader. Leave quotations, book titles and map labels in the original.
  Object.assign(UI_TRANSLATIONS, {
    土家语分布: 'Tujia dialects',
    土家语分布图: 'Tujia dialect map',
    方言选择: 'Select a dialect',
    放大地图: 'Zoom in',
    缩小地图: 'Zoom out',
    还原全图: 'Reset map',
    全部方言: 'All dialects',
    图注: 'Key',
    地图说明: 'Map key and sources',
    阅读栏目: 'Language reference sections',
    预览历史比较: 'Preview historical comparison',
    预览参考语法: 'Preview grammar',
    预览记音对应: 'Preview transliteration',
    打开完整历史比较: 'Open historical comparison',
    打开完整参考语法: 'Open reference grammar',
    打开完整记音对应: 'Open transliteration guide',
    查看完整历史比较: 'Full historical comparison',
    查看完整参考语法: 'Full reference grammar',
    查看完整记音对应: 'Full transliteration guide',
    选择比较词: 'Select a word',
    调查点: 'Locality',
    读音: 'Reading',
    北部方言对照: 'Northern dialects',
    '其余 {n} 个调查点': 'Show more ({n})',
    '方言区依《原始贝锦语》图 1-2、1-4、1-5 和乡镇界概绘。福石话越过龙山、保靖县界，分布到保靖普戎和比耳北部。羽化色块表示大致范围。赭红色标出本站收录的方言点，灰褐色标出普通地名。地图上南部合标为潭溪，比较表分列下都、下且己和婆罗寨。':
      'Dialect areas follow figures 1-2, 1-4 and 1-5 in Proto-Bizic and township boundaries. Husi extends across the Longshan–Baojing county line into Purong and northern Bier. Shading shows approximate ranges. Red labels identify documented localities and gray labels other places. Tanxi represents Xiadu, Xiaqieji and Poluozhai, listed separately in the comparison table.',
    福石方言: 'Husi',
    沙沙方言: 'Sasa',
    厦方言: 'Xia',
    '龙山、永顺、古丈部分地区及保靖普戎、比耳北部': 'Parts of Longshan, Yongshun and Guzhang, plus Purong and northern Bier in Baojing',
    '保靖碗米坡、比耳南部等地': 'Wanmipo, southern Bier and nearby areas in Baojing',
    '保靖仙仁、涂乍等地': 'Xianren, Tuzha and nearby areas in Baojing',
    '泸溪县潭溪镇，武水两岸': 'Both banks of the Wushui in Tanxi, Luxi',
    '北部 龙山语法': 'N · Longshan grammar',
    '北部 保靖厦语法': 'N · Baojing Xia grammar',
    '南部 泸溪语法': 'S · Luxi grammar',
    打开碗米坡语料: 'Open Wanmipo examples',
    碗米坡话: 'Wanmipo',
    碗米坡话例句: 'Wanmipo examples',
    '查看全部 {n} 条例句 →': 'All {n} examples →',
    选择语法主题: 'Select a grammar topic',
    仙仁话的人称代词: 'Xianren pronouns',
    记音与资料: 'Transliteration and sources',
    调值对照: 'Tones',
    网站词条来源: 'Dictionary sources',
    历史构拟来源: 'Reconstruction sources',
    选择南北部: 'Select a branch',
    主要采录地与词条出处: 'Field sites and dictionary sources',
    '坡脚、碗米坡、仙仁等地': 'Pojiao, Wanmipo, Xianren and other sites',
    其他词表及转引资料: 'Other word lists and secondary sources',
    其他构拟版本: 'Other reconstructions',
    下都单字调: 'Citation tones in Xiadu',
    叶氏调尾与各地调值: 'Ye tone letters and values',
    单字调: 'Citation tone',
    实际读音: 'Realization',
    调形: 'Contour',
    高平: 'High level',
    中平: 'Mid level',
    上升: 'Rising',
    低降: 'Low falling',
    低升: 'Low rising',
    碗米坡的单字调与连读调: 'Wanmipo tones in isolation and in context',
    叶氏调尾与各地记录的调值: 'Ye tone letters and recorded values by locality',
  });
  // Verbatim comparison readings from Proto-Bizic Gloss, plus Zhou (2020), table 3-13.
  const words = {
      一: [
        '*næ⁴',
        { TS: 'la²⁴', FX: 'la³⁵ bu⁵³', XR: 'na⁵⁴ pu³³-⁵⁵', XL: 'la³⁵', CB: 'la²¹', CJ: null },
      ],
      我: ['*ŋɑ¹ᴹ', { TS: 'ŋa²⁴', FX: 'ŋa³⁵（主格）', XR: 'ŋa³³', XL: 'ŋa³⁵', CB: 'ŋo³³', CJ: null }],
      手: [
        '*ʥe³',
        { TS: 'ʨiɛ²⁴', FX: 'ʨe³⁵', XR: 'ʨe³⁵', XL: 'ʨe³⁵', CB: 'a³⁵ ʥie⁵⁵', CJ: 'ʔa³⁵ ʨe⁵³' },
      ],
      火: ['*mi¹ᴴ', { TS: 'mi⁵¹', FX: 'mi⁵⁵', XR: 'mi⁵⁴', XL: 'mi⁵⁵', CB: 'mi⁵⁵', CJ: null }],
      血: [
        '*m[e/eC]¹ᴸ',
        {
          TS: 'miɛ⁵¹',
          FX: 'mie⁵³',
          XR: 'miɛ⁵⁴ miɛ³³-³¹',
          XL: 'mie⁵³',
          CB: 'mi²¹ mi²¹',
          CJ: 'mie²¹ mie²¹',
        },
      ],
      黑: [
        '*nɑ⁴',
        { TS: 'lã²⁴ ka⁵⁵', FX: 'lan³⁵ ka²¹', XR: 'nõ³⁵ ka³³', XL: 'lã³⁵ ka⁵³', CB: 'lo²¹', CJ: 'lo²¹' },
      ],
      小: ['*sɑ¹ᴹ', { TS: 'suã⁵¹', FX: 'suan⁵³', XR: 'so⁵⁴', XL: 'suã⁵³', CB: 'sa³³', CJ: null }],
      哭: ['*ǳiC⁴', { TS: 'ʦɿ²⁴', FX: 'ʦi³⁵', XR: 'ʨi³³', XL: 'ʥi³⁵', CB: 'ʥi²¹ ', CJ: null }],
      笑: ['*ȵ[e/ɤ]¹ᴹ', { TS: 'ȵiɛ⁵¹', FX: 'ȵie⁵³', XR: 'ȵie⁵⁴', XL: 'ȵe⁵³', CB: 'ȵie³³', CJ: null }],
      八: ['', { TS: 'je²¹', FX: 'ie²¹', XL: 'je²¹', XR: 'ʑe²¹', WM: 'ɣɤe⁵⁵' }],
      鬼: ['', { TS: 'a⁵⁵ je²¹', FX: 'a⁵⁵ ze²¹', XL: 'a⁵⁵ je²¹', XR: 'a³³ ʨe⁵⁵', WM: 'a⁵⁵ ʑie⁵⁵' }],
    },
    grammar = {
      北部: [
        {
          topic: '基本语序',
          title: '主语、宾语与动词的位置',
          paragraph: '通常的语序是“主语—宾语—动词”。下例中，“我”是主语，“土”是宾语，“挖”放在宾语之后。',
          ipa: ['ŋa²⁴', 'li⁵¹', 'ka⁵¹'],
          gloss: ['我', '土', '挖'],
          spelling: ['ngaf', 'liv', 'gav'],
          translation: '我在挖土。',
          ref: 'Brassett 等（2006），第75页，例16。',
          anchor: 'north-19-1',
        },
        {
          topic: '名词关系',
          title: '名词的语序与关系词',
          paragraph: '土家语通常按“主语—宾语—动词”排列，名词短语后还可以加上说明参与者关系的成分。',
          table: [
            ['/na²¹/', '突出宾语'],
            ['/pɔ²¹/', '接受者、受益者、交谈对象'],
            ['/ɲie⁵⁵/', '领属、名词修饰'],
            ['/lie⁵⁵/', '来源：从哪里'],
          ],
          ref: '《土家语简志》（1986），第72、74–76、93–95页；Brassett 等（2006）。',
          anchor: 'north-15-1',
        },
        {
          topic: '体貌',
          title: '时间、体貌与状态变化',
          paragraph:
            '“昨天”“明天”等时间词说明事情发生在什么时候。谓词的变化和后面的成分还可以表达“正在做”“做完了”“做过”，以及“正在变冷”“冷了”“冷过”等区别。',
          table: [
            ['起始体', '事态变化、动作即将发生'],
            ['进行体', '动作或状态变化正在发生'],
            ['完结体', '过程彻底完结或达到某种程度'],
            ['经历体', '过往的经历'],
          ],
          anchor: 'north-time-aspect',
        },
      ],
      南部: [
        {
          topic: '基本语序',
          title: '主语、宾语与动词',
          paragraph: '南部土家语的基本语序是“主语—宾语—动词”。带双宾语时，间接宾语可以位于直接宾语前。',
          ipa: ['ŋo³¹', 'ɲi³¹', 'doŋ²¹ dʑian²¹', 'ʕɯ¹³'],
          gloss: ['我', '你', '铜钱', '还'],
          translation: '我还你钱。（泸溪且己）',
          ref: '《土家语三种句式的类型学特征》（2019），第76页，例（27）。',
          anchor: 'south-basic-order',
        },
        {
          topic: '将来与计划',
          title: '将来与计划',
          paragraph:
            '《南部土家语研究》中的 /de²¹/ 接在动词后，可以表示计划中的动作。下例的“买—要”表示“将要买”。',
          ipa: ['mu²¹ȵian²¹', 'ŋo³¹', 'dzɿ²¹loŋ²¹', 'pʰu⁵³de²¹'],
          gloss: ['今天', '我', '猪', '买·要'],
          spelling: ['mùniàn', 'ngo', 'zzìlòn', 'pūddè'],
          translation: '今天我要去买猪。',
          ref: '向亮《南部土家语研究》（2017），第96页。',
          anchor: 'south-part-4',
        },
        {
          topic: '否定',
          title: '否定',
          paragraph:
            '南部土家语有多种否定词，位置随具体形式而异。判断句中的“不”位于“是”前；下例中表示“没”的 /mie³⁵/ 则位于动词后。',
          ipa: ['ŋo³¹', 'ka³³', 'ʔao⁵⁵', 'mie³⁵'],
          gloss: ['我', '他', '理', '没'],
          spelling: ['ngo', 'ga', "'āu", 'mié'],
          translation: '我没理他。',
          ref: '向亮《南部土家语研究》（2017），第97页。',
          anchor: 'south-part-4',
        },
      ],
    };
  let observer;
  let site = null,
    branch = '北部',
    word = '一',
    page = 0,
    topic = 0,
    showAll = false,
    notationSection = 0;
  const regions = [
    ['福石', 'Husi', '#b63146', '#923729', '龙山、永顺、古丈部分地区及保靖普戎、比耳北部', 'TS'],
    ['沙沙', 'Sasa', '#d39421', '#8b5109', '保靖碗米坡、比耳南部等地', 'WM'],
    ['厦', 'Xia', '#137e78', '#0b605c', '保靖仙仁、涂乍等地', 'XR'],
    ['南部', '泸溪', '#305a9c', '#294e89', '泸溪县潭溪镇，武水两岸', 'CB'],
  ];
  // WGS84. CJ and CB are separate comparison sources represented by one map label.
  const sites = {
    TS: ['他砂', 0, 109.56697, 29.05806, '龙山'],
    FX: ['拉西峒', 0, 109.45636, 28.99321, '龙山'],
    XL: ['小龙热', 0, 109.83639, 28.73028, '古丈'],
    DF: ['靛房', 0, 109.5525, 28.9477, '龙山'],
    PJ: ['坡脚', 0, 109.53175, 28.88986, '龙山'],
    WM: ['碗米坡', 1, 109.49051, 28.77873, '保靖'],
    XR: ['仙仁', 2, 109.74539, 28.61865, '保靖'],
    CB: ['下都', 3, 109.95, 28.26667, '泸溪'],
    CJ: ['下且己', 3, 109.95, 28.26667, '泸溪'],
    PL: ['婆罗寨', 3, 109.95, 28.26667, '泸溪'],
  };
  const places = [
    ['唐崖土司城', 109.005278, 29.690556],
    ['容美土司城', 110.074306, 29.937889],
    ['首八峒', 109.4923, 28.8294],
    ['老司城', 109.966944, 28.998611],
    ['双凤', 109.7471, 28.9751],
    ['王村', 109.94333, 28.74111],
    ['里耶', 109.29242, 28.78936],
    ['八面山', 109.25417, 28.88833],
    ['酉水', 110.048, 28.748, 3],
    ['武水', 109.89, 28.235, 3],
    ['洗车河', 109.485, 29.123, 3],
    ['猛洞河', 109.865, 28.915, 3],
    ['沅水', 110.385, 28.419, 3],
    ['龙山县', 109.43767, 29.45613, 1],
    ['永顺县', 109.85, 29.0, 1],
    ['保靖县', 109.65, 28.709, 1],
    ['吉首市', 109.73, 28.31, 1],
    ['古丈县', 109.95, 28.62, 1],
    ['泸溪县', 110.22, 28.22, 1],
    ['来凤县', 109.4, 29.51, 1],
    ['张家界市', 110.48, 29.12, 1],
    ['桑植县', 110.16, 29.4, 1],
    ['秀山县', 108.99, 28.45, 1],
    ['咸丰县', 109.14, 29.68, 1],
    ['酉阳县', 108.77, 28.84, 1],
    ['凤凰县', 109.6, 27.95, 1],
    ['沅陵县', 110.4, 28.45, 1],
    ['花垣县', 109.48, 28.57, 1],
    ['鹤峰县', 110.03, 29.89, 1],
    ['宣恩县', 109.49, 29.99, 1],
    ['湖 北', 109.57, 29.78, 2],
    ['湖 南', 110.285, 28.72, 2],
    ['重 庆', 108.83, 29.13, 2],
    ['贵 州', 108.885, 28.11, 2],
  ];
  const project = (a, b) => [
    (((a + 180) / 360) * 1024 - 818) * 100,
    (91 - (512 * Math.asinh(Math.tan((b * Math.PI) / 180))) / Math.PI) * 100,
  ];

  const position = ([x, y]) => 'left:' + x / 11 + '%;top:' + y / 9 + '%;';

  const zone = () => sites[site]?.[1] ?? -1,
    panel = ['历史比较', '参考语法', '记音对应'];
  function mount(root) {
    const $ = (s) => root.querySelector(s),
      all = (s) => [...root.querySelectorAll(s)];
    root.innerHTML = `
<section class="atlas">
<div class="strip"><h2>土家语分布</h2><div id="atlas-legend" role="group" aria-label="方言选择"></div></div>
<div id="mapbox" aria-label="土家语分布图">
<div id="atlas-layer">
<svg id="atlas-geo" viewBox="0 0 1100 900" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><filter id="soft" x="-40%" y="-70%" width="180%" height="240%"><feGaussianBlur stdDeviation="4.5"/></filter></defs>
<path id="towns"/><path id="counties"/><path id="provinces"/><g id="atlas-areas"></g><g id="rivers" transform="scale(.5)" pointer-events="none"></g>
</svg>
<div id="atlas-places" data-ui-content></div><div id="atlas-points" data-ui-content></div></div>
<div class="compass" aria-hidden="true">北<svg viewBox="0 0 20 32"><path d="M10 1L2 28 10 22 18 28Z" fill="#5c3027"/><path d="M10 6V21L16 25Z" fill="#fffefa"/></svg></div>
<div class="zoom"><button id="atlas-plus" aria-label="放大地图">＋</button><button id="atlas-minus" aria-label="缩小地图">−</button><button id="atlas-home" aria-label="还原全图"><svg width="16" height="16" viewBox="0 0 20 20"><path d="M2 7V2H7 M13 2H18V7 M18 13V18H13 M7 18H2V13" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div>
<button id="atlas-clear" hidden>全部方言</button><div id="atlas-scale"></div>
<button id="atlas-info" aria-label="地图说明" title="地图说明">图注</button>
</div>
</section>
<section class="reading">
<div id="atlas-tabs" role="group" aria-label="阅读栏目">
<div><button data-pane="0" title="预览历史比较" aria-pressed="true"><small class="tujia-ui" data-ui-tujia="history" lang="tji">niězūbǎzū niē sǎ</small><span class="atlas-tab-label" data-ui-english="History">历史比较</span></button><a href="#history" data-reader="history" aria-label="打开完整历史比较" title="打开完整历史比较" ><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H4V20H19V14 M13 3H21V11 M21 3L10 14" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
<div><button data-pane="1" title="预览参考语法" aria-pressed="false"><small class="tujia-ui" data-ui-tujia="grammar" lang="tji">sǎ qímō lǐ</small><span class="atlas-tab-label" data-ui-english="Grammar">参考语法</span></button><a href="#grammar" data-reader="grammar" aria-label="打开完整参考语法" title="打开完整参考语法" ><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H4V20H19V14 M13 3H21V11 M21 3L10 14" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
<div><button data-pane="2" title="预览记音对应" aria-pressed="false"><small class="tujia-ui" data-ui-tujia="notation" lang="tji">sǎ qímō á</small><span class="atlas-tab-label" data-ui-english="Notation">记音对应</span></button><a href="#notation" data-reader="notation" aria-label="打开完整记音对应" title="打开完整记音对应" ><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H4V20H19V14 M13 3H21V11 M21 3L10 14" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
</div>
<div id="atlas-content" aria-live="polite"></div>
</section>

<dialog><button id="atlas-close" aria-label="关闭">×</button><h2>土家语分布图</h2>
<p>方言区依《原始贝锦语》图 1-2、1-4、1-5 和乡镇界概绘。福石话越过龙山、保靖县界，分布到保靖普戎和比耳北部。羽化色块表示大致范围。赭红色标出本站收录的方言点，灰褐色标出普通地名。地图上南部合标为潭溪，比较表分列下都、下且己和婆罗寨。</p>
<p>县界为实线，省界为虚线。放大后可见方言区内的乡镇界。区划采用 2018 年的乡镇图层，不反映此后的区划调整。地形取自 <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>。蓝线为河道，取自 <a href="https://www.hydrosheds.org/products/hydrorivers" target="_blank" rel="noopener">HydroRIVERS v1.0</a>（Lehner &amp; Grill，2013），随地图比例尺分级显示。</p>
<p>唐崖和老司城依<a href="https://whc.unesco.org/en/list/1474/multipleelements/" target="_blank" rel="noopener">世界遗产名录</a>定位，容美以屏山爵府为准。村镇位置参照 <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>、<a href="https://github.com/pyecharts/geo-region-coords" target="_blank" rel="noopener">五级行政区域坐标</a>和 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 贡献者</a>。八面山按里耶境内山段标注，坡脚指今靛房镇境内的原坡脚乡。</p>
<p>靛房标在中心村。<a href="https://drive.google.com/file/d/15hgNztDGzK22XFSM26p2uJkftxyyG80I/view" target="_blank" rel="noopener">《土家语文库》</a>第 1.1.2 节《我的童年》记载，讲述人田荆贵在中心村长大。<a href="https://drive.google.com/file/d/1UkZt3YcvKGzVvEcOkIUlUUWHyrxLhJYj/view#page=2" target="_blank" rel="noopener">李启群《龙山靛房乡双语调查报告》</a>（2004，第 122 页）也记录了村民用土家语开会的情形。</p>
<p>「历史比较」沿用站内比较表的拟音。星号表示构拟，横线表示此表未列该点的读音。「八」与「鬼」取自 Zhou（2020）表 3-13。</p></dialog>
`;
    $('#counties').setAttribute('d', lines[0]);
    $('#provinces').setAttribute('d', lines[1]);
    $('#towns').setAttribute('d', lines[2]);
    $('#rivers').innerHTML = waterways
      .map((path) => '<path d="' + path + '" vector-effect="non-scaling-stroke"/>')
      .join('');
    $('#atlas-areas').innerHTML = districts
      .map((d, i) => {
        return (
          '<g data-area="' +
          i +
          '"><path d="' +
          d +
          '" fill="' +
          regions[i][2] +
          '" stroke="' +
          regions[i][2] +
          '" stroke-width="' +
          (i === 3 ? 9 : 2) +
          '" filter="url(#soft)" pointer-events="none"/><path d="' +
          d +
          // Keep the shared Husi–Sasa boundary clickable exactly where it is drawn.
          '" fill="transparent" stroke="transparent" stroke-width="' +
          (i < 2 ? 0 : 8) +
          '" data-zone="' +
          i +
          '"/></g>'
        );
      })
      .join('');
    $('#atlas-places').innerHTML = places
      .map(
        ([n, x, y, t]) =>
          '<span class="label l' +
          (t || 0) +
          '" style="' +
          position(project(x, y)) +
          '">' +
          n +
          '</span>',
      )
      .join('');
    $('#atlas-points').innerHTML = Object.entries(sites)
      .filter(([k]) => k !== 'CJ')
      .map(
        ([id, [n, z, x, y]]) =>
          '<span class="pt" data-point="' +
          id +
          '" style="' +
          position(project(x, y)) +
          '">' +
          (z === 3 ? '潭溪' : n) +
          '</span>',
      )
      .join('');
    $('#atlas-legend').innerHTML =
      '<span>北部</span>' +
      regions
        .map(
          ([name, , col], i) =>
            '<button data-zone="' +
            i +
            '" data-ui-english="' +
            ['Husi', 'Sasa', 'Xia', 'South'][i] +
            '" style="--color:' +
            col +
            '"><i></i>' +
            name +
            '</button>',
        )
        .join('');
    const directLinks = all('#atlas-tabs a');
    const openIcon = directLinks[0].innerHTML;
    const fullLink = (i) => directLinks[i].getAttribute('href');
    const grammarLink = fullLink(1);
    function clearSelection() {
      site = null;
      showAll = false;
      zoomTo(1);
      render();
    }
    const comparisonPoint = (id) => !!id && !['PJ', 'DF'].includes(id);
    function pick(id, fromRow = false) {
      site = id;
      branch = zone() === 3 ? '南部' : '北部';
      moved = false;
      showAll = false;
      if (!fromRow && comparisonPoint(id) && !words[word][1][site])
        word = { WM: '八', CJ: '手', CB: '一' }[site] || '一';
      render();
    }
    const picker = (id, opts, cur, label) =>
      '<label class="select"><select id="' +
      id +
      '" aria-label="' +
      label +
      '">' +
      opts
        .map(
          ([k, v]) =>
            '<option value="' + k + '" ' + (cur == k ? 'selected' : '') + '>' + v + '</option>',
        )
        .join('') +
      '</select></label>';
    function historyView() {
      const [proto, vals] = words[word],
        group = zone();
      const choice = picker(
        'word',
        Object.keys(words).map((w) => [w, w]),
        word,
        '选择比较词',
      );
      const rows = Object.entries(sites).filter(([key, [, z]]) =>
        !comparisonPoint(key) ? false : key === site || vals[key] || (z === 3 && (proto || group === 3)),
      );
      const short = rows.length > 4 && !showAll;
      // On narrow screens show the entire selected dialect before the other readings.
      const ids = rows.map(([k]) => k);
      const selected = ids.filter((k) => sites[k][1] === group);
      const preferred = site ? selected : ['TS', 'XR'].filter((k) => vals[k]);
      const primary = [
        ...new Set([...preferred, ...ids.filter((k) => sites[k][1] === 3), ...ids]),
      ].slice(0, 4);
      return (
        '<div class="atlas-term">' +
        '<label class="term-label" for="word" data-ui-english="Compare">比较词</label>' +
        choice +
        '<span class="atlas-proto">' +
        (proto ? '<span data-ui-english="Proto-Tujia">原始土家语</span><b data-script="ipa">' + proto + '</b>' : '北部方言对照') +
        '</span></div>' +
        '<div class="matrix"><div class="tr head"><span>方言</span><span>调查点</span><span>读音</span></div>' +
        rows
          .map(
            ([k, [name, z]]) =>
              '<button data-site="' +
              k +
              '" class="tr ' +
              (short && !primary.includes(k) ? 'extra' : '') +
              '" style="--color:' +
              regions[z][3] +
              '"><span data-ui-english="' +
              ['Husi', 'Sasa', 'Xia', 'S'][z] +
              '">' +
              regions[z][0] +
              '</span><span>' +
              name +
              '</span><span data-ui-content data-script="ipa">' +
              (vals[k] || '—') +
              '</span></button>',
          )
          .join('') +
        '</div>' +
        (rows.length > 4
          ? '<button class="more" id="atlas-more">' +
            (short ? '其余 ' + (rows.length - 4) + ' 个调查点' : '收起') +
            '</button>'
          : '') +
        (proto ? '' : '<p class="ref">Zhou（2020）表 3-13</p>')
      );
    }
    const wanExamples = [
      [
        '《保靖县土家语实录》',
        '向魁益等（2012）',
        '太阳正了',
        'mie²¹la⁵⁵ten⁵³liau²¹',
        '第 1 页',
        '#corpus?genre=例句&corpusCollection=1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ',
        '670',
      ],
      [
        '中国语保 · 碗米坡',
        '保靖调查点 60823',
        '如果天气好的话，我们就收玉米去。',
        'nai¹³ mei¹³ tsha⁵⁵, ŋa¹³ tɕiɤu⁵⁵ pau⁵⁵ku³³ khuai³³',
        '第 0099 句',
        '#corpus?q=碗米坡&genre=调查例句&corpusCollection=yubao',
        '100',
      ],
    ];
    function wanGrammar() {
      return (
        '<section class="wanGrammar"><h3>碗米坡话例句</h3>' +
        wanExamples
          .map(
            ([title, author, zh, ipa, locator, url, n]) =>
              '<article><h4>' +
              link(url, title + openIcon) +
              '</h4><small>' +
              author +
              ' · ' +
              locator +
              '</small><div class="utterance" data-script="ipa">' +
              ipa +
              '</div><p>' +
              zh +
              '</p>' +
              link(url, '查看全部 ' + n + ' 条例句 →') +
              '</article>',
          )
          .join('') +
        '</section>'
      );
    }
    const grammarsByRegion = {
      0: ['north', '北部 龙山语法'],
      2: ['xiaren', '北部 保靖厦语法'],
      3: ['south', '南部 泸溪语法'],
    };
    const grammarURL = (i) => grammarLink + '/' + grammarsByRegion[i][0] + '/1';
    function grammarIndex() {
      return (
        '<div class="grammarIndex">' +
        Object.entries(grammarsByRegion)
          .map(([i, [, label]]) => link(grammarURL(i), label + openIcon))
          .join('') +
        '</div>'
      );
    }
    function grammarView() {
      if (!site) return grammarIndex();
      if (site === 'XR')
        return '<div class="atlas-sub"><strong>仙仁话的人称代词</strong></div><p>“我”作主语时读 ŋa³³，作宾语时有 ŋa³³ 和 ŋo⁵⁴ 两种读法。</p><div class="example"><span>ŋa³³<small>我（主语）</small></span><span>ŋa³³ / ŋo⁵⁴<small>我（宾语）</small></span><span>ŋɛ⁵⁴<small>我的</small></span></div>';
      if (site === 'WM') return wanGrammar();
      const group = branch,
        list = grammar[group],
        ex = list[topic];
      return (
        '<div class="atlas-sub">' +
        picker(
          'topic',
          list.map((g, i) => [i, g.topic]),
          topic,
          '选择语法主题',
        ) +
        (site ? '<span>' + group + '土家语</span>' : branchPicker()) +
        '</div><p class="summary">' +
        ex.paragraph +
        '</p>' +
        (ex.ipa
          ? '<div class="example">' +
            ex.ipa.map((s, i) => '<span>' + s + '<small>' + ex.gloss[i] + '</small></span>').join('') +
            '</div><p>' +
            ex.translation +
            '</p>'
          : '<div class="gramrows">' +
            ex.table.map(([t, v]) => '<div><b' + (t.startsWith('/') ? ' data-script="ipa"' : '') + '>' + t + '</b>' + v + '</div>').join('') +
            '</div>') +
        (ex.ref ? '<p class="ref">' + ex.ref + '</p>' : '')
      );
    }
    function branchPicker() {
      return picker(
        'branch',
        ['北部', '南部'].map((g) => [g, g + '土家语']),
        branch,
        '选择南北部',
      );
    }

    const link = (url, title) =>
      url.startsWith('#')
        ? '<a href="' + url + '">' + title + '</a>'
        : '<a target="_blank" rel="noopener" href="' + url + '">' + title + '</a>';
    const books = {
      survey: '中国语言资源保护工程',
      b04: '<i lang="en">Tujia Wordlist</i>　Brassett &amp; Brassett（2004）',
      b06: '<i lang="en">The Tujia Language</i>　Brassett、Brassett 与鲁美艳（2006）',
      li: '《土家语汉语词典》李启群等（2021）',
      tian: '《汉土家语词典》田禹顺、田辉（2021）',
      zhang: '《土家语语音研究》张军（2006）',
      shilu: '《保靖县土家语实录》向魁益、贾心惠、向治学（2012）',
      xiang: '《南部土家语研究》向亮（2017）',
      luxi: '《泸溪土家语》李敬忠（2000）',
      fx: '《土家语汉语词典》张伟权（2002）<br>《汉语土家语词典》张伟权（2006）',
      xl: '《湖南西部四种濒危语言调查》杨再彪（2011）',
      xr: '《仙仁土家语研究》戴庆厦、田静（2005）',
    };
    const lexicon = [
      ['TS', '龙山他砂', 'b04', '以鲁美艳的读音为主，兼收龙山、永顺等地的异读。'],
      ['TS', '龙山他砂', 'b06'],
      ['TS', '龙山他砂', 'li', '主要采录地为齐心村。'],
      ['PJ', '龙山坡脚', 'tian'],
      ['PJ', '龙山坡脚', 'zhang', '北部词表采自多谷村。'],
      ['WM', '保靖碗米坡', 'shilu', '本站按碗米坡话归类。书中还收有拔茅、补竹等地的读音。'],
      ['WM', '保靖碗米坡', 'survey', '碗米坡调查点 60823'],
      ['XR', '保靖仙仁', 'survey', '阳朝乡仙仁调查点 60756'],
      ['PJ', '龙山坡脚', 'survey', '坡脚调查点 60757'],
      ['LS', '龙山', 'xiang', '南北方言比较词表的北部栏'],
      ['CB', '下都', 'luxi', '以下都为主，也记录了铺竹、波洛寨。'],
      ['CJ', '下且己', 'xiang', '另有大陂流、婆罗寨的材料。'],
      ['PL', '婆罗寨', 'survey', '婆罗寨调查点 60824'],
      ['PL', '婆罗寨', 'zhang', '南部词表'],
    ];
    const reconstruction = [
      ['TS', 'b04'],
      ['FX', 'fx'],
      ['XL', 'xl'],
      ['XR', 'xr'],
      ['CB', 'luxi'],
      ['CJ', 'xiang'],
    ].map(([id, book]) => [id, sites[id][4] + sites[id][0], book]);
    function citations(rows, history = false) {
      const groups = new Map();
      for (const [k, loc, b, note] of rows) {
        const key = k + '-' + loc;
        if (!groups.has(key)) groups.set(key, { k, loc, entries: [] });
        groups
          .get(key)
          .entries.push('<div>' + books[b] + (note ? '<small>' + note + '</small>' : '') + '</div>');
      }
      const rank = (group) => (group.k === site ? 0 : 1);
      return (
        '<dl class="titles' +
        (history ? ' historyTitles' : '') +
        '">' +
        [...groups.values()]
          .sort((a, b) => rank(a) - rank(b))
          .map(
            ({ k, loc, entries }) =>
              '<div' +
              (k === site ? ' class="featured"' : '') +
              '><dt>' +
              loc +
              (history ? '<small>' + k + '</small>' : '') +
              '</dt><dd>' +
              entries.join('') +
              '</dd></div>',
          )
          .join('') +
        '</dl>'
      );
    }
    // County-wide and unlocated records are available only in the general index.
    const sourceZone = (k) => sites[k]?.[1] ?? (k === 'LX' ? 3 : undefined);
    const inDialect = ([k]) => !site || sourceZone(k) === zone();
    function dictionaryBooks() {
      if (site)
        return (
          '<div class="atlas-sub"><strong>主要采录地与词条出处</strong></div>' +
          citations(lexicon.filter(inDialect))
        );
      const south = branch === '南部';
      const current = lexicon.filter(([k]) => (sourceZone(k) === 3) === south);
      const focus = (k) => k === 'TS' || south;
      const primary = current.filter(([k]) => focus(k)),
        other = current.filter(([k]) => !focus(k));
      return (
        '<div class="atlas-sub"><strong>主要采录地与词条出处</strong>' +
        branchPicker() +
        '</div>' +
        citations(primary) +
        (other.length
          ? '<details class="wan"><summary>坡脚、碗米坡、仙仁等地</summary>' +
            citations(other) +
            '</details>'
          : '') +
        '<details class="wan"><summary>其他词表及转引资料</summary>' +
        '<p>《藏缅语族语言词汇》土家语栏。原表未细分方言点。</p>' +
        '<p>经 <a href="https://stedtdb.johnblowe.com/source" target="_blank" rel="noopener">STEDT</a> 收录的' +
        branch +
        '材料有田德生等《土家语简志》（1986）、陈康（1986）未刊人体部位调查问卷 ' +
        (south
          ? 'B（TuMQ）'
          : 'A（TuBQ）、孙宏开等《藏缅语语音和词汇》（1991）、黄布凡、戴庆厦编《藏缅语族语言词汇》（1992）') +
        '。</p>' +
        '<p class="sourceLine">未注明采录村镇的条目保留原资料的地域标注。另有一条 Matisoff 个人通信材料，未标明方言。</p></details>'
      );
    }
    function historyBooks() {
      const source = link(
        'https://drive.google.com/file/d/1KzWEWXuY4CoZ7iVeOYcukKF42nv7HM4x/view',
        '《原始贝锦语：土家语历史音韵研究》',
      );
      const sheet = link(
        'https://docs.google.com/spreadsheets/d/1QTpqdS2Hpb-fWw9tHRVfk1zFv8forSoRbnqKURn6tOI/edit',
        '<i>Proto-Bizic Gloss</i>',
      );
      if (site === 'WM')
        return (
          '<p class="origin">Yulou Zhou（2020）' +
          source +
          '表 3-13 列出碗米坡话的「八」和「鬼」。碗米坡只用于补充比较，未在原始比较表中单列。</p>' +
          citations([
            ['WM', '保靖碗米坡', 'survey', '田静（2020）《湖南保靖土家语北部方言碗米坡话》'],
            ['WM', '保靖', 'shilu'],
          ])
        );
      const main =
        '<p class="origin">Yulou Zhou（2020）' +
        source +
        '。拟音及各点读音见原始比较表 ' +
        sheet +
        '。</p>' +
        citations(reconstruction.filter(inDialect), true);
      if (site) return main;
      return (
        main +
        '<p class="sourceNote">碗米坡为补充对照。「八」「鬼」取自 Zhou（2020）表 3-13，参照《保靖县土家语实录》和田静（2020）碗米坡话调查。</p>' +
        '<details class="wan"><summary>其他构拟版本</summary><p>' +
        link(
          'https://en.wiktionary.org/wiki/Appendix:Proto-Tujia_reconstructions',
          'Wiktionary · Proto-Tujia',
        ) +
        ' 和' +
        link(
          'https://github.com/luggroo/bizic-dictionary/blob/1f75520c60bb5b359b583f98a4f27469d9f36c2a/scripts/src/populate-cognates.mjs',
          '站内 Proto-Bizic 重建清单',
        ) +
        '。</p></details>'
      );
    }
    function notationView() {
      return (
        '<div class="atlas-sections" role="group" aria-label="记音与资料">' +
        ['调值对照', '网站词条来源', '历史构拟来源']
          .map(
            (name, i) =>
              '<button data-section="' +
              i +
              '" aria-pressed="' +
              (notationSection === i) +
              '">' +
              name +
              '</button>',
          )
          .join('') +
        '</div>' +
        [toneView, dictionaryBooks, historyBooks][notationSection]()
      );
    }
    function toneView() {
      const south = branch === '南部';
      const copyBtn = '<button type="button" class="atlas-copy-btn" data-copy-table="1">复制表格</button>';
      const top =
        '<div class="atlas-sub"><strong>' +
        (south ? '下都单字调' : '叶氏调尾与各地调值') +
        '</strong>' +
        copyBtn +
        (site ? '' : branchPicker()) +
        '</div>';
      if (south) {
        const rows = [
          ['单字调', '实际读音', '调形'],
          ['⁵⁵', '⁵⁵ ～ ⁵³', '高平'],
          ['³³', '³³ ～ ³¹', '中平'],
          ['³⁵', '³⁵', '上升'],
          ['²¹', '²¹', '低降'],
          ['¹³', '¹³', '低升'],
        ];
        return (
          top +
          '<table>' +
          rows.map((r) => '<tr>' + r.map((t) => '<td>' + t + '</td>').join('') + '</tr>').join('') +
          '</table><p>下都的高平调有时读成高降调，中平调有时读成中降调。</p>'
        );
      }
      const columns = ['', 'TS', 'FX', 'XR', 'XL', 'WM', 'WM'];
      const rows = [
        ['x', '55', '55', '55', '55', '55', '55'],
        ['f', '24', '35', '35', '35', '35', '13'],
        ['r', '21', '21', '33', '21', '21', '33、31'],
        ['v', '51', '53', '54', '53', '53', '53'],
      ];
      const style = (j) => (sites[columns[j]]?.[1] === zone() ? ' class="sel"' : '');
      const head = ['调尾', '他砂', '拉西峒', '仙仁', '小龙热']
        .map((v, i) => '<th scope="col" rowspan="2"' + style(i) + '>' + v + '</th>')
        .join('');
      const matrix =
        '<table class="north" aria-label="叶氏调尾与各地记录的调值"><thead data-ui-content><tr>' +
        head +
        '<th scope="colgroup" colspan="2"' +
        style(5) +
        '>碗米坡</th></tr><tr><th scope="col"' +
        style(5) +
        '>实录</th><th scope="col"' +
        style(6) +
        '>语保</th></tr></thead><tbody>' +
        rows
          .map(
            (row) =>
              '<tr>' +
              row
                .map((v, j) =>
                  j ? '<td' + style(j) + '>' + v + '</td>' : '<th scope="row">' + v + '</th>',
                )
                .join('') +
              '</tr>',
          )
          .join('') +
        '</tbody></table>';
      return (
        top +
        matrix +
        '<p class="toneIntro">碗米坡的「手」，《实录》记作 <span>tɕie³⁵</span>，语保记作 <span>tɕie¹³</span>，两者的叶氏调尾都写 <b>f</b>。</p>' +
        '<details class="wan"><summary>碗米坡的单字调与连读调</summary>' +
        '<p style="display:flex;align-items:center;gap:8px"><span>上表按拼写归类。同一个词在两份材料里，调尾也可能不同。</span>' + copyBtn + '</p>' +
        '<table aria-label="碗米坡同词记音"><thead><tr><th>词义</th><th>《实录》</th><th>语保 60823</th></tr></thead><tbody>' +
        [
          ['火', 'mi⁵⁵', '8', 'mi⁵⁵', '0059'],
          ['手', 'tɕie³⁵', '16', 'tɕie¹³', '0475'],
          ['鸡', 'za²¹', '23', 'za³³', '0282'],
          ['路', 'la⁵³', '8', 'la⁵⁵', '0031'],
        ]
          .map(
            ([w, a, n, b, id]) =>
              '<tr><th>' +
              w +
              '</th><td>' +
              a +
              ' <small>第' +
              n +
              '页</small></td><td>' +
              b +
              ' <small>' +
              id +
              '</small></td></tr>',
          )
          .join('') +
        '</tbody></table>' +
        '<p>语保词表中，单独记录的单音节词见 55、13、33。31 和 53 见于多音节形式。如「水」<span>tsʰɤe³³</span> 在「洪水」中读 <span>tsʰɤe³¹</span>，「火」<span>mi⁵⁵</span> 在「火把」中读 <span>mi⁵³</span>。</p>' +
        '<p>语保的 33 和 31 都写调尾 r。用调号拼音时，33 不加调号，31 写作 ǎ。</p>' +
        '<p class="sourceLine">《保靖县土家语实录》附录二，第 304–306 页。中国语保碗米坡点 60823，另见 0062、0040、0059、1317。</p></details>'
      );
    }
    function render() {
      all('[data-pane]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.pane === page));
      all('[data-zone]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.zone === zone()));
      all('[data-area]').forEach((g) => g.classList.toggle('selected', +g.dataset.area === zone()));

      const [name, roman, , color, loc] = regions[zone()] || [];
      const heading = site
        ? '<div class="selectedPlace" style="--color:' +
          color +
          '"><div><h2>' +
          (zone() === 3 ? '南部土家语' : name + '方言') +
          '</h2><span class="region-alias">' +
          roman +
          '</span></div><p>' +
          loc +
          '</p></div>'
        : '';
      $('#atlas-clear').hidden = !site;
      directLinks[1].href = site === 'WM' ? '#corpus?q=碗米坡' : site ? grammarURL(zone()) : grammarLink;
      directLinks[1].title = site === 'WM' ? '打开碗米坡语料' : '打开完整参考语法';
      directLinks[1].setAttribute('aria-label', directLinks[1].title);
      $('#atlas-content').innerHTML =
        heading +
        [historyView, grammarView, notationView][page]() +
        (page === 1 && (!site || site === 'WM')
          ? ''
          : '<a class="read" href="' + fullLink(page) + '">查看完整' + panel[page] + openIcon + '</a>');
      all('[data-site]').forEach((b) =>
        b.setAttribute('aria-pressed', sites[b.dataset.site][1] === zone()),
      );
      layout();
    }
    const box = $('#mapbox'),
      layer = $('#atlas-layer');
    const mobileMap = matchMedia('(max-width:795px)');
    const mobileScale = 1.38;
    const minZoom = () => (mobileMap.matches ? 1 / mobileScale : 1);
    let moved = false,
      zoom = 1,
      pan = [0, 0],
      s = 1,
      drag = null,
      block = false;
    function layout() {
      const w = box.clientWidth,
        h = box.clientHeight;
      const mobile = mobileMap.matches;
      zoom = Math.max(minZoom(), zoom);
      s = Math.min(w / 475, h / 626) * zoom * (mobile ? mobileScale : 1);
      const wide = zoom < 1;
      const [cx, cy] = project(109.635, mobile && !wide ? 28.83 : 29.05);
      if (!moved) {
        const [px, py] = site ? project(sites[site][2], sites[site][3]) : project(109.65, 28.88);
        const k = Math.max(0, Math.min(1, (zoom - 1) * 1.75));
        pan = [(cx - px) * k * s, (cy - py) * k * s];
      }
      layer.style.width = 1100 * s + 'px';
      layer.style.height = 900 * s + 'px';
      const bounds = [
        Math.max(0, Math.min(cx * s - w / 2, (1100 - cx) * s - w / 2)),
        Math.max(0, Math.min(cy * s - h / 2, (900 - cy) * s - h / 2)),
      ];
      pan = pan.map((p, i) => Math.max(-bounds[i], Math.min(bounds[i], p)));
      const left = w / 2 - cx * s + pan[0],
        top = h / 2 - cy * s + pan[1];
      layer.style.transform = 'translate(' + left + 'px,' + top + 'px)';
      const km = s > 2 ? 10 : s > 1 ? 20 : 30;
      $('#atlas-scale').style.width = km * 2.92 * s + 'px';
      $('#atlas-scale').textContent = km + ' km';
      $('#atlas-minus').disabled = zoom <= minZoom();
      $('#atlas-plus').disabled = zoom >= 4;
      box.classList.toggle('detailed', zoom > 1);
      box.classList.toggle('close', zoom > 1.6);
      const small = w < 475 || h < 440;
      const tight = mobile && !wide && s < 0.72;
      const active = site === 'CJ' ? 'CB' : site;
      const priority = (e) =>
        e.dataset.point === active
          ? 0
          : e.classList.contains('pt')
            ? 1
            : e.classList.contains('l0')
              ? 2
              : 3;
      const labels = all('.pt,.label').sort((a, b) => priority(a) - priority(b));
      const used = [
        [0, 0, 36, 58],
        [0, 0, site ? 119 : 36, 42],
        [w - 48, 0, w, 119],
        [0, h - 32, 92, h],
        [w - 47, h - 36, w, h],
      ];
      const positions = labels.map((e) => [
        e,
        e.offsetLeft + left,
        e.offsetTop + top,
        e.offsetWidth,
        e.offsetHeight,
      ]);
      for (const [el, x, y, r, t] of positions) {
        const id = el.dataset.point,
          key = el.classList.contains('l0') || el.classList.contains('l3');
        el.style.visibility = 'hidden';
        if (!r || !t || x < 0 || x > w || y < 0 || y > h) continue;
        if (wide && ['双凤', '首八峒'].includes(el.textContent) && w < 350) continue;
        if (
          wide &&
          comparisonPoint(id) &&
          id !== (sites[active]?.[1] === sites[id][1] ? active : regions[sites[id][1]][5])
        )
          continue;
        const n = id || el.textContent;
        const anchors = {
          DF: [0.01, tight || wide ? 0.48 : small ? 0.64 : 0.9],
          PJ: [0.99, wide ? 0.55 : small ? 0.28 : 0.78],
          TS: tight ? [0.12, 0.93] : [0.43, 0.83],
          FX: tight ? [0.98, 0.81] : [0.82, small ? 0.72 : 0.25],
          WM: [0.5, 0.04],
          XL: [0.85, 0.96],
          XR: [0.04, 0.5],
          CB: [0.04, 0.82],
          八面山: [0.94, 0.78],
          里耶: [0.9, 0.06],
          首八峒: [0.88, 0.3],
          双凤: [0.75, 0.36],
          王村: [0.02, 0.36],
          老司城: [0.06, 0.89],
        };
        // The geographic anchor must stay within the text or label rectangle.
        const options = [
          [0.5, 0.5],
          [0.05, 0.5],
          [0.95, 0.5],
          [0.5, 0.94],
          [0.5, 0.06],
          [0.04, 0.04],
          [0.96, 0.96],
          [0.04, 0.96],
          [0.96, 0.04],
        ];
        if (anchors[n]) options.splice(zoom > 2 ? 1 : 0, 0, anchors[n]);
        for (const [ax, ay] of options.slice(0, id || key ? 10 : 2)) {
          const L = x - r * ax,
            R = L + r,
            T = y - t * ay,
            B = T + t;
          if (
            L < 2 ||
            R > w - 2 ||
            T < 2 ||
            B > h - 2 ||
            used.some(([l, u, q, v]) => R + 2 > l && L - 2 < q && B + 1 > u && T - 1 < v)
          )
            continue;
          used.push([L, T, R, B]);
          el.style.transform = 'translate(' + -ax * 100 + '%,' + -ay * 100 + '%)';
          el.style.visibility = 'visible';
          break;
        }
      }
    }
    function zoomTo(n) {
      n = Math.min(4, Math.max(minZoom(), n));
      if (n <= 1) moved = false;
      if (moved) pan = pan.map((x) => (x * n) / zoom);
      zoom = n;
      layout();
    }
    $('#atlas-home').onclick = () => zoomTo(minZoom());
    $('#atlas-clear').onclick = clearSelection;
    $('#atlas-plus').onclick = () => zoomTo(zoom < 1 ? 1 : zoom * 1.48);
    $('#atlas-minus').onclick = () => zoomTo(zoom > 1 ? Math.max(1, zoom / 1.48) : minZoom());
    box.onpointerdown = (e) => {
      block = false;
      if (e.target.closest('button') || zoom <= 1) return;
      drag = [e.clientX, e.clientY, ...pan];
    };
    box.onpointermove = (e) => {
      if (!drag) return;
      let dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (Math.hypot(dx, dy) > 4) {
        block = true;
        moved = true;
        box.setPointerCapture(e.pointerId);
        pan = [drag[2] + dx, drag[3] + dy];
        layout();
      }
    };
    box.onpointerup = () => (drag = null);
    box.onpointercancel = () => (drag = null);
    root.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy-table]');
      if (copyBtn) {
        const tbl = copyBtn.closest('p,.atlas-sub')?.nextElementSibling?.matches?.('table')
          ? copyBtn.closest('p,.atlas-sub').nextElementSibling
          : root.querySelector('table');
        if (tbl) {
          const tsv = [...tbl.querySelectorAll('tr')].map((tr) =>
            [...tr.querySelectorAll('th,td')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).join('\t'),
          ).join('\n');
          const done = () => {
            const orig = copyBtn.textContent;
            copyBtn.textContent = '已复制';
            setTimeout(() => (copyBtn.textContent = orig), 1400);
          };
          const fallbackCopy = () => {
            const ta = document.createElement('textarea');
            ta.value = tsv;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            try { if (document.execCommand('copy')) done(); } catch {}
            ta.remove();
          };
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(tsv).then(done).catch(fallbackCopy);
          } else {
            fallbackCopy();
          }
        }
        return;
      }
      const route = e.target.closest('a[href^="#"]');
      if (route && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        const destination = parseViewHash(route.getAttribute('href')).state;
        setView(destination.view, false, destination);
        return;
      }
      const el = e.target.closest('[data-zone],[data-site],[data-pane],[data-section],#atlas-more');
      if (!el || (block && box.contains(el) && e.detail)) return;
      const { site: id, zone: z, pane, section } = el.dataset;
      if (id) {
        pick(id, true);
        if ($('.pt[data-point="' + (id === 'CJ' ? 'CB' : id) + '"]').style.visibility === 'hidden')
          zoomTo(1);
      } else if (z !== undefined) {
        if (+z === zone() && el.closest('#atlas-legend')) clearSelection();
        else pick(regions[z][5]);
      } else if (section !== undefined) {
        notationSection = +section;
        render();
        $('.atlas-sections [aria-pressed=true]').focus({ preventScroll: true });
      } else if (pane !== undefined) {
        page = +pane;
        render();
      } else {
        showAll = !showAll;
        render();
      }
    });
    root.addEventListener('change', (e) => {
      const id = e.target.id;
      if (id === 'word') {
        word = e.target.value;
        showAll = false;
      } else if (id === 'branch') branch = e.target.value;
      else if (id === 'topic') topic = +e.target.value;
      else return;
      render();
      $('#' + id).focus({ preventScroll: true });
    });
    $('#atlas-info').onclick = () => $('dialog').showModal();
    $('#atlas-close').onclick = () => $('dialog').close();
    observer = new ResizeObserver(layout);
    observer.observe(box);
    render();
  }
  return {
    mount,
    unmount() {
      observer?.disconnect();
      observer = null;
    },
  };
})();

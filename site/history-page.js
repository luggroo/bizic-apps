/* Visual-first Proto-Bizic (PBz, 2026 revised) -> Proto-Northern Tujia (PNT-2207) & Southern
 * phylogenetic view, coordinate split/merge diagrams, and unified comparative lexicon. */
'use strict';

window.HistoryPage = (() => {
  const ui = {
    node: '',        // '' | 'pbz' | 'pnt' | 'south'
    phonTab: 'rhyme', // 'rhyme' | 'tone' | 'init'
    phonFilters: new Map(), // chart.column -> set of selected symbols
    rev: '',         // '' | 'revised' | 'new' | 'multi' | 'withdrawn' | 'loan'
    syl: '',         // '' | '1' | '2' | '3+'
    toneSup: '',     // '' | '稳' | '中' | '低'
    detailMode: 'flow', // 'table' | 'flow'
    wordMode: 'flow'    // 'table' | 'flow'
  };

  let unifiedCache = null;
  let pbzNoToId = null;
  let pntById = null;
  let wordToRecsCache = null;
  let lastDetailRec = null;

  // Android's WebView textZoom changes computed font sizes, not the viewport
  // width. Measure an explicit base size rather than guessing from screen size.
  const LARGE_TEXT_SCALE = 1.5;
  let historyTextProbe = null;
  let lastLargeText = null;
  let historyTextObserver = null;

  function largeHistoryText() {
    if (!document.body || typeof document.createElement !== 'function' || typeof window.getComputedStyle !== 'function') return false;
    if (!historyTextProbe || !historyTextProbe.parentNode) {
      historyTextProbe = document.createElement('span');
      historyTextProbe.setAttribute('aria-hidden', 'true');
      historyTextProbe.setAttribute('data-history-text-probe', '');
      historyTextProbe.style.cssText = 'position:fixed;left:0;top:0;width:1em;height:1em;font-size:16px;visibility:hidden;pointer-events:none;overflow:hidden;margin:0;padding:0;border:0';
      document.body.appendChild(historyTextProbe);
      if (typeof ResizeObserver !== 'undefined') {
        historyTextObserver?.disconnect();
        historyTextObserver = new ResizeObserver(refreshHistoryTextLayout);
        historyTextObserver.observe(historyTextProbe);
      }
    }
    const textScale = parseFloat(window.getComputedStyle(historyTextProbe).fontSize) / 16 || 1;
    const viewportScale = window.visualViewport?.scale || 1;
    const large = textScale * viewportScale >= LARGE_TEXT_SCALE - 0.001;
    lastLargeText = large;
    document.documentElement.setAttribute('data-history-text-layout', large ? 'large' : 'diagram');
    return large;
  }

  function refreshHistoryTextLayout() {
    if (lastLargeText === null) return;
    const previous = lastLargeText;
    if (largeHistoryText() === previous) return;
    hideTooltip();
    if (typeof state === 'object' && state?.view === 'history' && typeof render === 'function') render();
    const body = document.getElementById('detail-body');
    const dlg = document.getElementById('detail');
    if (!body || !(dlg?.open || document.body.hasAttribute('data-entry-page'))) return;
    const wordSec = body.querySelector('[data-word-history-section]');
    if (wordSec) {
      const wid = wordSec.dataset.wordHistorySection;
      if (wid && typeof W === 'object' && W?.[wid]) wordSec.outerHTML = renderWordHistory(W[wid]);
    } else if (lastDetailRec && body.querySelector('.history-flow-wrap, .history-dtable')) {
      body.innerHTML = renderDetail(lastDetailRec);
    }
  }
  window.addEventListener('resize', refreshHistoryTextLayout);
  window.visualViewport?.addEventListener('resize', refreshHistoryTextLayout);

  function bi(zh, en) {
    return `<span class="bi-zh">${zh}</span><span class="bi-en">${en}</span>`;
  }
  function isEn() {
    return (window.TujiaUI?.language || (document.documentElement.lang === 'en' ? 'en' : 'zh')) === 'en';
  }
  function t(zh, en) {
    return isEn() ? en : zh;
  }
  function escAttr(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function curve(x1, y1, x2, y2) {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  }

  const N_LABELS = {
    TS21: ['他砂', 'Tasha'],
    PJ: ['坡脚', 'Pojiao'],
    '60757': ['坡脚', 'Pojiao'],
    FX: ['拉西峒', 'Laxidong'],
    BJ: ['保靖', 'Baojing'],
    '多谷': ['多谷', 'Duogu'],
    '60823': ['碗米坡', 'Wanmipo'],
    '60756': ['仙仁', 'Xianren'],
    XR: ['仙仁', 'Xianren'],
    BR: ['Brassett', 'Brassett'],
    TS: ['TS', 'TS']
  };
  const S_LABELS = {
    '下都': ['下都', 'Xiadu'],
    '下都（订正）': ['下都', 'Xiadu'],
    CB: ['下都', 'Xiadu'],
    '语保潭溪': ['婆罗寨', 'Poluozhai'],
    '下且己': ['下且己', 'Xiaqieji'],
    CJ: ['下且己', 'Xiaqieji'],
    '婆落寨': ['婆罗寨', 'Poluozhai'],
    '婆罗寨': ['婆罗寨', 'Poluozhai'],
    '向亮南部': ['南部', 'South'],
    '多谷': ['多谷', 'Duogu'],
    TS: ['TS', 'TS'],
    FX: ['拉西峒', 'Laxidong'],
    XR: ['仙仁', 'Xianren'],
    XL: ['小龙热', 'Xiaolongre'],
    '小龙热': ['小龙热', 'Xiaolongre'],
    '他砂词典': ['他砂', 'Tasha'],
    '坡脚词典': ['坡脚', 'Pojiao'],
    '语保龙山': ['坡脚', 'Pojiao'],
    '语保碗米坡': ['碗米坡', 'Wanmipo']
  };

  // Explicit cross-links for 2026 new cognates & compound families
  const EXTRA_FAMILY_LINKS = {
    '2049–2050': ['NT0217'],
    '1057': ['NT0108'],
    '42': ['NT0099'],
    '新增 05': ['NT1211'],
    '新增 07': ['NT0136', 'NT1399'],
    '新增 10': ['NT0821'],
    '新增 12': ['NT0788'],
    '新增 14': ['NT1145'],
    '新增 15': ['NT0760'],
    '新增 18': ['NT1209'],
    '新增 20': ['NT0393'],
    '新增 21': ['NT1156'],
    '新增 22': ['NT0411'],
    '新增 23': ['NT0243'],
    '新增 26': ['NT1798'],
    '新增 28': ['NT1030'],
    '新增 31': ['NT1311'],
    '新增 32': ['NT0387'],
    '新增 34': ['NT1136'],
    '新增 43': ['NT0187'],
    '新增 45': ['NT1977']
  };

  function ensureData() {
    if (typeof D !== 'object' || !D || !Array.isArray(D.reconstructions)) return;
    if (window.HISTORY_REVISIONS) {
      window.HISTORY_REVISIONS.applyRevisions(D);
    }
    if (!pbzNoToId) {
      pbzNoToId = new Map();
      for (const r of D.reconstructions) {
        if (r.no) pbzNoToId.set(String(r.no), r.id);
      }
    }
    const pntEntries = window.PNT_2207?.entries || [];
    if (pntEntries.length && typeof R === 'object' && R && !D._pnt2207Registered) {
      pntById = new Map();
      for (const e of pntEntries) {
        const rec = { ...e, isPNT2207: true };
        R[e.id] = rec;
        // Retired IDs remain valid share links without adding duplicate rows.
        for (const alias of e.aliases || []) R[alias] = rec;
        pntById.set(e.id, rec);
      }
      D._pnt2207Registered = true;
    } else if (!pntById && pntEntries.length) {
      pntById = new Map(pntEntries.map(e => [e.id, R?.[e.id] || e]));
    }

    if (!unifiedCache && D.reconstructions.length) {
      const pbzMap = window.PNT_2207?.pbzMap || {};
      const claimedPnt = new Set();
      const rows = [];

      for (const r of D.reconstructions) {
        const no = String(r.no || '');
        const ids = [...new Set([
          ...(EXTRA_FAMILY_LINKS[no] || []),
          ...((pbzMap[no] || []).map(x => x.id))
        ])];
        const pList = ids.map(id => pntById?.get(id)).filter(Boolean);
        pList.forEach(p => claimedPnt.add(p.id));
        if (pList.length) {
          r.pntLinks = pList.map(p => ({ id: p.id, pnt: p.pf || p.p3, zh: p.zh }));
          if (!r.pnt) r.pnt = pList[0].pf || pList[0].p3;
        }
        rows.push({ kind: 'pbz', pbzRec: r, pntRecs: pList });
      }

      for (const e of pntEntries) {
        if (claimedPnt.has(e.id)) continue;
        rows.push({ kind: 'pnt', pbzRec: null, pntRecs: [pntById?.get(e.id) || e] });
      }
      unifiedCache = rows;
    }
  }

  // ---------- 1. Phylogenetic Cladogram ----------
  function renderPhyloHTML() {
    const n = ui.node;
    if (largeHistoryText()) {
      const item = (id, label, locations = '') => `<button type="button" class="history-tree-item" data-h-tree="${id}" aria-pressed="${n === id}">${label}</button>${locations ? `<span class="history-tree-locations">${locations}</span>` : ''}`;
      return `<nav class="history-phylo history-phylo-list" data-ui-content aria-label="${t('土家语谱系树', 'Bizic Phylogenetic Tree')}">
        <ul><li>${item('pbz', t('原始土家语 PBz', 'Proto-Bizic (PBz)'))}
          <ul><li>${item('pnt', t('原始北部土家语 PNT', 'Proto-Northern (PNT)'))}
            <ul>
              <li>${item('husi', t('福石', 'Husi'), t('他砂 · 坡脚 · 拉西峒 · 小龙热', 'Tasha · Pojiao · Laxidong · Xiaolongre'))}</li>
              <li>${item('sasa', t('沙沙', 'Sasa'), t('碗米坡', 'Wanmipo'))}</li>
              <li>${item('xia', t('厦', 'Xia'), t('仙仁', 'Xianren'))}</li>
            </ul>
          </li><li>${item('south', t('南部土家语', 'Southern Tujia'))}
            <ul><li>${item('south', t('潭溪', 'Tanxi'), t('下都 · 下且己 · 婆罗寨', 'Xiadu · Xiaqieji · Poluozhai'))}</li></ul>
          </li></ul>
        </li></ul>
      </nav>`;
    }
    return `
      <div class="history-phylo" data-ui-content>
        <svg viewBox="0 0 806 118" role="navigation" aria-label="${t('土家语谱系树', 'Bizic Phylogenetic Tree')}">
          <path d="M 176 62 L 210 62 M 210 40 L 210 98 M 210 40 L 244 40 M 210 98 L 244 98" fill="none" stroke="#b89c95" stroke-width="1.6"/>
          <path d="M 428 40 L 458 40 M 458 16 L 458 64 M 458 16 L 488 16 M 458 40 L 488 40 M 458 64 L 488 64" fill="none" stroke="#ccb3ad" stroke-width="1.3"/>
          <path d="M 428 98 L 488 98" fill="none" stroke="#aebcd1" stroke-width="1.3"/>

          <g class="phylo-node ${n === 'pbz' ? 'active' : ''}" data-h-tree="pbz" tabindex="0" role="button">
            <rect class="node-box" x="8" y="44" width="168" height="36" rx="6"/>
            <text x="92" y="67" text-anchor="middle" font-size="14" font-weight="650" fill="#2c2220">${t('原始土家语 PBz', 'Proto-Bizic (PBz)')}</text>
          </g>

          <g class="phylo-node ${n === 'pnt' ? 'active' : ''}" data-h-tree="pnt" tabindex="0" role="button">
            <rect class="node-box" x="244" y="23" width="184" height="34" rx="6"/>
            <text x="336" y="45" text-anchor="middle" font-size="13.5" font-weight="650" fill="#7a2c2f">${t('原始北部土家语 PNT', 'Proto-Northern (PNT)')}</text>
          </g>

          <g class="phylo-node ${n === 'south' ? 'active-south' : ''}" data-h-tree="south" tabindex="0" role="button">
            <rect class="node-box" x="244" y="81" width="184" height="34" rx="6"/>
            <text x="336" y="103" text-anchor="middle" font-size="13.5" font-weight="650" fill="#294e89">${t('南部土家语', 'Southern Tujia')}</text>
          </g>

          <g class="phylo-node ${n === 'husi' ? 'active' : ''}" data-h-tree="husi" tabindex="0" role="button">
            <rect class="node-box" x="488" y="5.5" width="60" height="21" rx="4"/>
            <text x="518" y="20.5" text-anchor="middle" font-size="12.5" font-weight="650" fill="#7a2c2f">${t('福石', 'Husi')}</text>
          </g>
          <text x="558" y="20.5" font-size="12.5" fill="#4f3f3d">${t('他砂 · 坡脚 · 拉西峒 · 小龙热', 'Tasha · Pojiao · Laxidong · Xiaolongre')}</text>

          <g class="phylo-node ${n === 'sasa' ? 'active' : ''}" data-h-tree="sasa" tabindex="0" role="button">
            <rect class="node-box" x="488" y="29.5" width="60" height="21" rx="4"/>
            <text x="518" y="44.5" text-anchor="middle" font-size="12.5" font-weight="650" fill="#7a2c2f">${t('沙沙', 'Sasa')}</text>
          </g>
          <text x="558" y="44.5" font-size="12.5" fill="#4f3f3d">${t('碗米坡', 'Wanmipo')}</text>

          <g class="phylo-node ${n === 'xia' ? 'active' : ''}" data-h-tree="xia" tabindex="0" role="button">
            <rect class="node-box" x="488" y="53.5" width="60" height="21" rx="4"/>
            <text x="518" y="68.5" text-anchor="middle" font-size="12.5" font-weight="650" fill="#7a2c2f">${t('厦', 'Xia')}</text>
          </g>
          <text x="558" y="68.5" font-size="12.5" fill="#4f3f3d">${t('仙仁', 'Xianren')}</text>

          <g class="phylo-node ${n === 'south' ? 'active-south' : ''}" data-h-tree="south" tabindex="0" role="button">
            <rect class="node-box" x="488" y="87.5" width="60" height="21" rx="4"/>
            <text x="518" y="102.5" text-anchor="middle" font-size="12.5" font-weight="650" fill="#294e89">${t('潭溪', 'Tanxi')}</text>
          </g>
          <text x="558" y="102.5" font-size="12.5" fill="#3d5377">${t('下都 · 下且己 · 婆罗寨', 'Xiadu · Xiaqieji · Poluozhai')}</text>
        </svg>
      </div>
    `;
  }

  // ---------- 2. Coordinate Phonological Split-Merge Diagrams ----------
  const RHYME_MAP = {
    pbz: [
      { lbl: '*u',  y: 34,  s: ['s_u'], p: ['p_ibar', 'p_u'] },
      { lbl: '*o',  y: 61,  s: ['s_u'], p: ['p_u'], rev: '*u', tipZh: '唇塞音后他砂 ɨ / 小龙热 ɯ 对 u 分立', tipEn: 'Split from 2020 *u via labial ɨ/ɯ : u' },
      { lbl: '*oC', y: 88,  s: ['s_o'], p: ['p_u'], rev: '*u', tipZh: '北部 u 对南部 o（龙、水瓢、朋友）', tipEn: 'Northern u : Southern o (dragon, ladle, friend)' },
      { lbl: '*ɯ',  y: 115, s: ['s_w'], p: ['p_u'] },

      { lbl: '*i',  y: 150, s: ['s_i'], p: ['p_i'] },
      { lbl: '*iC', y: 177, s: ['s_i'], p: ['p_i', 'p_e'], rev: '*iC + *eC', tipZh: '原齿音后 *iC 与 *m 后 *eC（吹）互补合并', tipEn: 'Merged complementary *iC (coronal) and *eC (*m_)' },
      { lbl: '*ɿ',  y: 204, s: ['s_i'], p: ['p_z'] },

      { lbl: '*e',  y: 239, s: ['s_e'], p: ['p_e', 'p_i'], rev: '*e + (*ie)', tipZh: '并入原 (*ie) 八例及 *ɣe¹ᴴ；删小龙热孤证 *e', tipEn: 'Folds in (*ie) & *ɣe¹ᴴ; drops XL-only sibilant/velar *e' },
      { lbl: '*ɤ',  y: 266, s: ['s_e'], p: ['p_g', 'p_e'], rev: '*ɤ (+齿龈/舌根 *e)', tipZh: '并入齿龈咝音与舌根音后原 *e（药、屎同拟 *sɤ²）', tipEn: 'Absorbs sibilant/velar *e (medicine, feces *sɤ²)' },
      { lbl: '*ɯC', y: 293, s: ['s_w'], p: ['p_g', 'p_e'], rev: '*ɤC', tipZh: '原 *ɤC 改记 *ɯC（像、虫、熟）', tipEn: 'Renamed from 2020 *ɤC (resemble, insect, ripe)' },

      { lbl: '*æ',  y: 328, s: ['s_a'], p: ['p_a'] },
      { lbl: '*ɑ',  y: 355, s: ['s_o'], p: ['p_a'] },
      { lbl: '*ɑC', y: 382, s: ['s_a'], p: ['p_o'] },
      { lbl: '*ɑj', y: 409, s: ['s_e'], p: ['p_ai'], rev: '原缺 (*ɤ)', tipZh: '增设：对应北部 ai ∼ ie 及碗 *tɕʰɑj²、夜 *pʰɑj⁴', tipEn: 'Added: matches Northern ai ∼ ie, bowl *tɕʰɑj², night *pʰɑj⁴' },
      { lbl: '*ɑw', y: 436, s: ['s_au'], p: ['p_au'] },
      { lbl: '*uŋ', y: 463, s: ['s_w'], p: ['p_ung'] }
    ],
    south: [
      { id: 's_u',  lbl: 'u',      y: 48 },
      { id: 's_o',  lbl: 'o',      y: 94 },
      { id: 's_w',  lbl: 'ɯ / ʉ',  y: 140 },
      { id: 's_i',  lbl: 'i / ɿ',  y: 184 },
      { id: 's_e',  lbl: 'ie / e', y: 266 },
      { id: 's_a',  lbl: 'a',      y: 355 },
      { id: 's_au', lbl: 'au / u', y: 436 }
    ],
    pnt: [
      { id: 'p_ibar', lbl: '*ɨ', note: '/ P_', y: 34 },
      { id: 'p_u',    lbl: '*u',      y: 82 },
      { id: 'p_i',    lbl: '*i',      y: 164 },
      { id: 'p_z',    lbl: '*ɿ',      y: 204 },
      { id: 'p_e',    lbl: '*e',      y: 245 },
      { id: 'p_g',    lbl: '*ɤ',      y: 284 },
      { id: 'p_a',    lbl: '*a',      y: 342 },
      { id: 'p_o',    lbl: '*ɔ',      y: 382 },
      { id: 'p_ai',   lbl: '*ɛ',      y: 409 },
      { id: 'p_au',   lbl: '*au',     y: 436 },
      { id: 'p_ung',  lbl: '*uŋ',     y: 463 }
    ]
  };

  const TONE_MAP = [
    { pbz: '*1H', y: 36,  s: '55', pId: 'A1' },
    { pbz: '*1M', y: 72,  s: '33', pId: 'A2' },
    { pbz: '*1L', y: 108, s: '13', pId: 'A2' },
    { pbz: '*2',  y: 144, s: '35', pId: 'B' },
    { pbz: '*3',  y: 180, s: '55', pId: 'C' },
    { pbz: '*4',  y: 216, s: '21', pId: 'C' }
  ];
  const PNT_TONES = [
    { id: 'A1', lbl: '*A1', nVal: '55 · +po⁵⁵', y: 42 },
    { id: 'A2', lbl: '*A2', nVal: '53 · +po²¹', y: 92 },
    { id: 'B',  lbl: '*B',  nVal: '21 / 33',    y: 144 },
    { id: 'C',  lbl: '*C',  nVal: '35 / 13',    y: 198 }
  ];
  const INIT_MAP = [
    { pbz: '*b *d *dz *dʑ *g',           y: 38,  s: 'b d dz dʑ g',      pId: 'unasp' },
    { pbz: '*p *t *ts *tɕ *k',           y: 80,  s: 'p t ts tɕ k',      pId: 'asp' },
    { pbz: '*pʰ *tʰ *tsʰ *tɕʰ *kʰ',      y: 122, s: 'pʰ tʰ tsʰ tɕʰ kʰ', pId: 'asp' },
    { pbz: '*ɹ',                         y: 164, s: 'z',                pId: 'z' },
    { pbz: '*z',                         y: 202, s: 'z / dz',           pId: 'dz' },
    { pbz: '*tɕ *tɕʰ *dʑ · *ȵ', note: '/ _u,ɑ', y: 240, s: 't d · ȵ',    pId: 'depal' }
  ];
  const PNT_INITIALS = [
    { id: 'unasp', lbl: '*b *d *dz *dʑ *g',      y: 38 },
    { id: 'asp',   lbl: '*pʰ *tʰ *tsʰ *tɕʰ *kʰ', y: 101 },
    { id: 'z',     lbl: '*z',                    y: 164 },
    { id: 'dz',    lbl: '*dz',                   y: 202 },
    { id: 'depal', lbl: '*tsʰ *dz · *n',          y: 240 }
  ];
  const PHON_TABS = { rhyme: ['韵母', 'Rhymes'], tone: ['声调', 'Tones'], init: ['声母', 'Initials'] };
  const PHON_COLUMNS = {
    south: ['南部', 'Southern'], pbz: ['原始土家语', 'Proto Bizic'],
    pnt: ['PNT', 'PNT'], north: ['北部', 'Northern']
  };

  // Buttons stay at a readable size while the SVG connectors stretch to fit.
  function renderPhonChart() {
    const tab = ui.phonTab;
    const height = { rhyme: 486, tone: 242, init: 268 }[tab];
    const selected = col => ui.phonFilters.get(`${tab}.${col}`);
    const isSeparator = token => token === '/' || token === '·';
    const tokens = node => node.lbl.split(' ');
    const active = (col, node) => tokens(node).some(value => selected(col)?.has(value));

    function nodeGroup(col, node, rowId = '', secondary = false) {
      const name = t(...PHON_COLUMNS[col]);
      const tip = node.rev ? `data-rev-tip="1" data-tip-orig="Zhou (2020): ${escAttr(node.rev)}" data-tip-zh="${escAttr(node.tipZh)}" data-tip-en="${escAttr(node.tipEn)}"` : '';
      const parts = tokens(node);
      const buttons = parts.map((value, i) => {
        if (isSeparator(value)) return `<span aria-hidden="true">${value}</span>`;
        const label = `${name} ${t(...PHON_TABS[tab])} ${value}`;
        return `<button type="button" class="phon-node history-ipa" id="phon-${col}-${node.y}-${i}${rowId}"
          data-h-col="${col}" data-h-pkey="${value}" aria-label="${label}"
          aria-pressed="${!!selected(col)?.has(value)}" ${tip}>${value}</button>`;
      }).join('');
      return `<div class="phon-group${parts.length > 4 ? ' phon-wrap' : ''}${secondary ? ' phon-secondary' : ''}"${rowId ? '' : ` style="top:${100 * node.y / height}%"`}>${buttons}${node.note ? `<span>${node.note}</span>` : ''}</div>`;
    }

    function column(col, nodes) {
      return `<div class="phon-column phon-${col}">
        <div class="phon-heading">${t(...PHON_COLUMNS[col])}</div>
        ${nodes.map(node => nodeGroup(col, node)).join('')}
      </div>`;
    }

    function listCell(col, edges, rowId) {
      return `<div class="phon-list-cell phon-${col}">
        <div class="phon-heading">${t(...PHON_COLUMNS[col])}</div>
        ${edges.map(([node, secondary], i) => nodeGroup(col, node, rowId + '-' + i, secondary)).join('')}
      </div>`;
    }

    function flows(from, to, edges) {
      // When both endpoints are constrained, emphasize only their shared paths.
      const constrained = selected(from) || selected(to);
      return `<svg class="phon-flow" aria-hidden="true" viewBox="0 0 100 ${height}" preserveAspectRatio="none">
        ${edges.map(([a, b, dashed]) => {
          const on = (!selected(from) || active(from, a)) && (!selected(to) || active(to, b));
          return `<path d="${curve(0, a.y, 100, b.y)}" fill="none" stroke="${from === 'south' ? '#294e89' : '#923729'}"
            vector-effect="non-scaling-stroke" ${dashed ? 'stroke-dasharray="3 2.5"' : ''}
            stroke-width="${constrained && on ? 2.5 : 1.25}" opacity="${!constrained ? 0.45 : on ? 0.95 : 0.1}"/>`;
        }).join('')}
      </svg>`;
    }

    let south, pbz, pnt, left, right;
    if (tab === 'rhyme') {
      ({ south, pbz, pnt } = RHYME_MAP);
      left = pbz.flatMap(r => r.s.map(id => [south.find(s => s.id === id), r]));
      right = pbz.flatMap(r => r.p.map((id, i) => [r, pnt.find(p => p.id === id), i > 0]));
    } else {
      const rows = tab === 'tone' ? TONE_MAP : INIT_MAP;
      south = rows.map(r => ({ y: r.y, lbl: r.s }));
      pbz = rows.map(r => ({ y: r.y, lbl: r.pbz, note: r.note }));
      pnt = tab === 'tone' ? PNT_TONES : PNT_INITIALS;
      left = rows.map((r, i) => [south[i], pbz[i]]);
      right = rows.map((r, i) => [pbz[i], pnt.find(p => p.id === r.pId)]);
    }
    const north = tab === 'tone' ? pnt.map(p => ({ y: p.y, lbl: p.nVal })) : null;
    if (largeHistoryText()) {
      return `<div class="history-phon-list">
        ${pbz.map((r, i) => {
          const rowId = '-row' + i;
          const fromSouth = left.filter(([, b]) => b === r).map(([s]) => [s, false]);
          const toPnt = right.filter(([b]) => b === r).map(([, p, dashed]) => [p, dashed]);
          const toNorth = north ? toPnt.map(([p]) => [north[pnt.indexOf(p)], false]) : [];
          return `<div class="phon-list-row">
            ${listCell('south', fromSouth, rowId)}
            ${listCell('pbz', [[r, false]], rowId)}
            ${listCell('pnt', toPnt, rowId)}
            ${north ? listCell('north', toNorth, rowId) : ''}
          </div>`;
        }).join('')}
      </div>`;
    }
    return `<div class="history-phon-chart chart-${tab}" style="--chart-height:${height}px">
      ${column('south', south)}${flows('south', 'pbz', left)}
      ${column('pbz', pbz)}${flows('pbz', 'pnt', right)}${column('pnt', pnt)}
      ${north ? flows('pnt', 'north', pnt.map((p, i) => [p, north[i]])) + column('north', north) : ''}
    </div>`;
  }

  function renderPhonologySection(count) {
    const tabs = Object.entries(PHON_TABS).map(([tab, title]) => {
      const n = Object.keys(PHON_COLUMNS).reduce((sum, col) => sum + (ui.phonFilters.get(`${tab}.${col}`)?.size || 0), 0);
      return `<button type="button" role="tab" data-h-phon="${tab}" aria-selected="${ui.phonTab === tab}">${bi(...title)}${n ? ` <b>${n}</b>` : ''}</button>`;
    }).join('');
    return `
      <section data-ui-content>
        <div class="history-sec-bar">
          <h2>${bi('音系分合', 'Phonological Evolution')}</h2>
          <div class="history-coord-tabs" role="tablist">${tabs}</div>
        </div>
        <div class="history-phon-stage">
          <div class="phon-toolbar">
            ${ui.phonFilters.size
              ? `<span role="status">${bi(`匹配 ${count.toLocaleString()} 条`, `${count.toLocaleString()} ${count === 1 ? 'matching set' : 'matching sets'}`)}</span>
                 <button type="button" class="history-reset-btn" id="history-reset-phon">${bi('清除筛选', 'Clear filters')}</button>`
              : bi('点选音素筛选词语。同列取并集，跨列或跨表取交集。', 'Select sounds to filter. Match any in a column, all across columns and charts.')}
          </div>
          <div class="history-phon-scroll">${renderPhonChart()}</div>
        </div>
      </section>
    `;
  }

  // ---------- 3. Unified Stratum-Aligned Comparative Lexicon ----------
  const BRANCH_KEYS = {
    husi: ['TS21', 'PJ', 'FX', '60757', 'BR', 'XL', 'TS', '他砂词典', '坡脚词典', '小龙热', '多谷', '语保龙山'],
    sasa: ['60823', 'WM', '语保碗米坡'],
    xia:  ['60756', 'XR', '语保仙仁']
  };

  function rowHasBranch(pbzRec, pntRecs, keys) {
    if (pntRecs?.some(p => p.r && keys.some(k => p.r[k]))) return true;
    if (pbzRec) {
      const merged = { ...(pbzRec.reflexes || {}), ...(pbzRec.extraReflexes || {}) };
      return keys.some(k => merged[k] && !String(merged[k]).startsWith('#'));
    }
    return false;
  }

  // Calibrated PNT -> Northern sound-law evaluator (subset match: d=0 only if present, else d<=1)
  const PNT_INITS_H = ['tsʰ','tɕʰ','ts','tɕ','dz','dʑ','pʰ','tʰ','kʰ','p','b','t','d','k','g','m','n','ȵ','ŋ','l','s','z','ɕ','ʑ','x','ɣ','Ø','ʔ'];
  const ATT_INITS_H = ['tsʰ','tɕʰ','tʂʰ','ts','tɕ','tʂ','dz','dʑ','dʐ','pʰ','tʰ','kʰ','p','b','t','d','k','g','m','n','ȵ','ŋ','l','s','z','ɕ','ʑ','ʂ','ʐ','x','ɣ','h','ɦ','ɸ','f','v','w','j','ʔ','r','ɹ'];
  const SOUTH_INITS = [...ATT_INITS_H, 'ʕ', 'ħ'];
  const normLawIPA = s => String(s || '')
    .replace(/ʦ/g, 'ts').replace(/ʨ/g, 'tɕ').replace(/ǳ/g, 'dz').replace(/ʥ/g, 'dʑ')
    .replace(/ɲ/g, 'ȵ').replace(/ɳ/g, 'ȵ').replace(/ɡ/g, 'g')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)]);

  function parsePntSyls(pf) {
    const s = normLawIPA(pf).replace(/^\*/, '').split(/[/／]/)[0].trim();
    const out = [];
    for (let p of s.split('-').filter(Boolean)) {
      const tm = p.match(/(\([ᴬᴮᶜ₁₂~]+\)|[ᴬᴮᶜ][₁₂]?)$/);
      const tones = new Set();
      if (tm) {
        for (const ch of tm[1]) {
          if (ch === 'ᴬ') tones.add('A');
          else if (ch === 'ᴮ') tones.add('B');
          else if (ch === 'ᶜ') tones.add('C');
        }
        p = p.slice(0, p.length - tm[0].length);
      }
      let init = '';
      for (const ci of PNT_INITS_H) { if (p.startsWith(ci)) { init = ci; p = p.slice(ci.length); break; } }
      if ((!p || p === '\u0329') && (init === 'ŋ' || init === 'm' || init === 'n')) p = init + p;
      out.push({ init: init || 'Ø', rhyme: p, tones });
    }
    return out;
  }

  // A quoted example can qualify a reading. Keep its context out of the IPA
  // and never rank it against the citation form as a competing variant.
  const contextNote = /\s+in\s+(?=')/;
  function normalizeReflexNotes(raw) {
    return String(raw || '').replace(/''(?=[\u4e00-\u9fff])/g, "'");
  }

  function parseAttSyls(v, initials = ATT_INITS_H) {
    let s = normLawIPA(normalizeReflexNotes(v).replace(contextNote, ' ')).replace(/'[^']*'/g, '').replace(/\[[^\]]*\]/g, '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').replace(/[;；,，。?？]/g, ' ').trim();
    s = s.replace(/(\d{2})-\d{2}/g, '$1');
    const syls = [];
    const re = /([^\d\s\-·]+)(\d{1,3})?/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      let seg = m[1].trim(), tone = m[2] || '';
      if (!seg) continue;
      let init = '';
      for (const ci of initials) { if (seg.startsWith(ci)) { init = ci; seg = seg.slice(ci.length); break; } }
      if ((!seg || seg === '\u0329') && (init === 'm' || init === 'n' || init === 'ŋ')) { seg = init + seg; init = 'Ø'; }
      syls.push({ init: init || 'Ø', rhyme: seg, tone });
    }
    return syls;
  }

  function pntInitOk(pi, pr, ai, ar) {
    if (pi === ai) return true;
    if (pr === 'm\u0329') return ['p','b','m','Ø'].includes(ai);
    if (pr === 'ŋ\u0329') return ['Ø','ʔ','w','ɣ','ŋ','m','n'].includes(ai);
    const dv = { b: ['p','b'], d: ['t','d'], g: ['k','g'], dz: ['ts','dz'], dʑ: ['tɕ','dʑ'] };
    if (dv[pi] && dv[pi].includes(ai)) return true;
    const isFront = /^[iɪj]|^e|^ɛ/.test(pr) || /^[iɪj]/.test(ar);
    if (isFront) {
      if (pi === 'ts' && (ai === 'tɕ' || ai === 'ts')) return true;
      if (pi === 'tsʰ' && (ai === 'tɕʰ' || ai === 'tsʰ')) return true;
      if (pi === 'dz' && (ai === 'dʑ' || ai === 'tɕ' || ai === 'ts' || ai === 'dz')) return true;
      if (pi === 's' && (ai === 'ɕ' || ai === 's')) return true;
      if (pi === 'z' && (ai === 'ʑ' || ai === 'j' || ai === 'z')) return true;
    }
    if (pi === 'tɕ' && ai === 'ts') return true;
    if (pi === 'tɕʰ' && ai === 'tsʰ') return true;
    if (pi === 'dʑ' && (ai === 'tɕ' || ai === 'dʑ' || ai === 'ts' || ai === 'dz')) return true;
    if (pi === 'ɕ' && (ai === 's' || ai === 'x')) return true;
    if (pi === 'ʑ' && (ai === 'z' || ai === 'j' || ai === 'Ø')) return true;
    if (pi === 'n' && (ai === 'l' || ai === 'ȵ')) return true;
    if (pi === 'l' && (ai === 'n' || ai === 'ȵ')) return true;
    if (pi === 'ȵ' && (ai === 'n' || ai === 'l' || ai === 'ŋ' || ai === 'j')) return true;
    if (pi === 'Ø' && ['ʔ','j','w','ɣ','ŋ','v','ʑ','h','ɦ'].includes(ai)) return true;
    if (pi === 'ʔ' && ['Ø','j','w','ɣ','ŋ','ʔ'].includes(ai)) return true;
    if (pi === 'ɣ' && ['Ø','ʔ','h','ɦ','x','g','j','w','ŋ','r','z'].includes(ai)) return true;
    if (pi === 'x' && ['h','ɸ','f','ɕ','ɣ'].includes(ai)) return true;
    if (pi === 'ŋ' && ['Ø','ʔ','ȵ','n','ɣ','w'].includes(ai)) return true;
    if (pi === 'z' && ['ʑ','ʐ','r','ɹ','j','dz','ts'].includes(ai)) return true;
    return false;
  }

  function pntRhymeOk(pi, pr, ar, loc) {
    if (pr === ar) return true;
    if (pr === 'm\u0329') return ['m\u0329','m','u','ɨ','ɯ','i','o','ɔ','ə','ɤ'].includes(ar);
    if (pr === 'ŋ\u0329') return ['ŋ\u0329','ŋ','eŋ','uŋ','ũ','ẽ','ɜ̃','ɔ̃','ɤŋ','en','əŋ','ɘŋ','ən','an','ĩ','iŋ','oŋ','ɔŋ'].includes(ar);
    const isVelar = ['k','kʰ','g','x','ɣ','ŋ'].includes(pi);
    const isLabial = ['p','pʰ','b','m'].includes(pi);
    const isXia = /^(60756|XR|仙仁|语保仙仁|xianren)$/.test(loc);
    const isWanmi = /^(60823|WM|语保碗米坡|wanmipo)$/.test(loc);
    if (pr === 'a') return ['a','ɑ','ia','ua','ɐ','æ','ə'].includes(ar);
    if (/^(ã|an|aŋ)$/.test(pr)) return ['ã','an','aŋ','ɑŋ','ɑn','ãŋ','iã','ian','iaŋ','uã','uan','uaŋ','a','æ̃','en','eŋ','əŋ','ən'].includes(ar);
    if (pr === 'ɔ' || pr === 'o') return ['o','ɔ','uo','uɔ','ɤ','ə','ou','əu','au','u','io','iɔ','oŋ','ɔŋ'].includes(ar);
    if (/^(ɔ̃|oŋ|ɔŋ)$/.test(pr)) return ['ɔ̃','õ','oŋ','ɔŋ','uŋ','ũ','uɔ̃','uoŋ','on','ɔn','o','ɔ','aŋ','ɑŋ'].includes(ar);
    if (pr === 'uŋ' || pr === 'ũ') return ['uŋ','ũ','oŋ','ɔŋ','õ','ɔ̃','un','uən','əŋ','u','iŋ','in','iuŋ','yŋ','ioŋ'].includes(ar);
    if (/^(iŋ|ĩ|in)$/.test(pr)) return ['iŋ','ĩ','in','ieŋ','iən','əŋ','ən','eŋ','en','ẽ','ɜ̃','uŋ','ĩŋ','i','yŋ'].includes(ar);
    if (/^(eŋ|ẽ|en|əŋ|ən)$/.test(pr)) return ['eŋ','ẽ','en','əŋ','ən','ɜ̃','ɘŋ','iŋ','ĩ','in','ieŋ','iẽ','uŋ','ũ','aŋ','an','ã','ɤ̃','ɛ̃'].includes(ar);
    if (pr === 'u') return ['u','ɯ','ɨ','ʊ','ou','əu','uo','o','ɔ','y','iu','uŋ','ũ','ei','əi'].includes(ar);
    if (pr === 'ɨ') return ['ɨ','ɯ','u','ei','əi','ɤ','ə','i','ɿ','ʊ'].includes(ar);
    if (pr === 'i') {
      if (['ts','tsʰ','dz','s','z'].includes(pi) && ['i','ɿ','ɨ','ɯ','ɪ','ie','iɛ','e','ei'].includes(ar)) return true;
      if (isVelar && isXia && ['ə','ɤ','ɯ','ɨ'].includes(ar)) return true;
      if (isVelar && isWanmi && ['ɤe','ɯe','ə','ɨ','ɯ'].includes(ar)) return true;
      return ['i','ɪ','ɨ','ɯ','ie','iɛ','e','ei','y','ɿ','iu','iə'].includes(ar);
    }
    if (pr === 'ɿ') return ['ɿ','i','ɨ','ɯ','ɪ','ʅ'].includes(ar);
    if (pr === 'e') return ['e','ie','iɛ','ɛ','ɤ','ə','ɤe','ɯe','ɨe','ei','i','ɨ','ɯ','əi','ue','uɛ','ia','ai'].includes(ar);
    if (pr === 'ɤ') {
      if (isLabial && isXia && ['ɔ','o'].includes(ar)) return true;
      return ['ɤ','e','ə','ie','iɛ','ɛ','ɤe','ɯe','ɨe','əu','ou','ɘ','o','uɤ','ue','ɨ','ɯ','ei','i'].includes(ar);
    }
    if (pr === 'ɛ' || pr === 'ai') return ['ai','ae','ɛ','e','ie','iɛ','ei','ɤe','ɯe','ɨe','a','i','ɤ','ə','uai','uei','iai'].includes(ar);
    if (pr === 'au') return ['au','ɑu','ao','ou','əu','ɔ','o','iau','iu','u','a','ɤu'].includes(ar);
    if (pr === 'ia') return ['ia','iɛ','ie','a','ja','iɑ','e','ɛ'].includes(ar);
    if (/^(iã|ian|iaŋ)$/.test(pr)) return ['iã','ian','iaŋ','iɑŋ','iɛ̃','iẽ','ien','ieŋ','ã','an','aŋ','iŋ','in','ĩ'].includes(ar);
    if (/^(iau|iu|iəu)$/.test(pr)) return ['iau','iu','iou','iəu','au','ou','əu','io','iɔ','u','y','ie','iɛ'].includes(ar);
    if (pr === 'ie' || pr === 'iɛ') return ['ie','iɛ','e','ɛ','i','ia','ɤ','ə','ei','ai','ɯe'].includes(ar);
    if (pr === 'io' || pr === 'iɔ') return ['io','iɔ','o','ɔ','uo','iu','iau','ie','iɛ','y'].includes(ar);
    if (pr === 'ua') return ['ua','wa','a','uɑ','uo','o','ɔ','ue'].includes(ar);
    if (/^(uã|uan|uaŋ)$/.test(pr)) return ['uã','uan','uaŋ','uɑŋ','ã','an','aŋ','oŋ','ɔŋ','uŋ','ũ'].includes(ar);
    if (pr === 'uai') return ['uai','ai','ae','ue','uɛ','uei','ui','ɛ','e'].includes(ar);
    if (/^(ue|uɛ|ui|uei)$/.test(pr)) return ['ue','uɛ','ui','uei','ei','e','ɛ','ie','iɛ','u','i','ɯe','ɤe','uo','o'].includes(ar);
    if (pr === 'uo') return ['uo','o','ɔ','uɔ','u','ou','əu','ɤ'].includes(ar);
    if (pr === 'ei' || pr === 'əi') return ['ei','əi','e','i','ai','ie','iɛ','ui','uei','ɨ','ɯ','ɤ'].includes(ar);
    if (pr === 'ou' || pr === 'əu') return ['ou','əu','u','o','ɔ','au','ɤ','ə','iu'].includes(ar);
    return (/[\u0303nŋ]$/.test(pr) || pr.includes('\u0303')) && (/[\u0303nŋ]$/.test(ar) || ar.includes('\u0303')) && pr[0] === ar[0];
  }

  function pntToneOk(pntTones, t, loc, isMulti) {
    if (!pntTones.size || !t) return true;
    const isWanmi = /^(60823|WM|语保碗米坡|wanmipo)$/.test(loc);
    const isBJ = /^(BJ|保靖|baojing)$/.test(loc);
    const isXia = /^(60756|XR|仙仁|语保仙仁|xianren)$/.test(loc);
    const isPojiaoY = /^(60757|语保龙山|pojiao)$/.test(loc);
    for (const pt of pntTones) {
      if (pt === 'A') {
        if (['55','53','51','54','44'].includes(t)) return true;
        if ((isXia || isPojiaoY || isWanmi) && t === '33') return true;
        if (isBJ && isMulti && ['21','35'].includes(t)) return true;
      }
      if (pt === 'B') {
        if (['21','22','11','31'].includes(t)) return true;
        if ((isXia || isWanmi || isPojiaoY) && t === '33') return true;
        if ((isXia || isWanmi) && isMulti && ['55','53','13'].includes(t)) return true;
        if (isBJ && isMulti && ['55','53'].includes(t)) return true;
      }
      if (pt === 'C') {
        if (['35','24','25','45'].includes(t)) return true;
        if (isWanmi && ['13','33','31','55'].includes(t)) return true;
        if (isXia && ['33','35','54','53','55'].includes(t)) return true;
      }
    }
    return false;
  }

  function evalNorthVariant(pntSyls, attSyls, loc) {
    const N = pntSyls.length, M = attSyls.length;
    if (!N || !M) return { dist: 99, exactLen: false };
    if (M < N) return { dist: (N - M) * 3, exactLen: false };
    const isMulti = M > 1 || N > 1;
    let best = 999;
    for (let i = 0; i <= M - N; i++) {
      let d = 0;
      for (let j = 0; j < N; j++) {
        const ps = pntSyls[j], as = attSyls[i + j];
        if (!pntInitOk(ps.init, ps.rhyme, as.init, as.rhyme)) d++;
        if (!pntRhymeOk(ps.init, ps.rhyme, as.rhyme, loc)) d++;
        if (!pntToneOk(ps.tones, as.tone, loc, isMulti)) d++;
      }
      if (d < best) best = d;
    }
    return { dist: best, exactLen: M === N };
  }

  function filterNorthVariantsByPNT(raw, pntForm, loc) {
    const s = String(raw || '').trim();
    if (!s || !pntForm) return s;
    if (contextNote.test(s)) return s.replace(/[;；]\s*/g, ';\n');
    const vars = s.split(/\s*(?:[/／;；]|\n)\s*/).map(x => x.trim()).filter(Boolean);
    if (vars.length <= 1) return s;
    // Keep explicit pronoun case doublets (nom. / acc.) intact
    if (/\(nom\.\)/i.test(s) && /\(acc\.\)/i.test(s)) return s;
    const pSyls = parsePntSyls(pntForm);
    if (!pSyls.length) return s;
    const scored = vars.map((v, idx) => ({ v, idx, ...evalNorthVariant(pSyls, parseAttSyls(v), loc) }));
    const has0 = scored.some(x => x.dist === 0);
    const keep = has0 ? scored.filter(x => x.dist === 0) : scored.filter(x => x.dist <= 1);
    if (!keep.length) return s;
    keep.sort((a, b) => (a.exactLen === b.exactLen ? a.idx - b.idx : a.exactLen ? -1 : 1));
    return keep.map(x => x.v).join(' / ');
  }

  function pickNorthPairs(pbzRec, pntItem) {
    const out = [];
    const pntForm = pntItem ? (pntItem.pf || pntItem.p3) : (pbzRec?.pntLinks?.[0]?.pnt || pbzRec?.pnt || '');
    const pntOrder = ui.node === 'sasa'
      ? ['60823', 'TS21', 'PJ', '60756', 'FX', '60757', 'BR']
      : ui.node === 'xia'
        ? ['60756', 'XR', 'TS21', 'PJ', '60823', 'FX', '60757', 'BR']
        : ui.node === 'husi'
          ? ['TS21', 'PJ', 'FX', '60757', 'BR', '60823', '60756']
          : ['TS21', 'PJ', '60823', '60756', 'FX', '60757', 'BR'];
    const pbzOrder = ui.node === 'sasa'
      ? ['语保碗米坡', '他砂词典', '坡脚词典', '小龙热', 'XL', 'TS', 'FX', 'XR', '多谷', '语保龙山']
      : ui.node === 'xia'
        ? ['XR', '语保仙仁', '他砂词典', '坡脚词典', '小龙热', 'XL', 'TS', 'FX', '多谷', '语保龙山']
        : ['他砂词典', '坡脚词典', '小龙热', 'XL', 'FX', '多谷', '语保龙山', 'TS', 'XR', '语保碗米坡'];

    if (pntItem?.r) {
      if (pntItem.witnesses) pntOrder.push('多谷', 'BJ');
      for (const k of pntOrder) {
        if (pntItem.r[k] && out.length < 3) {
          const lbl = k === '60757' && pntItem.witnesses ? t('龙山', 'Longshan') : (N_LABELS[k] || [k, k])[isEn() ? 1 : 0];
          if (!out.some(x => x[0] === lbl)) out.push([lbl, pntItem.r[k]]);
        }
      }
      if (out.length && ui.node !== 'sasa' && ui.node !== 'xia') return out;
    }
    if (pbzRec) {
      const merged = { ...(pbzRec.reflexes || {}), ...(pbzRec.extraReflexes || {}) };
      for (const k of pbzOrder) {
        const val = merged[k];
        if (val && !String(val).startsWith('#')) {
          const lbl = (S_LABELS[k] || [k, k])[isEn() ? 1 : 0];
          const filtered = filterNorthVariantsByPNT(val, pntForm, k);
          if (!out.some(x => x[0] === lbl)) {
            if ((ui.node === 'sasa' && k === '语保碗米坡') || (ui.node === 'xia' && (k === 'XR' || k === '语保仙仁'))) {
              out.unshift([lbl, filtered.split('\n')[0]]);
            } else if (out.length < 3) {
              out.push([lbl, filtered.split('\n')[0]]);
            }
          }
        }
      }
    }
    return out.slice(0, 3);
  }

  function pickSouthPairs(pbzRec) {
    if (!pbzRec) return [];
    const out = [];
    const merged = { ...(pbzRec.reflexes || {}), ...(pbzRec.extraReflexes || {}) };
    for (const k of ['下都（订正）', '下都', 'CB', '语保潭溪', '婆落寨', '下且己', 'CJ', '向亮南部']) {
      const val = merged[k];
      if (val && !String(val).startsWith('#') && out.length < 2) {
        const lbl = (S_LABELS[k] || [k, k])[isEn() ? 1 : 0];
        if (!out.some(x => x[0] === lbl)) out.push([lbl, String(val).split('\n')[0]]);
      }
    }
    return out;
  }

  function cleanFlowIPA(raw) {
    let s = normalizeReflexNotes(raw).split('\n')[0];
    s = s.replace(contextNote, ' ').replace(/\s*'[^']*'/g, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s*（[^）]*）/g, '').replace(/\s*\([^)]*\)/g, '');
    // Some cells end in an unquoted gloss or a Chinese transcription.
    s = s.replace(/\s+[\u4e00-\u9fff]+(?=[;；,，\s]*$)/, '').replace(/[;；,，\s]+$/g, '').trim();
    if (s.length > 18 && s.includes('/')) {
      const first = s.split(/\s*[/／]\s*/)[0].trim();
      if (first) s = first;
    }
    return s;
  }

  function formatDialectText(raw, enMode) {
    let s = normalizeReflexNotes(raw).trim();
    s = s.replace(/;\s*$/gm, '').replace(/;\s+(?=')/g, ' ');
    s = s.replace(/(\s+in\s+)?'([^']*)'/g, (_, context, inner) => {
      const m = inner.match(/^([^()]+?)\s*\(([^()]+)\)$/);
      if (m) {
        const a = m[1].trim(), b = m[2].trim();
        const aHasZh = /[\u4e00-\u9fff]/.test(a), bHasZh = /[\u4e00-\u9fff]/.test(b);
        if (aHasZh !== bHasZh) {
          const [zh, en] = aHasZh ? [a, b] : [b, a];
          const gloss = enMode ? en : zh;
          if (context) return enMode ? ` (in “${gloss}”)` : `（“${gloss}”中）`;
          return enMode ? `(${gloss})` : `（${gloss}）`;
        }
      }
      if (context) return enMode ? ` (in “${inner.trim()}”)` : `（“${inner.trim()}”中）`;
      const hasZh = /[\u4e00-\u9fff]/.test(inner);
      const hasLat = /[a-zA-Z]/.test(inner);
      if (hasLat && !hasZh) return enMode ? `(${inner.trim()})` : '';
      if (hasZh && !hasLat) return enMode ? '' : `（${inner.trim()}）`;
      return `(${inner.trim()})`;
    });
    if (!enMode) s = s.replace(/\s*\[[^\]\u4e00-\u9fff]*\]/g, '');
    return s.replace(/[ \t]{2,}/g, ' ').replace(/\s+;/g, ';').replace(/;\s*$/gm, '').trim();
  }

  function formatDialectHTML(raw) {
    const zh = formatDialectText(raw, false);
    const en = formatDialectText(raw, true);
    return zh === en ? E(zh) : bi(E(zh), E(en));
  }

  function pairsHTML(pairs) {
    if (!pairs.length) return '<span class="h-empty">—</span>';
    return `<div class="h-dialects">${pairs.map(([l, v]) => `<span class="h-dpair"><b>${E(l)}</b><span class="history-ipa">${E(cleanFlowIPA(v) || v)}</span></span>`).join('')}</div>`;
  }

  function pbzCellHTML(r) {
    if (!r) return '<span class="h-empty">—</span>';
    if (r.revStatus === 'withdrawn') {
      return `<button type="button" class="h-proto-btn" data-open="${E(r.id)}"><span class="history-ipa rev-withdrawn" tabindex="0" data-rev-tip="1" data-tip-orig="Zhou (2020): ${escAttr(r.origProto)}" data-tip-zh="${escAttr(r.reasonZh)}" data-tip-en="${escAttr(r.reasonEn)}">${reconstructionForm(r.origProto || '—')}</span></button>`;
    }
    const formHtml = reconstructionForm(r.proto || '—');
    if (r.protoChanged || r.revStatus === 'revised' || r.revStatus === 'amended') {
      const orig = r.origProto ? `Zhou (2020): ${r.origProto}` : 'Zhou (2020)';
      return `<button type="button" class="h-proto-btn" data-open="${E(r.id)}"><span class="h-pbz-form rev-diff" data-rev-tip="1" data-tip-orig="${escAttr(orig)}" data-tip-zh="${escAttr(r.reasonZh)}" data-tip-en="${escAttr(r.reasonEn)}">${formHtml}</span></button>`;
    }
    return `<button type="button" class="h-proto-btn h-pbz-form" data-open="${E(r.id)}">${formHtml}</button>`;
  }

  function pntFormBtn(p, parentZh, showSub) {
    const pf = reconstructionForm(p.pf || p.p3);
    const hasTip = p.sa || p.sal || p.ta;
    const tipOrig = hasTip ? `3-Class: ${p.p3}${p.sal ? ' · alt: ' + p.sal : ''}` : '';
    const tipZh = [p.scu, p.pl, p.iss].filter(Boolean).join('；');
    const inner = hasTip
      ? `<span class="h-pnt-form rev-diff" data-rev-tip="1" data-tip-orig="${escAttr(tipOrig)}" data-tip-zh="${escAttr(tipZh)}" data-tip-en="${escAttr(tipOrig)}">${pf}</span>`
      : `<span class="h-pnt-form">${pf}</span>`;
    const btn = p.id
      ? `<button type="button" class="h-proto-btn" data-open="${E(p.id)}">${inner}</button>`
      : inner;
    const sub = showSub && p.zh && p.zh !== parentZh ? `<span class="h-subgloss">${E(p.zh)}</span>` : '';
    return sub ? `<span class="h-pnt-head">${btn}${sub}</span>` : btn;
  }

  // Cache each column only when it is used. Filters intersect at the level
  // of the comparative row, including all its syllables and linked PNT forms.
  function phonValues(row, col) {
    row.phonValues ||= {};
    if (row.phonValues[col]) return row.phonValues[col];
    const sounds = { init: new Set(), rhyme: new Set(), tone: new Set() };
    const r = row.pbzRec;
    const ps = row.pntRecs;
    if (col === 'pbz') {
      // Joined forms can lack a hyphen. Keep affricates, aspiration and
      // closed rhymes intact, and include alternatives such as *b[o/oC]ᵀ.
      const proto = normLawIPA(r?.proto).replace(/[\[\]]/g, '');
      const parts = /(dz|dʑ|tsʰ?|tɕʰ?|[ptk]ʰ?|[bdgzɹȵ])|(ɑ[jwC]|uŋ|[oiɯɤ]C|ai|[iɿuɑæɯeɤo])|(1[ᴴᴹᴸ]|[234])/gu;
      for (const [, init, rhyme, tone] of proto.matchAll(parts)) {
        if (init) sounds.init.add('*' + init);
        if (rhyme) sounds.rhyme.add('*' + (rhyme === 'ai' ? 'ɑj' : rhyme === 'ɤC' ? 'ɯC' : rhyme));
        if (tone) sounds.tone.add('*' + tone.replace('ᴴ', 'H').replace('ᴹ', 'M').replace('ᴸ', 'L'));
      }
    } else if (col === 'pnt') {
      const forms = ps.length ? ps.map(p => p.pf || p.p3) : [r?.pnt];
      for (const form of forms) {
        if (!form) continue;
        for (const variant of form.split(/[/／]/)) {
          for (const syl of parsePntSyls(variant.trim().replace(/\?/g, ''))) {
            sounds.init.add('*' + syl.init);
            sounds.rhyme.add('*' + syl.rhyme);
          }
        }
        // Unsubscripted A does not identify either A1 or A2.
        for (const tone of form.match(/ᴬ₁|ᴬ₂|ᴮ|ᶜ/g) || []) {
          sounds.tone.add({ 'ᴬ₁': '*A1', 'ᴬ₂': '*A2', 'ᴮ': '*B', 'ᶜ': '*C' }[tone]);
        }
      }
    } else {
      const south = col === 'south';
      const readings = new Set();
      for (const [key, val] of Object.entries({ ...r?.reflexes, ...r?.extraReflexes })) {
        const loc = PAPER_KEY_TO_LOC[key] || PAPER_KEY_TO_LOC[key.split(/[ （]/)[0]];
        if (!loc && key !== '向亮北部' && key !== 'LXD {TS}') continue;
        if (SOUTH_LOC_SET.has(loc) === south) readings.add(val);
      }
      if (!south) {
        for (const p of ps) {
          for (const val of Object.values(p.r || {})) readings.add(val);
          // The following particle is recorded separately from lexical tones.
          for (const po of p.pl?.match(/po(?:⁵⁵|²¹)/g) || []) sounds.tone.add('+' + po);
        }
      }
      for (const val of readings) {
        let ipa = cleanPaperVal(val).replace(/[/／~～∼、]/g, ' ');
        if (south) ipa = ipa.replace(/([ptk])h/g, '$1ʰ').replace(/̬/g, '');
        if (!ipa) continue;
        for (const syl of parseAttSyls(ipa, south ? SOUTH_INITS : ATT_INITS_H)) {
          if (south) {
            sounds.init.add(syl.init);
            sounds.rhyme.add(syl.rhyme);
          }
          if (syl.tone) sounds.tone.add(syl.tone);
        }
      }
    }
    row.phonValues[col] = sounds;
    return sounds;
  }

  function matchesPhonFilters(row) {
    for (const [group, values] of ui.phonFilters) {
      const [tab, col] = group.split('.');
      const found = phonValues(row, col)[tab];
      if (![...values].some(value => found.has(value))) return false;
    }
    return true;
  }

  function rowMatches(row) {
    const r = row.pbzRec;
    const ps = row.pntRecs;
    if (ui.node === 'pbz' && !r) return false;
    if (ui.node === 'south' && (!r || !pickSouthPairs(r).length)) return false;
    if (ui.node === 'pnt' && !ps.length && !r?.pnt) return false;
    if (BRANCH_KEYS[ui.node] && !rowHasBranch(r, ps, BRANCH_KEYS[ui.node])) return false;

    if (ui.rev === 'revised' && (!r || (r.revStatus !== 'revised' && r.revStatus !== 'amended'))) return false;
    if (ui.rev === 'new' && r?.revStatus !== 'new') return false;
    if (ui.rev === 'multi' && ps.length < 2) return false;
    if (ui.rev === 'withdrawn' && r?.revStatus !== 'withdrawn') return false;
    if (ui.rev === 'loan' && !ps.some(p => p.ln)) return false;

    if (ui.syl === '1' && !ps.some(p => p.syl === 1)) return false;
    if (ui.syl === '2' && !ps.some(p => p.syl === 2)) return false;
    if (ui.syl === '3+' && !ps.some(p => p.syl >= 3)) return false;
    if (ui.toneSup && !ps.some(p => p.ts === ui.toneSup)) return false;

    if (!matchesPhonFilters(row)) return false;

    if (state.q) {
      const bag = [];
      if (r) {
        bag.push(r.no, r.proto, r.origProto, r.zh, r.origZh, r.en, r.pnt, ...Object.values(r.reflexes || {}), ...Object.values(r.extraReflexes || {}));
      }
      for (const p of ps) {
        bag.push(p.id, p.zh, p.en, p.pf, p.p3, p.pbz, ...Object.values(p.r || {}));
        if (p.aliases) bag.push(...p.aliases);
        if (p.compare) bag.push(p.compare.form);
      }
      if (!historicalContains(bag.filter(Boolean).join(' '), state.q)) return false;
    }
    return true;
  }

  function pbzMatches(r) {
    return !state.q || historicalContains([r.no, r.proto, r.zh, r.en].join(' '), state.q);
  }

  function renderUnifiedRows(slice) {
    const desktopRows = slice.map(row => {
      const r = row.pbzRec;
      const ps = row.pntRecs;
      const openId = r ? r.id : ps[0]?.id;
      const zh = r ? (r.zh || r.en) : ps[0]?.zh;
      const en = r ? r.en : ps[0]?.en;
      const glossHTML = en ? bi(E(zh), E(en)) : E(zh);
      const glossBtn = r?.glossChanged
        ? `<button type="button" class="h-gloss-btn" data-open="${E(openId)}"><span class="rev-diff" data-rev-tip="1" data-tip-orig="2020: ${escAttr(r.origZh)}" data-tip-zh="${escAttr(r.reasonZh)}" data-tip-en="${escAttr(r.reasonEn)}">${glossHTML}</span></button>`
        : `<button type="button" class="h-gloss-btn" data-open="${E(openId)}">${glossHTML}</button>`;

      let northCell = '<span class="h-empty">—</span>';
      if (ps.length === 1) {
        const np = pickNorthPairs(r, ps[0]);
        northCell = `<div class="h-north-cell"><div>${pntFormBtn(ps[0], zh, false)}</div>${np.length ? pairsHTML(np) : ''}</div>`;
      } else if (ps.length > 1) {
        northCell = `<div class="h-pnt-tree">${ps.map(p => `<div class="h-pnt-branch"><div>${pntFormBtn(p, zh, true)}</div>${pairsHTML(pickNorthPairs(r, p))}</div>`).join('')}</div>`;
      } else if (r?.pnt) {
        const np = pickNorthPairs(r, null);
        northCell = `<div class="h-north-cell"><div><span class="h-pnt-form">${reconstructionForm(r.pnt)}</span></div>${np.length ? pairsHTML(np) : ''}</div>`;
      } else {
        const np = pickNorthPairs(r, null);
        if (np.length) northCell = pairsHTML(np);
      }

      return `
        <tr>
          <td>${glossBtn}</td>
          <td>${pbzCellHTML(r)}</td>
          <td>${northCell}</td>
          <td>${pairsHTML(pickSouthPairs(r))}</td>
        </tr>
      `;
    }).join('');

    const mobileCards = slice.map(row => {
      const r = row.pbzRec;
      const ps = row.pntRecs;
      const openId = r ? r.id : ps[0]?.id;
      const zh = r ? (r.zh || r.en) : ps[0]?.zh;
      const en = r ? r.en : ps[0]?.en;
      const glossHTML = en ? bi(E(zh), E(en)) : E(zh);

      let tree = '';
      if (r) {
        const northTag = `<span class="hm-tag t-pnt">${bi('北部', 'Northern')}</span>`;
        let pBranches = '';
        if (ps.length === 1) {
          const np = pickNorthPairs(r, ps[0]);
          pBranches = `<div class="hm-branch"><div class="hm-branch-head">${northTag}${pntFormBtn(ps[0], zh, false)}</div>${np.length ? pairsHTML(np) : ''}</div>`;
        } else if (ps.length > 1) {
          pBranches = `<div class="hm-branch"><div class="hm-branch-head">${northTag}</div><div class="h-pnt-tree">${ps.map(p => `<div class="h-pnt-branch"><div>${pntFormBtn(p, zh, true)}</div>${pairsHTML(pickNorthPairs(r, p))}</div>`).join('')}</div></div>`;
        } else if (r.pnt) {
          const np = pickNorthPairs(r, null);
          pBranches = `<div class="hm-branch"><div class="hm-branch-head">${northTag}<span class="h-pnt-form">${reconstructionForm(r.pnt)}</span></div>${np.length ? pairsHTML(np) : ''}</div>`;
        } else {
          const np = pickNorthPairs(r, null);
          if (np.length) pBranches = `<div class="hm-branch"><div class="hm-branch-head">${northTag}</div>${pairsHTML(np)}</div>`;
        }
        const sPairs = pickSouthPairs(r);
        const sBranch = sPairs.length ? `<div class="hm-branch"><div class="hm-branch-head"><span class="hm-tag t-s">${bi('南部', 'Southern')}</span></div>${pairsHTML(sPairs)}</div>` : '';
        tree = `
          <div class="hm-root"><span class="hm-tag t-pbz">PBz</span>${pbzCellHTML(r)}</div>
          ${(pBranches || sBranch) ? `<div class="hm-children">${pBranches}${sBranch}</div>` : ''}
        `;
      } else if (ps[0]) {
        const np = pickNorthPairs(null, ps[0]);
        tree = `<div class="hm-pnt-only"><div class="hm-branch-head"><span class="hm-tag t-pnt">${bi('北部', 'Northern')}</span>${pntFormBtn(ps[0], zh, false)}</div>${np.length ? pairsHTML(np) : ''}</div>`;
      }

      return `
        <article class="hm-card">
          <div class="hm-head">
            <button type="button" class="h-gloss-btn" data-open="${E(openId)}">${glossHTML}</button>
          </div>
          ${tree}
        </article>
      `;
    }).join('');

    return `
      <div class="history-lex-wrap">
        <table class="history-lex-table">
          <thead>
            <tr>
              <th>${bi('义项', 'Gloss')}</th>
              <th class="col-pbz">PBz</th>
              <th class="col-pnt">${bi('北部', 'Northern')}</th>
              <th class="col-south">${bi('南部', 'Southern')}</th>
            </tr>
          </thead>
          <tbody>${desktopRows}</tbody>
        </table>
      </div>
      <div class="history-lex-mobile">${mobileCards}</div>
    `;
  }

  function pbzTable(items) {
    ensureData();
    const rows = items.map(r => ({ kind: 'pbz', pbzRec: r, pntRecs: (r.pntLinks || []).map(l => pntById?.get(l.id)).filter(Boolean) }));
    return renderUnifiedRows(rows);
  }

  function renderPbzBacklink(pbzStr) {
    if (!pbzStr) return '<span class="muted">—</span>';
    const m = String(pbzStr).match(/^#([?0-9–-]+)\s*(.*)$/);
    if (!m) return `<span class="history-ipa">${E(pbzStr)}</span>`;
    const no = m[1];
    const id = pbzNoToId?.get(no);
    const pbzRec = id && typeof R === 'object' ? R[id] : null;
    if (!id) return `<span class="history-ipa">${E(pbzStr)}</span>`;
    if (pbzRec && pbzRec.revStatus === 'revised' && pbzRec.protoChanged) {
      const label = `${pbzRec.zh || ''} ${pbzRec.proto}`.trim();
      return `<button type="button" class="card-title history-ipa" style="font-size:14px;color:#923729" data-open="${E(id)}"><span class="rev-diff" data-rev-tip="1" data-tip-orig="Zhou (2020): ${escAttr(pbzRec.origProto)}" data-tip-zh="${escAttr(pbzRec.reasonZh)}" data-tip-en="${escAttr(pbzRec.reasonEn)}">${E(label)}</span></button>`;
    }
    const label = pbzRec ? `${pbzRec.zh || ''} ${pbzRec.proto || ''}`.trim() : pbzStr;
    return `<button type="button" class="card-title history-ipa" style="font-size:14px;color:#923729" data-open="${E(id)}">${E(label)}</button>`;
  }

  function renderView() {
    ensureData();
    const allRows = unifiedCache || [];
    const matched = allRows.filter(rowMatches);
    const pg = pager(matched.length);
    const slice = matched.slice((state.page - 1) * 40, state.page * 40);

    const chips = [];
    if (ui.node) {
      const map = {
        pbz: 'PBz',
        pnt: 'PNT',
        husi: t('福石', 'Husi'),
        sasa: t('沙沙', 'Sasa'),
        xia: t('厦', 'Xia'),
        south: t('南部', 'Southern')
      };
      chips.push(`<span class="history-chip">${E(map[ui.node] || ui.node)}</span>`);
    }
    for (const [group, values] of ui.phonFilters) {
      const [tab, col] = group.split('.');
      const name = col === 'pbz' ? 'PBz' : t(...PHON_COLUMNS[col]);
      chips.push(`<span class="history-chip">${name} ${t(...PHON_TABS[tab])} <span class="history-ipa">${E([...values].join(' / '))}</span></span>`);
    }
    if (ui.rev) {
      const rMap = { revised: t('2026 改拟', 'Revised'), new: t('2026 新增', 'New'), multi: t('多词派生', 'Derivatives'), loan: t('早借候选', 'Early Loans'), withdrawn: t('已撤回', 'Withdrawn') };
      chips.push(`<span class="history-chip">${E(rMap[ui.rev] || ui.rev)}</span>`);
    }
    if (ui.syl) chips.push(`<span class="history-chip">${E(ui.syl)} ${t('节', 'syl')}</span>`);
    if (ui.toneSup) chips.push(`<span class="history-chip">${E(ui.toneSup)}</span>`);

    const hasFilter = Boolean(state.q || chips.length);
    const mapSources = (D?.sources || []).filter(s => s.image);
    const mapsHTML = (!hasFilter && mapSources.length) ? `
      <section data-media-group hidden style="margin-top:28px">
        <div class="section-head"><h2>${bi('原始地图', 'Historical Maps')}</h2></div>
        <div class="grid">${mapSources.map(s => `<article class="card"><img class="map-thumb" loading="lazy" hidden data-media-src="${E(s.image)}" alt="原始地图 ${E(s.title)}"><button class="card-title" data-open="${s.id}">${E(s.title)} · 查看原图 ↗</button></article>`).join('')}</div>
      </section>` : '';

    return `
      <div class="history-head-bar">
        <div>${pageHeader('history')}</div>
        <div class="history-key" data-ui-content>
          <span><b class="history-ipa">*</b> ${bi('构拟', 'Proto')}</span>
          <span class="rev-diff" tabindex="0" data-rev-tip="1" data-tip-orig="Zhou (2020)" data-tip-zh="虚线标示 2026 年修订项" data-tip-en="Dashed underline marks 2026 revisions">${bi('2020 原稿', '2020 Original')}</span>
        </div>
      </div>

      ${renderPhyloHTML()}
      ${renderPhonologySection(matched.length)}

      <section id="history-lexicon">
        ${search(isEn() ? 'Search proto-forms, glosses, or dialect reflexes…' : '搜索构拟式、义项或方言读音…')}
        <div class="history-toolbar-row" data-ui-content>
          <div class="history-active-chips">
            <span><b>${matched.length.toLocaleString()}</b> ${bi('条', 'sets')}</span>
            ${chips.join('')}
            ${hasFilter ? `<button type="button" class="history-reset-btn" id="history-reset-all">${bi('清除筛选', 'Reset')}</button>` : ''}
          </div>
          <details class="filter-disclosure">
            <summary>${bi('筛选', 'Filters')}</summary>
            <div class="filters" style="margin-top:6px">
              <label>${bi('范围', 'Scope')}
                <select id="h-filter-rev">
                  <option value="">${t('全部', 'All')}</option>
                  <option value="revised" ${ui.rev === 'revised' ? 'selected' : ''}>${t('2026 改拟', '2026 Revised')}</option>
                  <option value="new" ${ui.rev === 'new' ? 'selected' : ''}>${t('2026 新增', '2026 New')}</option>
                  <option value="multi" ${ui.rev === 'multi' ? 'selected' : ''}>${t('多词派生', 'Derivative Families')}</option>
                  <option value="loan" ${ui.rev === 'loan' ? 'selected' : ''}>${t('早借候选', 'Early Loans')}</option>
                  <option value="withdrawn" ${ui.rev === 'withdrawn' ? 'selected' : ''}>${t('已撤回', 'Withdrawn')}</option>
                </select>
              </label>
              <label>${bi('音节', 'Syllables')}
                <select id="h-filter-syl">
                  <option value="">${t('全部', 'All')}</option>
                  <option value="1" ${ui.syl === '1' ? 'selected' : ''}>1</option>
                  <option value="2" ${ui.syl === '2' ? 'selected' : ''}>2</option>
                  <option value="3+" ${ui.syl === '3+' ? 'selected' : ''}>3+</option>
                </select>
              </label>
              <label>${bi('调支撑', 'Tone')}
                <select id="h-filter-ts">
                  <option value="">${t('全部', 'All')}</option>
                  <option value="稳" ${ui.toneSup === '稳' ? 'selected' : ''}>${t('稳', 'Solid')}</option>
                  <option value="中" ${ui.toneSup === '中' ? 'selected' : ''}>${t('中', 'Medium')}</option>
                  <option value="低" ${ui.toneSup === '低' ? 'selected' : ''}>${t('低', 'Low')}</option>
                </select>
              </label>
            </div>
          </details>
        </div>

        ${slice.length ? renderUnifiedRows(slice) : empty()}
        ${pg}
      </section>

      ${mapsHTML}

      <div class="history-footer-links" data-ui-content>
        <a href="https://github.com/luggroo/bizic/blob/gh-pages/proto_bizic.md" target="_blank" rel="noopener">Zhou (2020) &amp; Supplements ↗</a>
        <a href="https://www.zhihu.com/column/c_2120887842767369996" target="_blank" rel="noopener">${bi('知乎专栏 ↗', 'Zhihu Notes ↗')}</a>
      </div>
    `;
  }

  // ---------- Detail Drawer Renderer ----------
  const LOCALITY_ROWS = [
    { key: 'tasha',      zh: '他砂',       en: 'Tasha',          group: 'husi',  core: true },
    { key: 'pojiao',     zh: '坡脚',       en: 'Pojiao',         group: 'husi',  core: true },
    { key: 'dianfang',   zh: '靛房',       en: 'Dianfang',       group: 'husi',  core: true },
    { key: 'laxidong',   zh: '拉西峒',     en: 'Laxidong',       group: 'husi',  core: true },
    { key: 'xiaolongre', zh: '小龙热',     en: 'Xiaolongre',     group: 'husi',  core: false },
    { key: 'duogu',      zh: '多谷',       en: 'Duogu',          group: 'husi',  core: false },
    { key: 'wanmipo',    zh: '碗米坡',     en: 'Wanmipo',        group: 'sasa',  core: true },
    { key: 'baojing',    zh: '保靖',       en: 'Baojing',        group: 'sasa',  core: false },
    { key: 'xianren',    zh: '仙仁',       en: 'Xianren',        group: 'xia',   core: true },
    { key: 'xiadu',      zh: '下都',       en: 'Xiadu',          group: 'south', core: true },
    { key: 'xiaqieji',   zh: '下且己',     en: 'Xiaqieji',       group: 'south', core: true },
    { key: 'poluozhai',  zh: '婆罗寨',     en: 'Poluozhai',      group: 'south', core: true },
    { key: 'xiangnan',   zh: '南部',       en: 'Southern',       group: 'south', core: false }
  ];

  // Paper key priority per locality (paper transcriptions win over PNT table fallbacks)
  const PAPER_KEY_TO_LOC = {
    '他砂词典': 'tasha', TS: 'tasha', TS21: 'tasha', BR: 'tasha',
    '坡脚词典': 'pojiao', PJ: 'pojiao', '语保龙山': 'pojiao', '60757': 'pojiao',
    '靛房': 'dianfang', DF: 'dianfang',
    '拉西峒': 'laxidong', FX: 'laxidong',
    '小龙热': 'xiaolongre', XL: 'xiaolongre',
    '多谷': 'duogu',
    '语保碗米坡': 'wanmipo', '60823': 'wanmipo', WM: 'wanmipo',
    '保靖': 'wanmipo', BJ: 'wanmipo',
    '语保仙仁': 'xianren', '60756': 'xianren', '仙仁': 'xianren', XR: 'xianren',
    '下都（订正）': 'xiadu', '下都': 'xiadu', CB: 'xiadu',
    '下且己': 'xiaqieji', CJ: 'xiaqieji',
    '语保潭溪': 'poluozhai', '60824': 'poluozhai', '婆落寨': 'poluozhai', '婆罗寨': 'poluozhai',
    '向亮南部': 'xiangnan'
  };

  function wordLocalityKey(w) {
    const id = String(w.id || '');
    const src = [...(w.sourceIds || []), w.source || ''].join(' ');
    const loc = [w.location || '', ...(w.locations || [])].join(' ');
    const all = `${id} ${src} ${loc}`;
    const isSouth = w.dialect === '南部' || (Array.isArray(w.dialects) && w.dialects.includes('南部'));
    if (/yubao-60823|60823|1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ|碗米坡/.test(all)) return 'wanmipo';
    if (/yubao-60756|60756|仙仁|阳朝/.test(all)) return 'xianren';
    if (/yubao-60757|60757|129i49OLgzuSONFwWnK20mUjMJ5vH86FF|han-tujia|坡脚/.test(all)) return 'pojiao';
    if (/1VDngCDDjw0JOIYIY2J0-024kzALIHJqf|brassett-2004|brassett-2006|他砂/.test(all)) return 'tasha';
    if (/luxi-li-2000|下都/.test(all)) return 'xiadu';
    if (/nanbu-xiang|下且己|且己/.test(all)) return isSouth || /下且己|且己/.test(all) ? 'xiaqieji' : 'pojiao';
    if (/yubao-60824|60824|潭溪|婆罗寨|婆落寨/.test(all)) return 'poluozhai';
    if (/zhang-jun-2006/.test(all)) return isSouth ? 'poluozhai' : 'duogu';
    if (/靛房/.test(all)) return 'dianfang';
    if (/拉西峒/.test(all)) return 'laxidong';
    if (/小龙热/.test(all)) return 'xiaolongre';
    if (/多谷/.test(all)) return 'duogu';
    return null;
  }

  function cleanPaperVal(v) {
    if (!v) return '';
    const s = String(v).trim();
    if (!s || s.startsWith('#')) return '';
    return s;
  }

  const SOURCE_LABELS = {
    '他砂词典': ['李启群等 2021（他砂词典）', 'Li et al. 2021 (Tasha)'],
    TS21: ['李启群等 2021（他砂词典）', 'Li et al. 2021 (Tasha)'],
    TS: ['Zhou 2020 (TS / Brassett 2004)', 'Zhou 2020 (TS / Brassett 2004)'],
    BR: ['Brassett et al. 2006', 'Brassett et al. 2006'],
    '坡脚词典': ['田禹顺、田辉 2021（坡脚词典）', 'Tian & Tian 2021 (Pojiao)'],
    PJ: ['田禹顺、田辉 2021（坡脚词典）', 'Tian & Tian 2021 (Pojiao)'],
    '靛房': ['靛房', 'Dianfang'],
    DF: ['靛房', 'Dianfang'],
    '拉西峒': ['张伟权 2002（拉西峒）', 'Zhang 2002 (Laxidong)'],
    FX: ['张伟权 2002（拉西峒）', 'Zhang 2002 (Laxidong)'],
    '语保龙山': ['语保坡脚 (60757)', 'Yubao Pojiao (60757)'],
    '60757': ['语保龙山 (60757)', 'Yubao Longshan (60757)'],
    '小龙热': ['杨再彪 2011（小龙热）', 'Yang 2011 (Xiaolongre)'],
    XL: ['杨再彪 2011（小龙热）', 'Yang 2011 (Xiaolongre)'],
    '多谷': ['张军 2006（多谷）', 'Zhang 2006 (Duogu)'],
    '语保碗米坡': ['语保碗米坡 (60823)', 'Yubao Wanmipo (60823)'],
    '60823': ['语保碗米坡 (60823)', 'Yubao Wanmipo (60823)'],
    WM: ['语保碗米坡 (60823)', 'Yubao Wanmipo (60823)'],
    BJ: ['向魁益等 2012（保靖）', 'Xiang et al. 2012 (Baojing)'],
    '语保仙仁': ['语保仙仁 (60756)', 'Yubao Xianren (60756)'],
    '60756': ['语保仙仁 (60756)', 'Yubao Xianren (60756)'],
    '仙仁': ['戴庆厦、田静 2005（仙仁）', 'Dai & Tian 2005 (Xianren)'],
    XR: ['戴庆厦、田静 2005（仙仁）', 'Dai & Tian 2005 (Xianren)'],
    '下都（订正）': ['李敬忠 2000（下都 CB，订正）', 'Li 2000 (Xiadu CB, rev.)'],
    '下都': ['李敬忠 2000（下都 CB）', 'Li 2000 (Xiadu CB)'],
    CB: ['李敬忠 2000（下都 CB）', 'Li 2000 (Xiadu CB)'],
    '下且己': ['向亮 2017（下且己 CJ）', 'Xiang 2017 (Xiaqieji CJ)'],
    CJ: ['向亮 2017（下且己 CJ）', 'Xiang 2017 (Xiaqieji CJ)'],
    '语保潭溪': ['语保婆罗寨 (60824)', 'Yubao Poluozhai (60824)'],
    '60824': ['语保婆罗寨 (60824)', 'Yubao Poluozhai (60824)'],
    '婆落寨': ['张军 2006（婆罗寨）', 'Zhang 2006 (Poluozhai)'],
    '婆罗寨': ['张军 2006（婆罗寨）', 'Zhang 2006 (Poluozhai)'],
    '向亮南部': ['向亮 2017（南部）', 'Xiang 2017 (Southern)']
  };

  const GROUP_COLORS = {
    husi:  { bright: '#b63146', ink: '#923729', fill: '#fdf5f4', border: '#e3c0ba' },
    sasa:  { bright: '#d39421', ink: '#8b5109', fill: '#fdf8ee', border: '#e6d2aa' },
    xia:   { bright: '#137e78', ink: '#0b605c', fill: '#f1f9f8', border: '#b7dad7' },
    south: { bright: '#305a9c', ink: '#294e89', fill: '#f2f6fc', border: '#bfd0e8' }
  };

  const SOUTH_LOC_SET = new Set(['xiadu', 'xiaqieji', 'poluozhai', 'xiangnan']);

  function collectDialectRows(pbzRec, pntRec, glossZh, glossEn) {
    const paperByLoc = new Map();
    const pntList = pntRec ? [pntRec] : (pbzRec?.pntLinks || []).map(l => pntById?.get(l.id)).filter(Boolean);
    const primaryPnt = pntRec ? (pntRec.pf || pntRec.p3) : (pntList[0]?.pf || pntList[0]?.p3 || pbzRec?.pnt || '');
    const putPaper = (loc, val, rawKey, filterNorth) => {
      let clean = cleanPaperVal(val);
      if (!loc || !clean || paperByLoc.has(loc)) return;
      if (filterNorth && primaryPnt && !SOUTH_LOC_SET.has(loc)) {
        clean = filterNorthVariantsByPNT(clean, primaryPnt, rawKey);
      }
      const srcPair = SOURCE_LABELS[rawKey] || [rawKey, rawKey];
      paperByLoc.set(loc, { val: clean, sourceZh: srcPair[0], sourceEn: srcPair[1] });
    };

    // Priority 1: PBz 2026 extraReflexes & Zhou (2020) reflexes (Northern variants filtered by PNT laws)
    if (pbzRec?.extraReflexes) {
      for (const [k, v] of Object.entries(pbzRec.extraReflexes)) putPaper(PAPER_KEY_TO_LOC[k], v, k, true);
    }
    if (pbzRec?.reflexes) {
      for (const [k, v] of Object.entries(pbzRec.reflexes)) putPaper(PAPER_KEY_TO_LOC[k], v, k, true);
    }

    // Priority 2: PNT-2207 readings
    for (const p of pntList) {
      if (!p?.r) continue;
      for (const k of ['TS21', 'PJ', 'DF', 'FX', '60757', '60823', '60756', 'BJ', 'BR']) {
        if (p.r[k]) putPaper(k === 'BJ' && p.witnesses?.BJ ? 'baojing' : PAPER_KEY_TO_LOC[k], p.r[k], k, false);
      }
    }

    // Matching dictionary entries on tujia.biz grouped by locality
    const splitZhTokens = s => String(s || '')
      .split(/[、，,;/；/／（）()：:\s]+/)
      .map(x => historicalSimplify(normalize(x)).trim())
      .filter(Boolean);
    const normIpaKey = s => String(s || '')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)])
      .replace(/ʰ/g, 'h')
      .replace(/ʦ/g, 'ts').replace(/ʨ/g, 'tɕ').replace(/ǳ/g, 'dz').replace(/ʥ/g, 'dʑ')
      .replace(/[\s\-–—·,，;；/／（）()~～\[\]]+/g, '')
      .toLowerCase();
    const wordIpaKeys = w => {
      const list = [];
      for (const x of (w.notations?.ipa || [])) if (x?.text) list.push(normIpaKey(x.text));
      if (w.term) list.push(normIpaKey(w.term));
      return list.filter(Boolean);
    };

    const wordsByLoc = new Map();
    const entryKey = pntRec?.id || pbzRec?.id || '';
    const precomputed = entryKey && typeof window !== 'undefined' && window.HISTORY_WORD_LINKS ? window.HISTORY_WORD_LINKS[entryKey] : null;
    if (precomputed) {
      for (const [loc, tuples] of Object.entries(precomputed)) {
        if (!paperByLoc.has(loc)) continue;
        wordsByLoc.set(loc, tuples.slice(0, 1).map(([id, head]) => ({ id, _precomputedHead: head })));
      }
    } else if (Array.isArray(D.words) && D.words.length && !wordIndexPartial()) {
      const enNorm = glossEn ? normalize(glossEn) : '';
      const zhNorm = glossZh ? historicalSimplify(normalize(glossZh)) : '';
      const zhTokens = new Set(splitZhTokens(glossZh));
      const pntZhTokens = new Set(pntList.flatMap(p => splitZhTokens(p?.zh)));
      for (const t of pntZhTokens) zhTokens.add(t);

      const hits = [];
      for (const w of D.words) {
        const loc = wordLocalityKey(w);
        if (!loc || !paperByLoc.has(loc)) continue;
        const paper = paperByLoc.get(loc);
        const pParts = String(paper.val).split(/[/／;；、~～,，]/).map(normIpaKey).filter(Boolean);
        const wKeys = wordIpaKeys(w);
        if (!pParts.some(pp => wKeys.includes(pp))) continue;
        const wEn = w.en ? normalize(w.en) : '';
        const wZh = w.zh ? historicalSimplify(normalize(w.zh)) : '';
        const wTokens = splitZhTokens(w.zh);
        const exactGloss = (enNorm && wEn === enNorm) || (zhNorm && wZh === zhNorm);
        const tokenGloss = wTokens.some(tok => zhTokens.has(tok));
        const subGloss = Boolean(zhNorm && wZh && (wZh.includes(zhNorm) || zhNorm.includes(wZh)));
        if (exactGloss || tokenGloss || subGloss) {
          hits.push({ w, loc, score: 4 + (exactGloss ? 2 : tokenGloss ? 1 : 0) });
        }
      }
      hits.sort((a, b) => b.score - a.score);
      for (const h of hits) {
        if (!wordsByLoc.has(h.loc)) wordsByLoc.set(h.loc, [h.w]);
      }
    }

    const rows = [];
    for (const meta of LOCALITY_ROWS) {
      // Reviewed variants each have their own transcription, source and link.
      // Keep them separate even when the dictionary groups them under one ID.
      const witnesses = precomputed?.[meta.key];
      if (witnesses?.[0]?.[2]) {
        for (const [id, val, source] of witnesses) {
          const [sourceZh, sourceEn] = SOURCE_LABELS[source];
          const [zh, en] = source === '60757' ? ['龙山', 'Longshan'] : [meta.zh, meta.en];
          rows.push({ ...meta, zh, en, paper: { val, sourceZh, sourceEn }, words: [{ id, _precomputedHead: val }] });
        }
        continue;
      }
      const paper = paperByLoc.get(meta.key) || null;
      const matchedWords = paper ? (wordsByLoc.get(meta.key) || []) : [];
      if (!meta.core && !paper) continue;
      rows.push({ ...meta, paper, words: matchedWords });
    }
    return rows;
  }

  function wordLinkLabel(w) {
    if (!w) return '';
    if (w._precomputedHead !== undefined) return w._precomputedHead;
    if (typeof defaultWordIPA === 'function') {
      const ipa = defaultWordIPA(w);
      if (ipa) return ipa;
    }
    const rawIpa = (w.notations?.ipa || []).find(x => x?.text)?.text;
    if (rawIpa) return rawIpa;
    return typeof phon === 'function' ? phon(w.term || '') : String(w.term || '');
  }

  // The standalone reader loads just the requested entry. Offline packages
  // have no entry page and use the in-app detail controls instead.
  function dictionaryTarget(w, fallbackTag) {
    if (document.documentElement.dataset?.edition === 'offline') {
      return { tag: fallbackTag, attrs: `${fallbackTag === 'button' ? 'type="button" ' : ''}data-open="${E(w.id)}"` };
    }
    return { tag: 'a', attrs: `href="${E(wordSharePath(w.id))}"` };
  }

  function dictionaryLink(w, label = E(wordLinkLabel(w)), attrs = '') {
    const target = dictionaryTarget(w, 'button');
    return `<${target.tag} class="hd-link history-ipa" ${target.attrs} ${attrs}>${label}<span class="hd-link-icon">↗</span></${target.tag}>`;
  }

  function renderUnifiedDialectTable(pbzRec, pntRec, rows, opts = {}) {
    const trs = [];
    const currentLoc = opts.currentLoc || '';

    // PBz row inside table
    if (pbzRec) {
      const pbzForm = pbzRec.revStatus === 'withdrawn'
        ? `<span class="history-ipa rev-withdrawn">${reconstructionForm(pbzRec.origProto)}</span>`
        : pbzRec.protoChanged && pbzRec.origProto
          ? `<span class="history-ipa rev-diff" tabindex="0" data-rev-tip="1" data-tip-orig="Zhou (2020): ${escAttr(pbzRec.origProto)}" data-tip-zh="${escAttr(pbzRec.reasonZh)}" data-tip-en="${escAttr(pbzRec.reasonEn)}">${reconstructionForm(pbzRec.proto)}</span>`
          : `<span class="history-ipa">${reconstructionForm(pbzRec.proto || '—')}</span>`;
      const pbzVal = opts.inWordEntry
        ? `<a class="hd-link history-ipa" style="color:#923729" href="?id=${encodeURIComponent(pbzRec.id)}#history" data-open="${E(pbzRec.id)}">${pbzForm}<span class="hd-link-icon">↗</span></a>`
        : pbzForm;
      trs.push(`<tr class="dg-pbz"><td class="hd-loc"><span class="hd-dot"></span>${bi('原始土家语', 'Proto Bizic')}</td><td>${pbzVal}</td></tr>`);
    }

    // First Northern row: 北部 (PNT) — same font size as dialect rows, distinct color
    const pntLinks = pntRec ? [{ id: pntRec.id, pnt: pntRec.pf || pntRec.p3 }] : (pbzRec?.pntLinks || []);
    if (pntLinks.length || pbzRec?.pnt) {
      const pntVal = pntLinks.length
        ? pntLinks.map(l => (pntRec && !opts.inWordEntry)
          ? `<span class="history-ipa h-pnt-form">${reconstructionForm(l.pnt)}</span>`
          : `<a class="hd-link history-ipa" style="color:#7a2c2f" href="?id=${encodeURIComponent(l.id)}#history" data-open="${E(l.id)}">${reconstructionForm(l.pnt)}<span class="hd-link-icon">↗</span></a>`).join(' · ')
        : `<span class="history-ipa h-pnt-form">${reconstructionForm(pbzRec.pnt)}</span>`;
      trs.push(`<tr class="dg-pnt${trs.length ? ' hd-gap' : ''}"><td class="hd-loc"><span class="hd-dot"></span>${bi('北部', 'Northern')}</td><td>${pntVal}</td></tr>`);
    }

    let seenNorth = Boolean(pntLinks.length || pbzRec?.pnt);
    let seenSouth = false;
    for (const row of rows) {
      const isSouth = row.group === 'south';
      const addGap = (isSouth && !seenSouth) || (!isSouth && !seenNorth && trs.length > 0);
      if (isSouth) seenSouth = true;
      else seenNorth = true;

      let cellHTML = '<span class="h-empty">—</span>';
      if (row.paper) {
        const firstWord = row.words[0];
        const paperHTML = formatDialectHTML(row.paper.val);
        if (firstWord) {
          const extras = row.words.slice(1).map(w => dictionaryLink(w)).join('');
          const attrs = `style="white-space:pre-wrap" data-rev-tip="1" data-tip-orig="${escAttr(isEn() ? row.paper.sourceEn : row.paper.sourceZh)}" data-tip-zh="点击查看网站词条" data-tip-en="Open dictionary entry"`;
          cellHTML = dictionaryLink(firstWord, paperHTML, attrs) + (extras ? `<span class="hd-extra-links">${extras}</span>` : '');
        } else {
          cellHTML = `<span class="history-ipa" style="white-space:pre-wrap" tabindex="0" data-rev-tip="1" data-tip-orig="${escAttr(isEn() ? row.paper.sourceEn : row.paper.sourceZh)}">${paperHTML}</span>`;
        }
      } else if (row.words.length) {
        cellHTML = row.words.map(w => dictionaryLink(w)).join(' · ');
      }

      const isCur = currentLoc && row.key === currentLoc;
      trs.push(`<tr class="dg-${row.group}${addGap ? ' hd-gap' : ''}${isCur ? ' is-current' : ''}"><td class="hd-loc"><span class="hd-dot"></span>${E(isEn() ? row.en : row.zh)}</td><td>${cellHTML}</td></tr>`);
    }

    if (!trs.length) return '';
    return `<div class="history-dtable-wrap"><table class="history-dtable"><thead><tr><th>${bi('层级 / 方言点', 'Stage / Variety')}</th><th>${bi('形式', 'Form')}</th></tr></thead><tbody>${trs.join('')}</tbody></table></div>`;
  }

  function formatProtoSVG(value) {
    return E(value).replace(/(\([ᴬᴮᶜ₁₂~]+\)|[ᴬᴮᶜ][₁₂]?|\[[¹²³⁴ᴴᴹᴸᵀ/]+\])/g, m =>
      `<tspan baseline-shift="super" font-size="70%">${m.replaceAll('ᴬ', 'A').replaceAll('ᴮ', 'B').replaceAll('ᶜ', 'C').replaceAll('₁', '1').replaceAll('₂', '2').replaceAll('¹', '1').replaceAll('²', '2').replaceAll('³', '3').replaceAll('⁴', '4').replaceAll('ᴴ', 'H').replaceAll('ᴹ', 'M').replaceAll('ᴸ', 'L').replaceAll('ᵀ', 'T')}</tspan>`
    );
  }

  function estTextW(str, fs) {
    let w = 0;
    for (const ch of String(str || '')) {
      if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) w += fs * 1.02;
      else if (/[⁰¹²³⁴⁵⁶⁷⁸⁹ᴬᴮᶜᴴᴹᴸᵀʰʲʷ̩̃̄́̌̀]/.test(ch)) w += fs * 0.38;
      else if (/\s/.test(ch)) w += fs * 0.28;
      else if (/[il1ɪɨɿ.,:;!|']/.test(ch)) w += fs * 0.36;
      else if (/[mwMWæœŋɳȵɲɕʑ]/.test(ch)) w += fs * 0.72;
      else w += fs * 0.56;
    }
    return w;
  }

  function fitSvgTextAttrs(str, maxW, baseFs, minFs = 9.5) {
    let fs = baseFs;
    while (fs > minFs && estTextW(str, fs) > maxW) fs = Math.max(minFs, +(fs - 0.8).toFixed(1));
    const est = estTextW(str, fs);
    const tl = est > maxW ? ` textLength="${Math.floor(maxW)}" lengthAdjust="spacingAndGlyphs"` : '';
    return { fs, tl };
  }

  function renderEntryFlowSVG(pbzRec, pntRec, rows, opts = {}) {
    const currentLoc = opts.currentLoc || '';
    const attested = rows.filter(r => r.paper || r.words.length);
    const north = attested.filter(r => r.group !== 'south');
    const south = attested.filter(r => r.group === 'south');
    const rowH = 32;
    const gapBetween = north.length && south.length ? 22 : 0;
    const totalLeaves = north.length + south.length;
    const H = Math.max(120, totalLeaves * rowH + gapBetween + 28);

    const pbzY = H / 2;
    const pntY = north.length ? (14 + (north.length * rowH) / 2) : 0;
    const southY = south.length ? (14 + north.length * rowH + gapBetween + (south.length * rowH) / 2) : 0;

    const pntFormText = pntRec ? (pntRec.pf || pntRec.p3) : (pbzRec?.pntLinks?.[0]?.pnt || pbzRec?.pnt || '');
    const pntLinkId = pntRec ? pntRec.id : (pbzRec?.pntLinks?.[0]?.id || '');
    const pbzFormText = pbzRec ? (pbzRec.revStatus === 'withdrawn' ? pbzRec.origProto : pbzRec.proto) : '';
    const pbzLbl = t('原始土家语', 'Proto Bizic');

    // Precompute clean leaf labels & IPA forms so boxes never clip or overlap
    const prepLeaf = r => {
      const raw = r.paper ? r.paper.val : wordLinkLabel(r.words[0]);
      const val = cleanFlowIPA(raw) || String(raw || '').split('\n')[0].trim();
      const locLbl = isEn() ? r.en : r.zh;
      const w = r.words[0] || null;
      return { r, raw, val, locLbl, w };
    };
    const northLeaves = north.map(prepLeaf);
    const southLeaves = south.map(prepLeaf);
    const allLeaves = [...northLeaves, ...southLeaves];

    const pbzW = pbzFormText ? Math.min(172, Math.max(118, Math.ceil(Math.max(estTextW(pbzLbl, 12.5), estTextW(pbzFormText, 13)) + 24))) : 0;
    const pntX = pbzFormText ? (8 + pbzW + 26) : 8;
    const pntW = Math.min(196, Math.max(122, Math.ceil(estTextW(pntFormText || '—', 13) + 22)));
    const leafX = pntX + pntW + 30;
    const maxLeafNeed = allLeaves.reduce((mx, lf) => {
      const lblW = estTextW(lf.locLbl, 12.5);
      const valW = estTextW(lf.val, 13);
      return Math.max(mx, 28 + lblW + 14 + valW + 22);
    }, 216);
    const leafW = Math.min(272, Math.max(216, Math.ceil(maxLeafNeed)));
    const W = Math.max(560, leafX + leafW + 8);

    const nodes = [];
    const paths = [];

    // Connectors & Proto Bizic root (uniform 13px IPA, bold for proto)
    if (pbzFormText) {
      if (north.length) paths.push(`<path d="${curve(8 + pbzW, pbzY, pntX, pntY)}" fill="none" stroke="#b89c95" stroke-width="1.5"/>`);
      if (south.length) paths.push(`<path d="${curve(8 + pbzW, pbzY, pntX, southY)}" fill="none" stroke="#aebcd1" stroke-width="1.5"/>`);
      const pbzTip = pbzRec.protoChanged && pbzRec.origProto
        ? `data-rev-tip="1" data-tip-orig="Zhou (2020): ${escAttr(pbzRec.origProto)}" data-tip-zh="${escAttr(pbzRec.reasonZh)}" data-tip-en="${escAttr(pbzRec.reasonEn)}"`
        : '';
      const pbzOpen = opts.inWordEntry && pbzRec.id ? `data-open="${E(pbzRec.id)}" tabindex="0"` : '';
      const pbzFit = fitSvgTextAttrs(pbzFormText, pbzW - 14, 13, 9.5);
      nodes.push(`
        <g class="hf-node${pbzOpen ? ' is-link' : ''}" ${pbzOpen} ${pbzTip}>
          <rect x="8" y="${pbzY - 21}" width="${pbzW}" height="42" rx="6" fill="#fcf8f7" stroke="#923729" stroke-width="1.5"/>
          <text x="${8 + pbzW / 2}" y="${pbzY - 4}" text-anchor="middle" font-size="12.5" fill="#923729" font-weight="700">${E(pbzLbl)}</text>
          <text x="${8 + pbzW / 2}" y="${pbzY + 13}" text-anchor="middle" class="history-ipa" font-family="var(--ipa-font)" font-size="${pbzFit.fs}"${pbzFit.tl} fill="#2c2220" font-weight="700">${formatProtoSVG(pbzFormText)}</text>
        </g>
      `);
    }

    const pushLeaf = (lf, y, c) => {
      const { r, raw, val, locLbl, w } = lf;
      const isCur = Boolean(currentLoc && r.key === currentLoc);
      const srcBase = r.paper
        ? (isEn() ? r.paper.sourceEn : r.paper.sourceZh)
        : (w?.dialect || t('网站词典', 'Dictionary'));
      const fullNote = formatDialectText(raw, isEn());
      const noteLine = fullNote && fullNote !== val ? fullNote : '';
      const clickHint = w ? t('点击查看词条', 'Click to open word') : '';
      const tipBody = [noteLine, clickHint].filter(Boolean).join(' · ');
      const target = w ? dictionaryTarget(w, 'g') : { tag: 'g', attrs: '' };
      const lblW = estTextW(locLbl, 12.5);
      const valMaxW = Math.max(60, leafW - 22 - lblW - 10 - 18);
      const valFit = fitSvgTextAttrs(val, valMaxW, 13, 9.5);
      const valRight = leafX + leafW - 19;
      nodes.push(`
        <${target.tag} class="hf-node ${w ? 'is-link' : ''}" ${target.attrs} tabindex="0" data-rev-tip="1" data-tip-orig="${escAttr(srcBase)}" data-tip-zh="${escAttr(tipBody)}" data-tip-en="${escAttr(tipBody)}">
          <rect x="${leafX}" y="${y - 12}" width="${leafW}" height="24" rx="4" fill="${isCur ? '#fceee9' : c.fill}" stroke="${isCur ? '#923729' : c.border}" stroke-width="${isCur ? '1.8' : '1.1'}"/>
          <circle cx="${leafX + 12}" cy="${y}" r="3.2" fill="${c.bright}"/>
          <text x="${leafX + 21}" y="${y + 4.4}" font-size="12.5" font-weight="${isCur ? '700' : '500'}" fill="${c.ink}">${E(locLbl)}</text>
          <text x="${valRight}" y="${y + 4.4}" text-anchor="end" class="history-ipa" font-family="var(--ipa-font)" font-size="${valFit.fs}"${valFit.tl} font-weight="${isCur ? '600' : '400'}" fill="#2c2220">${E(val)}</text>
          ${w ? `<text x="${leafX + leafW - 6}" y="${y + 3.8}" text-anchor="end" font-size="10.5" fill="${c.ink}">↗</text>` : ''}
        </${target.tag}>
      `);
    };

    // 北部 (PNT) intermediate node (uniform 13px IPA, bold)
    if (northLeaves.length) {
      const pntFit = fitSvgTextAttrs(pntFormText || '—', pntW - 14, 13, 8.8);
      const pntOpen = opts.inWordEntry && pntLinkId ? `data-open="${E(pntLinkId)}" tabindex="0"` : '';
      nodes.push(`
        <g class="hf-node${pntOpen ? ' is-link' : ''}" ${pntOpen}>
          <rect x="${pntX}" y="${pntY - 21}" width="${pntW}" height="42" rx="6" fill="#fbf6f6" stroke="#7a2c2f" stroke-width="1.3"/>
          <text x="${pntX + pntW / 2}" y="${pntY - 4}" text-anchor="middle" font-size="12.5" fill="#7a2c2f" font-weight="700">${t('北部', 'Northern')}</text>
          <text x="${pntX + pntW / 2}" y="${pntY + 13}" text-anchor="middle" class="history-ipa" font-family="var(--ipa-font)" font-size="${pntFit.fs}"${pntFit.tl} font-weight="600" fill="#7a2c2f">${formatProtoSVG(pntFormText || '—')}</text>
        </g>
      `);
      northLeaves.forEach((lf, idx) => {
        const y = 14 + idx * rowH + rowH / 2;
        const c = GROUP_COLORS[lf.r.group];
        paths.push(`<path d="${curve(pntX + pntW, pntY, leafX, y)}" fill="none" stroke="${c.bright}" stroke-width="1.25" opacity="0.55"/>`);
        pushLeaf(lf, y, c);
      });
    }

    // Southern intermediate node
    if (southLeaves.length) {
      const sX = pntX;
      const sW = pntW;
      nodes.push(`
        <g class="hf-node">
          <rect x="${sX}" y="${southY - 15}" width="${sW}" height="30" rx="6" fill="#f2f6fc" stroke="#294e89" stroke-width="1.3"/>
          <text x="${sX + sW / 2}" y="${southY + 4.5}" text-anchor="middle" font-size="12.5" fill="#294e89" font-weight="700">${t('南部', 'Southern')}</text>
        </g>
      `);
      southLeaves.forEach((lf, idx) => {
        const y = 14 + northLeaves.length * rowH + gapBetween + idx * rowH + rowH / 2;
        const c = GROUP_COLORS.south;
        paths.push(`<path d="${curve(sX + sW, southY, leafX, y)}" fill="none" stroke="${c.bright}" stroke-width="1.25" opacity="0.55"/>`);
        pushLeaf(lf, y, c);
      });
    }

    return `<div class="history-flow-wrap"><svg viewBox="0 0 ${W} ${H}">${paths.join('')}${nodes.join('')}</svg></div>`;
  }

  function stRowsForPbz(pbzRec) {
    if (!pbzRec?.no) return null;
    const map = window.HISTORY_REVISIONS?.ST_COMPARISONS;
    const rows = map ? map[String(pbzRec.no)] : null;
    return Array.isArray(rows) && rows.length ? rows : null;
  }

  // 3-column Sino-Tibetan cognate table (confirmed cognates only, zero explanatory prose)
  // Col 1: Language + dialect/variety | Col 2: Pronunciation/form only | Col 3: Concise citation + STEDT link
  function renderSTTable(pbzRec, opts = {}) {
    const rows = Object.hasOwn(opts, 'rows') ? opts.rows : stRowsForPbz(pbzRec);
    if (!rows?.length) return '';
    const trs = rows.map(row => {
      const citePart = row.cite ? `<span>${E(row.cite)}</span>` : '';
      const stedtPart = row.stedt
        ? `<a class="history-st-link" href="https://larc-iu.github.io/stedt/etymon/${Number(row.stedt)}/" target="_blank" rel="noopener">STEDT #${Number(row.stedt)} ↗</a>`
        : '';
      const srcCell = [citePart, stedtPart].filter(Boolean).join(' ');
      return `
        <tr>
          <td class="history-st-lang">${bi(E(row.langZh), E(row.langEn))}</td>
          <td class="history-st-form history-ipa">${E(row.form)}</td>
          <td class="history-st-src"><span class="history-st-src-inner">${srcCell}</span></td>
        </tr>
      `;
    }).join('');
    return `
      <section class="history-st-box${opts.compact ? ' is-compact' : ''}" data-ui-content>
        <h3>${bi('汉藏语比较', 'Sino-Tibetan Comparison')}</h3>
        <div class="history-st-wrap">
          <table class="history-st-table">
            <thead>
              <tr>
                <th>${bi('语言', 'Language')}</th>
                <th>${bi('形式', 'Form')}</th>
                <th>${bi('出处', 'Source')}</th>
              </tr>
            </thead>
            <tbody>${trs}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderSTModalBlock(pbzRec) {
    return renderSTTable(pbzRec, { compact: false });
  }

  function renderSTWordStrip(pbzRec, rows) {
    return renderSTTable(pbzRec, { compact: true, rows });
  }

  function renderDetailModeTabs(mode, attrName, large = false) {
    const copyBtn = mode === 'table'
      ? `<button type="button" class="history-copy-btn" data-h-copy-table="1">${bi('复制表格', 'Copy table')}</button>`
      : '';
    return `
      <div class="history-detail-bar" data-ui-content>
        ${large ? '' : `<div class="history-coord-tabs" role="tablist">
          <button type="button" role="tab" ${attrName}="flow" aria-selected="${mode === 'flow'}">${bi('流水图', 'Flow')}</button>
          <button type="button" role="tab" ${attrName}="table" aria-selected="${mode === 'table'}">${bi('表格', 'Table')}</button>
        </div>`}
        ${copyBtn}
      </div>
    `;
  }

  function pntNote(text, compare) {
    const note = E(text).replace(/NT[0-9]{4}/g, id => pntById?.has(id)
      ? `<a class="history-st-link" href="?id=${id}#history" data-open="${id}">${id}</a>`
      : id);
    if (!compare) return note;
    const { tag, attrs } = dictionaryTarget(compare, 'button');
    const label = E(compare.form);
    return note.replace(label, `<${tag} class="history-st-link history-ipa" ${attrs}>${label} ↗</${tag}>`);
  }

  function renderDetail(r) {
    ensureData();
    lastDetailRec = r;
    const large = largeHistoryText();
    const mode = large ? 'table' : ui.detailMode;
    if (r.isPNT2207) {
      let linkedPbz = null;
      if (r.pbz) {
        const m = String(r.pbz).match(/^#([?0-9–-]+)/);
        const id = m && pbzNoToId?.get(m[1]);
        if (id && typeof R === 'object') linkedPbz = R[id] || null;
      }
      const rows = collectDialectRows(linkedPbz, r, linkedPbz?.zh || r.zh, linkedPbz?.en || '');
      const bodyHTML = mode === 'flow'
        ? renderEntryFlowSVG(linkedPbz, r, rows)
        : renderUnifiedDialectTable(linkedPbz, r, rows);
      const en = r.en || linkedPbz?.en;
      const titleHTML = en ? bi(E(r.zh), E(en)) : E(r.zh);
      const pbzNote = (linkedPbz?.reasonZh || linkedPbz?.reasonEn)
        ? `<p style="font-size:13.5px;line-height:1.65;color:#4f3f3d;margin:6px 0 8px"><strong>PBz</strong> · ${bi(E(linkedPbz.reasonZh), E(linkedPbz.reasonEn))}</p>`
        : '';
      return `
        <div data-ui-content>
          <div class="row"><h2 class="grow">${titleHTML}</h2><span class="pill">${E(r.id)}</span></div>
          ${r.nt ? `<p style="font-size:13.5px;line-height:1.65;color:#4f3f3d;margin:6px 0 8px">${r.ntEn ? bi(pntNote(r.nt, r.compare), pntNote(r.ntEn, r.compare)) : pntNote(r.nt, r.compare)}</p>` : ''}
          ${pbzNote}
          ${renderDetailModeTabs(mode, 'data-h-dmode', large)}
          ${bodyHTML}
          ${renderSTModalBlock(linkedPbz)}
        </div>
      `;
    }

    const rows = collectDialectRows(r, null, r.zh, r.en);
    const bodyHTML = mode === 'flow'
      ? renderEntryFlowSVG(r, null, rows)
      : renderUnifiedDialectTable(r, null, rows);
    const titleHTML = r.en ? bi(E(r.zh || r.en), E(r.en)) : E(r.zh || '');

    return `
      <div class="row" data-ui-content><h2 class="grow">${titleHTML}</h2>${r.no ? `<span class="pill">#${E(r.no)}</span>` : ''}</div>
      ${(r.reasonZh || r.reasonEn) ? `<p style="font-size:13.5px;line-height:1.65;color:#4f3f3d;margin:6px 0 8px" data-ui-content>${bi(E(r.reasonZh), E(r.reasonEn))}</p>` : ''}
      ${renderDetailModeTabs(mode, 'data-h-dmode', large)}
      ${bodyHTML}
      ${renderSTModalBlock(r)}
    `;
  }

  // ---------- Peer Historical Comparison Section for Word Entries ----------
  function ensureWordReverseIndex() {
    ensureData();
    if (wordToRecsCache) return wordToRecsCache;
    wordToRecsCache = new Map();
    const links = typeof window !== 'undefined' ? window.HISTORY_WORD_LINKS : null;
    if (!links || typeof R !== 'object' || !R) return wordToRecsCache;
    const rawByWord = new Map();
    for (const [recId, locs] of Object.entries(links)) {
      const rec = R[recId];
      if (!rec) continue;
      for (const [loc, tuples] of Object.entries(locs)) {
        for (const [wid] of tuples) {
          let list = rawByWord.get(wid);
          if (!list) { list = []; rawByWord.set(wid, list); }
          list.push({ rec, loc });
        }
      }
    }
    for (const [wid, hits] of rawByWord.entries()) {
      const pbzHits = [];
      const pntHits = [];
      const seen = new Set();
      for (const h of hits) {
        if (seen.has(h.rec.id)) continue;
        seen.add(h.rec.id);
        if (h.rec.isPNT2207) pntHits.push(h);
        else pbzHits.push(h);
      }
      // Drop PNT hits that are already represented as children of a matched PBz record
      const coveredPnt = new Set();
      for (const ph of pbzHits) {
        for (const l of (ph.rec.pntLinks || [])) coveredPnt.add(l.id);
      }
      const deduped = [...pbzHits, ...pntHits.filter(h => !coveredPnt.has(h.rec.id))];
      if (deduped.length) wordToRecsCache.set(wid, deduped);
    }
    return wordToRecsCache;
  }

  function hasWordHistory(w) {
    if (!w?.id) return false;
    if (Object.hasOwn(w, '_history')) return Boolean(w._history);
    return ensureWordReverseIndex().has(w.id);
  }

  // The same language-neutral model feeds both the full reader and the small
  // standalone entry payload. It contains only the primary comparison, its
  // dialect witnesses, and the related reconstruction/cognate links.
  function wordHistoryContext(w) {
    if (!w?.id) return null;
    if (Object.hasOwn(w, '_history')) return w._history;
    const hits = ensureWordReverseIndex().get(w.id);
    if (!hits?.length) return null;
    const primary = hits[0];
    const rec = primary.rec;
    let pbzRec = rec.isPNT2207 ? null : rec;
    let pntRec = rec.isPNT2207 ? rec : null;
    if (pntRec?.pbz) {
      const m = String(pntRec.pbz).match(/^#([?0-9–-]+)/);
      const id = m && pbzNoToId?.get(m[1]);
      if (id && typeof R === 'object') pbzRec = R[id] || null;
    }
    const rows = collectDialectRows(pbzRec, pntRec, pbzRec?.zh || pntRec?.zh || w.zh, pbzRec?.en || w.en || '');
    const curLoc = primary.loc || wordLocalityKey(w) || '';
    return { pbzRec, pntRec, rows, curLoc,
      hits: hits.map(({rec: {id, no, isPNT2207}}) => ({id, no, isPNT2207})),
      stRows: stRowsForPbz(pbzRec) };
  }

  function renderWordHistory(w) {
    const context = wordHistoryContext(w);
    if (!context) return '';
    const { pbzRec, pntRec, rows, curLoc, hits, stRows } = context;
    const large = largeHistoryText();
    const mode = large ? 'table' : ui.wordMode;
    const bodyHTML = mode === 'flow'
      ? renderEntryFlowSVG(pbzRec, pntRec, rows, { currentLoc: curLoc, inWordEntry: true })
      : renderUnifiedDialectTable(pbzRec, pntRec, rows, { currentLoc: curLoc, inWordEntry: true });
    const modalLinks = hits.map(r => {
      const tag = r.isPNT2207 ? r.id : (r.no ? '#' + r.no : r.id);
      return `<a class="weh-modal-link" href="?id=${encodeURIComponent(r.id)}#history" data-open="${E(r.id)}">${bi('查看详情', 'View details')}${hits.length > 1 ? ' ' + E(tag) : ''} ↗</a>`;
    }).join('');
    const copyBtn = mode === 'table'
      ? `<button type="button" class="history-copy-btn" data-h-copy-table="1">${bi('复制表格', 'Copy table')}</button>`
      : '';
    const histNotes = typeof wordEntryHistoryNotesHTML === 'function' ? wordEntryHistoryNotesHTML(w) : '';
    return `
      <section class="word-entry-history" data-word-history-section="${E(w.id)}">
        <div class="weh-head" data-ui-content>
          <div class="weh-title">
            <h3>${bi('历史比较', 'Historical comparison')}</h3>
            ${modalLinks}
          </div>
          <div class="weh-controls">
            ${copyBtn}
            ${large ? '' : `<div class="history-coord-tabs" role="tablist">
              <button type="button" role="tab" data-h-wmode="flow" aria-selected="${mode === 'flow'}">${bi('流水图', 'Flow')}</button>
              <button type="button" role="tab" data-h-wmode="table" aria-selected="${mode === 'table'}">${bi('表格', 'Table')}</button>
            </div>`}
          </div>
        </div>
        <div class="weh-diagram" data-ui-content>${bodyHTML}</div>
        ${histNotes}
        ${renderSTWordStrip(pbzRec, stRows)}
      </section>
    `;
  }

  // ---------- Floating Tooltip ----------
  let tooltipEl = null;
  function getTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.className = 'history-tooltip';
      tooltipEl.setAttribute('role', 'tooltip');
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function showTooltip(target) {
    const tip = getTooltip();
    const orig = target.dataset.tipOrig || '';
    const reason = isEn() ? (target.dataset.tipEn || target.dataset.tipZh || '') : (target.dataset.tipZh || '');
    if (!orig && !reason) return;
    const origHTML = /[ᴬᴮᶜ]/.test(orig) ? reconstructionForm(orig) : E(orig);
    tip.innerHTML = `${orig ? `<div class="history-tooltip-orig">${origHTML}</div>` : ''}${reason ? `<p class="history-tooltip-reason">${E(reason)}</p>` : ''}`;
    tip.classList.add('visible');
    const rect = target.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = Math.max(12, Math.min(window.innerWidth - tw - 12, rect.left + rect.width / 2 - tw / 2));
    let top = rect.top - th - 8;
    if (top < 12) top = rect.bottom + 8;
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove('visible');
  }

  document.addEventListener('pointerover', e => {
    const t = e.target.closest?.('[data-rev-tip]');
    if (t) showTooltip(t);
  });
  document.addEventListener('pointerout', e => {
    const t = e.target.closest?.('[data-rev-tip]');
    if (t && !t.contains(e.relatedTarget)) hideTooltip();
  });
  document.addEventListener('focusin', e => {
    const t = e.target.closest?.('[data-rev-tip]');
    if (t) showTooltip(t);
  });
  document.addEventListener('focusout', e => {
    if (e.target.closest?.('[data-rev-tip]')) hideTooltip();
  });
  window.addEventListener('scroll', hideTooltip, true);

  document.addEventListener('click', e => {
    const copyBtn = e.target.closest?.('[data-h-copy-table]');
    if (copyBtn) {
      const tbl = copyBtn.closest('.word-entry-history, #detail-body')?.querySelector('.history-dtable');
      if (tbl) {
        const tsv = [...tbl.querySelectorAll('tr')].map(tr =>
          [...tr.querySelectorAll('th,td')].map(cell => (cell.innerText || cell.textContent).replace(/↗/g, '').replace(/\s+/g, ' ').trim()).join('\t')
        ).join('\n');
        const done = () => {
          const orig = copyBtn.innerHTML;
          copyBtn.textContent = t('已复制', 'Copied');
          setTimeout(() => { copyBtn.innerHTML = orig; }, 1400);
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
    const svgOpen = e.target.closest?.('g[data-open]');
    if (svgOpen && svgOpen.dataset.open) {
      hideTooltip();
      if (document.body.hasAttribute('data-entry-page') && typeof historySharePath === 'function') {
        location.assign(new URL('./' + historySharePath(svgOpen.dataset.open), document.baseURI));
      } else if (typeof openDetail === 'function') openDetail(svgOpen.dataset.open);
      return;
    }
    const dmodeTab = e.target.closest?.('[data-h-dmode]');
    if (dmodeTab) {
      ui.detailMode = dmodeTab.dataset.hDmode;
      hideTooltip();
      const body = document.getElementById('detail-body');
      if (body && lastDetailRec) body.innerHTML = renderDetail(lastDetailRec);
      return;
    }
    const wmodeTab = e.target.closest?.('[data-h-wmode]');
    if (wmodeTab) {
      ui.wordMode = wmodeTab.dataset.hWmode;
      hideTooltip();
      const sec = wmodeTab.closest('[data-word-history-section]');
      const wid = sec?.dataset?.wordHistorySection;
      if (sec && wid && typeof W === 'object' && W?.[wid]) {
        sec.outerHTML = renderWordHistory(W[wid]);
      }
      return;
    }
    const treeNode = e.target.closest?.('[data-h-tree]');
    if (treeNode) {
      const v = treeNode.dataset.hTree;
      ui.node = ui.node === v ? '' : v;
      state.page = 1;
      hideTooltip();
      render();
      return;
    }
    const phonTab = e.target.closest?.('[data-h-phon]');
    const phonNode = e.target.closest?.('[data-h-pkey]');
    if (phonTab || phonNode || e.target.closest?.('#history-reset-phon')) {
      const scrollLeft = document.querySelector('.history-phon-scroll').scrollLeft;
      if (phonTab) {
        ui.phonTab = phonTab.dataset.hPhon;
      } else {
        state.page = 1;
        if (phonNode) {
          const { hCol, hPkey } = phonNode.dataset;
          const group = `${ui.phonTab}.${hCol}`;
          const values = ui.phonFilters.get(group) || new Set();
          if (!values.delete(hPkey)) values.add(hPkey);
          if (values.size) ui.phonFilters.set(group, values);
          else ui.phonFilters.delete(group);
        } else {
          ui.phonFilters.clear();
        }
      }
      hideTooltip();
      render();
      // The whole view is replaced. Keep the rightmost column in reach on
      // narrow screens, and let keyboard users continue from the same button.
      if (!phonTab) document.querySelector('.history-phon-scroll').scrollLeft = scrollLeft;
      const focus = phonNode ? document.getElementById(phonNode.id) : document.querySelector('[data-h-phon][aria-selected="true"]');
      focus?.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest?.('#history-reset-all')) {
      ui.node = '';
      ui.phonFilters.clear();
      ui.rev = '';
      ui.syl = '';
      ui.toneSup = '';
      state.q = '';
      state.page = 1;
      hideTooltip();
      render();
    }
  });

  document.addEventListener('change', e => {
    if (e.target?.id === 'h-filter-rev') {
      ui.rev = e.target.value;
      state.page = 1;
      render();
    } else if (e.target?.id === 'h-filter-syl') {
      ui.syl = e.target.value;
      state.page = 1;
      render();
    } else if (e.target?.id === 'h-filter-ts') {
      ui.toneSup = e.target.value;
      state.page = 1;
      render();
    }
  });

  // Re-render SVG labels, locality names, word-entry history, and open history detail when UI language toggles
  if (typeof MutationObserver !== 'undefined' && document.documentElement) {
    let observedLang = document.documentElement.lang || '';
    const langObs = new MutationObserver(() => {
      const nextLang = document.documentElement.lang || '';
      if (nextLang === observedLang) return;
      observedLang = nextLang;
      hideTooltip();
      if (typeof state === 'object' && state?.view === 'history' && typeof render === 'function') {
        render();
      }
      const dlg = document.getElementById('detail');
      const body = document.getElementById('detail-body');
      if (dlg?.open && body) {
        const wordSec = body.querySelector('[data-word-history-section]');
        if (wordSec) {
          const wid = wordSec.dataset.wordHistorySection;
          if (wid && typeof W === 'object' && W?.[wid]) wordSec.outerHTML = renderWordHistory(W[wid]);
        } else if (lastDetailRec && body.querySelector('.history-flow-wrap, .history-dtable')) {
          body.innerHTML = renderDetail(lastDetailRec);
        }
      }
    });
    langObs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  return { renderView, renderDetail, renderWordHistory, hasWordHistory, wordHistoryContext, pbzTable, pbzMatches, ensureData };
})();

#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const siteDir = path.join(root, 'site');

// Load OpenCC Traditional->Simplified map from site/research.js
const researchSrc = fs.readFileSync(path.join(siteDir, 'research.js'), 'utf8');
const tradMatch = researchSrc.match(/const historicalHanTraditional="([^"]+)"/);
const simpMatch = researchSrc.match(/const historicalHanSimplified="([^"]+)"/);
const hanMap = new Map();
if (tradMatch && simpMatch) {
  const t = [...tradMatch[1]], s = [...simpMatch[1]];
  t.forEach((ch, i) => hanMap.set(ch, s[i] || ch));
}
const simplify = str => [...String(str ?? '')].map(ch => hanMap.get(ch) || ch).join('');
const normalize = str => String(str ?? '').toLowerCase().trim();

const splitZhTokens = s => String(s || '')
  .split(/[、，,;/；/／（）()：:\s]+/)
  .map(x => simplify(normalize(x)).trim())
  .filter(Boolean);

const SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const toSupDigits = s => String(s || '').replace(/[0-9]/g, d => SUP_DIGITS[Number(d)]);

const normFull = s => String(s || '')
  .replace(/（[^）]*）|\([^)]*\)|'[^']*'|[\u4e00-\u9fff]+/g, '')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => String(SUP_DIGITS.indexOf(d)))
  .replace(/ʰ/g, 'h')
  .replace(/ʦ/g, 'ts').replace(/ʨ/g, 'tɕ').replace(/ǳ/g, 'dz').replace(/ʥ/g, 'dʑ')
  .replace(/[\s\-–—·,，;；/／（）()~～\[\]ʔ?？]+/g, '')
  .toLowerCase();

const normSeg = s => normFull(s)
  .replace(/[0-9]+/g, '')
  .replace(/ɲ/g, 'ȵ').replace(/ɑ/g, 'a').replace(/[əɘɤ]/g, 'e').replace(/ɛ/g, 'e')
  .replace(/[ɨɯɿʅ]/g, 'i').replace(/ɔ/g, 'o').replace(/ʉ/g, 'u')
  .replace(/ã/g, 'an').replace(/ẽ/g, 'en').replace(/ĩ/g, 'in').replace(/õ/g, 'on').replace(/ũ/g, 'un');

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= m; i++) {
      const tmp = dp[i];
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[m];
}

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

const YUBAO_POINT_TO_LOC = {
  '60756': 'xianren',
  '60757': 'pojiao',
  '60823': 'wanmipo',
  '60824': 'poluozhai'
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

function displayHead(w) {
  const ipa = (w.notations?.ipa || []).find(x => x?.text)?.text;
  return String(ipa || w.term || '').trim();
}

function cleanPaperVal(v) {
  if (!v) return '';
  const s = String(v).trim();
  if (!s || s.startsWith('#')) return '';
  return s;
}

// 1. Load site/data.json.gz (reconstructions)
const coreData = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(siteDir, 'data.json.gz'))));

// 2. Load history-data.js & pnt-data.js in sandbox
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(siteDir, 'history-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(siteDir, 'pnt-data.js'), 'utf8'), ctx);
const PBZ_REV = ctx.window.HISTORY_REVISIONS || ctx.HISTORY_REVISIONS;
const PNT_DATA = ctx.window.PNT_2207 || ctx.PNT_2207;
if (PBZ_REV?.applyRevisions) PBZ_REV.applyRevisions(coreData);

const pntById = new Map();
const pntListAll = PNT_DATA?.entries || [];
for (const p of pntListAll) pntById.set(p.id, p);

// Attach PNT links via PNT_2207.pbzMap (mirroring history-page.js ensureData)
const pbzMap = PNT_DATA?.pbzMap || {};
const pbzMapExpanded = new Map();
for (const [k, arr] of Object.entries(pbzMap)) {
  if (!Array.isArray(arr)) continue;
  const keys = [k];
  const parts = String(k).split(/[–-]/);
  if (parts.length > 1) keys.push(...parts);
  for (const kk of keys) {
    let list = pbzMapExpanded.get(kk);
    if (!list) { list = []; pbzMapExpanded.set(kk, list); }
    for (const item of arr) {
      const pid = typeof item === 'string' ? item : item?.id;
      if (pid) list.push(pid);
    }
  }
}
for (const r of coreData.reconstructions) {
  const no = r.no ? String(r.no) : '';
  const mapped = no && pbzMapExpanded.get(no);
  if (mapped && mapped.length) {
    const existing = new Set((r.pntLinks || []).map(x => x.id));
    if (!r.pntLinks) r.pntLinks = [];
    for (const pid of mapped) {
      if (!existing.has(pid) && pntById.has(pid)) {
        const p = pntById.get(pid);
        r.pntLinks.push({ id: p.id, pnt: p.pf || p.p3, zh: p.zh });
        existing.add(pid);
      }
    }
  }
}

// 3. Load site/dictionary.json.gz + Yubao 4-point survey files and index by locality
const dictData = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(siteDir, 'dictionary.json.gz'))));
const byLocFull = new Map(); // loc\0full -> entry[]
const byLocSeg = new Map();  // loc\0seg -> entry[]
const byLocAll = new Map();  // loc -> entry[]
let indexedCount = 0;
let yubaoCount = 0;

const pushMap = (map, key, val) => {
  if (!key) return;
  let arr = map.get(key);
  if (!arr) { arr = []; map.set(key, arr); }
  arr.push(val);
};

const indexWord = entry => {
  indexedCount++;
  pushMap(byLocAll, entry.loc, entry);
  for (const k of entry.fulls) pushMap(byLocFull, `${entry.loc}\0${k}`, entry);
  for (const k of entry.segs) pushMap(byLocSeg, `${entry.loc}\0${k}`, entry);
};

for (const w of dictData.words || []) {
  const loc = wordLocalityKey(w);
  if (!loc) continue;
  const ipas = (w.notations?.ipa || []).map(x => x?.text).filter(Boolean);
  const fullSet = new Set();
  for (const x of ipas) {
    for (const seg of String(x).split(/[/／;；~～,，]+/)) {
      const k = normFull(seg);
      if (k) fullSet.add(k);
    }
    const whole = normFull(x);
    if (whole) fullSet.add(whole);
  }
  if (w.term) {
    const k = normFull(w.term);
    if (k) fullSet.add(k);
  }
  const segSet = new Set([...fullSet].map(normSeg).filter(Boolean));
  indexWord({
    id: w.id,
    loc,
    head: displayHead(w),
    en: w.en ? normalize(w.en) : '',
    zh: w.zh ? simplify(normalize(w.zh)) : '',
    zhTokens: splitZhTokens(w.zh),
    fulls: [...fullSet],
    segs: [...segSet]
  });
}

const yubaoManifest = JSON.parse(fs.readFileSync(path.join(siteDir, 'yubao-manifest.json'), 'utf8'));
const yubaoEnglish = JSON.parse(fs.readFileSync(path.join(siteDir, 'yubao-english.json'), 'utf8'));
const yubaoSeen = new Set();
for (const file of yubaoManifest) {
  const part = JSON.parse(fs.readFileSync(path.join(siteDir, file), 'utf8'));
  const loc = YUBAO_POINT_TO_LOC[String(part.point)];
  if (!loc) continue;
  const source = 'yubao-' + part.point;
  for (const [serial, originalZh, raw] of (part.words || [])) {
    const id = `${source}-v-${serial}`;
    const head = toSupDigits(String(raw || '').trim());
    const dedupKey = `${source}|${originalZh}|${head.replace(/\s+/g, '')}`;
    if (yubaoSeen.has(dedupKey)) continue;
    yubaoSeen.add(dedupKey);
    const enRaw = yubaoEnglish.serialOverrides?.[serial] || yubaoEnglish.glosses?.[originalZh] || '';
    const fullSet = new Set();
    for (const seg of String(raw || '').split(/[\s/／~～,，]+/)) {
      const k = normFull(seg);
      if (k) fullSet.add(k);
    }
    const whole = normFull(raw);
    if (whole) fullSet.add(whole);
    const segSet = new Set([...fullSet].map(normSeg).filter(Boolean));
    indexWord({
      id,
      loc,
      head,
      en: enRaw ? normalize(enRaw) : '',
      zh: originalZh ? simplify(normalize(originalZh)) : '',
      zhTokens: splitZhTokens(originalZh),
      fulls: [...fullSet],
      segs: [...segSet]
    });
    yubaoCount++;
  }
}

console.log(`Indexed ${indexedCount} localized entries (${yubaoCount} Yubao) across ${coreData.reconstructions.length} PBz + ${pntListAll.length} PNT sets.`);

// Strictly link ONLY paper-attested localities whose dictionary entry phonologically matches the paper form.
function matchRecord(pbzRec, pntRec, glossZh, glossEn) {
  const paperByLoc = new Map();
  const putPaper = (loc, val) => {
    const clean = cleanPaperVal(val);
    if (!loc || !clean || paperByLoc.has(loc)) return;
    paperByLoc.set(loc, clean);
  };
  if (pbzRec?.extraReflexes) {
    for (const [k, v] of Object.entries(pbzRec.extraReflexes)) putPaper(PAPER_KEY_TO_LOC[k], v);
  }
  if (pbzRec?.reflexes) {
    for (const [k, v] of Object.entries(pbzRec.reflexes)) putPaper(PAPER_KEY_TO_LOC[k], v);
  }
  const pntList = pntRec ? [pntRec] : (pbzRec?.pntLinks || []).map(l => pntById.get(l.id)).filter(Boolean);
  for (const p of pntList) {
    if (!p?.r) continue;
    for (const k of ['TS21', 'PJ', 'DF', 'FX', '60757', '60823', '60756', 'BJ', 'BR']) {
      if (p.r[k]) putPaper(k === 'BJ' && p.witnesses?.BJ ? 'baojing' : PAPER_KEY_TO_LOC[k], p.r[k]);
    }
  }

  const enNorm = glossEn ? normalize(glossEn) : '';
  const zhNorm = glossZh ? simplify(normalize(glossZh)) : '';
  const zhTokens = new Set(splitZhTokens(glossZh));
  for (const p of pntList) for (const tok of splitZhTokens(p?.zh)) zhTokens.add(tok);

  const byLoc = {};
  for (const [loc, pval] of paperByLoc.entries()) {
    const parts = pval.split(/[/／;；、~～,，]/).map(s => s.trim()).filter(Boolean);
    const pFulls = [...new Set(parts.map(normFull).filter(Boolean))];
    const pSegs = [...new Set(parts.map(normSeg).filter(Boolean))];
    if (!pSegs.length) continue;

    // Fast path: check exact full-IPA and exact segmental-IPA buckets first
    const candSet = new Set();
    for (const pf of pFulls) for (const w of (byLocFull.get(`${loc}\0${pf}`) || [])) candSet.add(w);
    for (const ps of pSegs) for (const w of (byLocSeg.get(`${loc}\0${ps}`) || [])) candSet.add(w);

    const scoreWord = (w, allowNear) => {
      const exactGloss = (enNorm && w.en === enNorm) || (zhNorm && w.zh === zhNorm);
      const tokenGloss = w.zhTokens.some(tok => zhTokens.has(tok));
      const subGloss = Boolean(zhNorm && w.zh && (w.zh.includes(zhNorm) || zhNorm.includes(w.zh)));
      const anyGloss = exactGloss || tokenGloss || subGloss;
      const fullHit = pFulls.some(pf => w.fulls.includes(pf));
      const segHit = pSegs.some(ps => w.segs.includes(ps));
      if (fullHit && anyGloss) return 100 + (exactGloss ? 20 : tokenGloss ? 10 : 5);
      if (segHit && anyGloss) return 60 + (exactGloss ? 20 : tokenGloss ? 10 : 5);
      if (allowNear && anyGloss) {
        const nearHit = pSegs.some(ps => ps.length >= 3 && w.segs.some(ws => ws.length >= 3 && lev(ps, ws) <= 1));
        if (nearHit) return 30 + (exactGloss ? 15 : tokenGloss ? 8 : 3);
      }
      return 0;
    };

    let best = null, bestScore = 0;
    for (const w of candSet) {
      const sc = scoreWord(w, false);
      if (sc > bestScore) { bestScore = sc; best = w; }
    }
    // Slow fallback only if no exact segmental match was found: allow edit distance <= 1 on segments of length >= 3 with gloss match
    if (!best) {
      const pool = byLocAll.get(loc) || [];
      for (const w of pool) {
        const sc = scoreWord(w, true);
        if (sc > bestScore) { bestScore = sc; best = w; }
      }
    }
    if (best) byLoc[loc] = [[best.id, best.head]];
  }
  // Source-specific comparisons can have several forms at the same point.
  // Keep each reading paired with its own original word ID. The reader build
  // maps those IDs to canonical entries even after dictionary mergers.
  if (pntRec?.witnesses) {
    const reviewed = {};
    for (const [key, ids] of Object.entries(pntRec.witnesses)) {
      const loc = key === 'BJ' ? 'baojing' : PAPER_KEY_TO_LOC[key];
      const forms = pntRec.r[key]?.split(' / ');
      if (!loc || forms?.length !== ids.length || !ids.length) {
        throw Error(`Invalid witness list for ${pntRec.id} / ${key}`);
      }
      ids.forEach((id, i) => (reviewed[loc] ||= []).push([id, forms[i], key]));
    }
    Object.assign(byLoc, reviewed);
  }
  return Object.keys(byLoc).length ? byLoc : null;
}

const pbzNoToId = new Map();
for (const r of coreData.reconstructions) if (r.no) pbzNoToId.set(String(r.no), r.id);
const pbzById = new Map(coreData.reconstructions.map(r => [r.id, r]));

const out = {};
let linkCount = 0;
let entryCount = 0;

for (const r of coreData.reconstructions) {
  const m = matchRecord(r, null, r.zh, r.en);
  if (m) {
    out[r.id] = m;
    entryCount++;
    for (const arr of Object.values(m)) linkCount += arr.length;
  }
}

for (const p of pntListAll) {
  let linkedPbz = null;
  if (p.pbz) {
    const mm = String(p.pbz).match(/^#([?0-9–-]+)/);
    const id = mm && pbzNoToId.get(mm[1]);
    if (id) linkedPbz = pbzById.get(id) || null;
  }
  const m = matchRecord(linkedPbz, p, linkedPbz?.zh || p.zh, linkedPbz?.en || '');
  if (m) {
    out[p.id] = m;
    entryCount++;
    for (const arr of Object.values(m)) linkCount += arr.length;
  }
}

const outPath = path.join(siteDir, 'history-word-links.js');
const content = `/* Precomputed PBz/PNT -> phonologically verified dictionary entry links. Generated by scripts/build-history-word-links.cjs. */\nwindow.HISTORY_WORD_LINKS=${JSON.stringify(out)};\n`;
fs.writeFileSync(outPath, content, 'utf8');
console.log(`Wrote ${outPath}: ${entryCount} entries, ${linkCount} verified links, ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);

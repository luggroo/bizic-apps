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
const normIpaKey = s => String(s || '')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => String(SUP_DIGITS.indexOf(d)))
  .replace(/ʰ/g, 'h')
  .replace(/ʦ/g, 'ts').replace(/ʨ/g, 'tɕ').replace(/ǳ/g, 'dz').replace(/ʥ/g, 'dʑ')
  .replace(/[\s\-–—·,，;；/／（）()~～\[\]]+/g, '')
  .toLowerCase();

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

function toSupDigits(s) {
  return String(s || '').replace(/[0-9]/g, d => SUP_DIGITS[Number(d)]);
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

// 3. Load site/dictionary.json.gz + Yubao 4-point survey files and index words
const dictData = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(siteDir, 'dictionary.json.gz'))));
const words = [];
const byZhTok = new Map();
const byEn = new Map();
const byIpaLoc = new Map();

const pushMap = (map, key, val) => {
  if (!key) return;
  let arr = map.get(key);
  if (!arr) { arr = []; map.set(key, arr); }
  arr.push(val);
};

const indexWord = entry => {
  words.push(entry);
  for (const tok of entry.zhTokens) pushMap(byZhTok, tok, entry);
  if (entry.en) pushMap(byEn, entry.en, entry);
  for (const k of entry.ipaKeys) pushMap(byIpaLoc, `${entry.loc}\0${k}`, entry);
};

for (const w of dictData.words || []) {
  const loc = wordLocalityKey(w);
  if (!loc) continue;
  const ipaSet = new Set();
  for (const x of (w.notations?.ipa || [])) if (x?.text) ipaSet.add(normIpaKey(x.text));
  if (w.term) ipaSet.add(normIpaKey(w.term));
  ipaSet.delete('');
  indexWord({
    id: w.id,
    loc,
    head: displayHead(w),
    en: w.en ? normalize(w.en) : '',
    zh: w.zh ? simplify(normalize(w.zh)) : '',
    zhTokens: splitZhTokens(w.zh),
    ipaKeys: [...ipaSet]
  });
}

// Also index Yubao 60756 (仙仁), 60757 (坡脚), 60823 (碗米坡), 60824 (婆罗寨)
const yubaoManifest = JSON.parse(fs.readFileSync(path.join(siteDir, 'yubao-manifest.json'), 'utf8'));
const yubaoEnglish = JSON.parse(fs.readFileSync(path.join(siteDir, 'yubao-english.json'), 'utf8'));
const yubaoSeen = new Set();
let yubaoCount = 0;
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
    const ipaSet = new Set();
    for (const seg of String(raw || '').split(/[\s/／~～,，]+/)) {
      const k = normIpaKey(seg);
      if (k) ipaSet.add(k);
    }
    const whole = normIpaKey(raw);
    if (whole) ipaSet.add(whole);
    indexWord({
      id,
      loc,
      head,
      en: enRaw ? normalize(enRaw) : '',
      zh: originalZh ? simplify(normalize(originalZh)) : '',
      zhTokens: splitZhTokens(originalZh),
      ipaKeys: [...ipaSet]
    });
    yubaoCount++;
  }
}

console.log(`Indexed ${words.length} localized entries (${yubaoCount} Yubao) across ${coreData.reconstructions.length} PBz + ${pntListAll.length} PNT sets.`);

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
      if (p.r[k]) putPaper(PAPER_KEY_TO_LOC[k], p.r[k]);
    }
  }

  const enNorm = glossEn ? normalize(glossEn) : '';
  const zhNorm = glossZh ? simplify(normalize(glossZh)) : '';
  const zhTokens = new Set(splitZhTokens(glossZh));
  for (const p of pntList) for (const tok of splitZhTokens(p?.zh)) zhTokens.add(tok);

  // Gather candidate words from indexed maps (deduped)
  const candSet = new Set();
  if (enNorm) for (const w of (byEn.get(enNorm) || [])) candSet.add(w);
  for (const tok of zhTokens) for (const w of (byZhTok.get(tok) || [])) candSet.add(w);
  for (const [loc, val] of paperByLoc.entries()) {
    const parts = val.split(/[/／;；、~～,，]/).map(normIpaKey).filter(Boolean);
    for (const pp of parts) {
      for (const w of (byIpaLoc.get(`${loc}\0${pp}`) || [])) candSet.add(w);
    }
  }

  const hits = [];
  for (const w of candSet) {
    const exactGloss = (enNorm && w.en === enNorm) || (zhNorm && w.zh === zhNorm);
    const tokenGloss = w.zhTokens.some(tok => zhTokens.has(tok));
    const paper = paperByLoc.get(w.loc);
    let ipaMatch = false;
    if (paper) {
      const pParts = paper.split(/[/／;；、~～,，]/).map(normIpaKey).filter(Boolean);
      ipaMatch = pParts.some(pp => w.ipaKeys.includes(pp));
    }
    if (exactGloss || tokenGloss || (ipaMatch && (tokenGloss || (zhNorm && w.zh && (w.zh.includes(zhNorm) || zhNorm.includes(w.zh)))))) {
      hits.push({ w, score: (ipaMatch ? 4 : 0) + (exactGloss ? 2 : 0) + (tokenGloss ? 1 : 0) });
    }
  }
  hits.sort((a, b) => b.score - a.score);

  const byLoc = {};
  for (const h of hits) {
    const bucket = byLoc[h.w.loc] || (byLoc[h.w.loc] = []);
    if (!bucket.some(x => x[0] === h.w.id) && bucket.length < 3) {
      bucket.push([h.w.id, h.w.head]);
    }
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
const content = `/* Precomputed PBz/PNT -> dictionary entry links. Generated by scripts/build-history-word-links.cjs. */\nwindow.HISTORY_WORD_LINKS=${JSON.stringify(out)};\n`;
fs.writeFileSync(outPath, content, 'utf8');
console.log(`Wrote ${outPath}: ${entryCount} entries, ${linkCount} links, ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);

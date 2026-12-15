// Build dictionary witnesses from the corrected Han–Tujia TSV.
// Usage: node scripts/import-han-tujia.cjs source.tsv [site]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const boundaryReviews = require('./han-tujia-boundary-reviews.json');
const { crossCheckNV, groupSourceWords, isNoun, isVerb } = require('./han-tujia-lexical-evidence.cjs');

const SOURCE = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const TITLE = '田禹顺、田辉《汉土家语词典》（2021）';
const BOOK = 'https://drive.google.com/file/d/1GzYirwm4E_uQ1-SJ1w1ACDvHQ1ec56m8/view';
const SCHEME = '叶式拼音';
const syllable = '[a-züê]*?[aeiouüê][a-züê]*?[xfrv]';
const han = /\p{Script=Han}/u;
const cleanGloss = value => value.replace(/[\s~～\p{P}]/gu, '');
const signature = parts => parts.join(' ');
const almostSame = (a, b) => a === b || Math.min(a.length, b.length) >= 2 && (a.includes(b) || b.includes(a));

function spellingParts(text) {
  const parts = [...text.matchAll(new RegExp(syllable, 'gi'))];
  if (!parts.length || /[^\s'’\-]/u.test(text.replace(new RegExp(syllable, 'gi'), ''))) return null;
  return {
    units: parts.map(part => part[0]),
    separators: parts.slice(1).map((part, i) => {
      const separator = text.slice(parts[i].index + parts[i][0].length, part.index);
      return separator.includes('-') ? '-' : separator.trim() ? "'" : separator ? ' ' : '';
    }),
    affix: text.trim().startsWith('-'),
  };
}

function joinParts(units, separators) {
  return units.reduce((text, unit, i) => i ? text + separators[i - 1] + unit : unit, '');
}

// Require both the source syllables and their sense before reusing a reviewed boundary.
const wordReviews = new Map();
const exampleReviews = new Map();
for (const [spelling, glosses, contexts = glosses, status] of Object.values(boundaryReviews).flat()) {
  const parsed = spellingParts(spelling);
  if (!parsed) throw new Error('Invalid reviewed spelling: ' + spelling);
  const review = { ...parsed, basis: status === 'partial' ? 'unreviewed' : 'reviewed' };
  for (const gloss of glosses.split(' ').filter(Boolean)) {
    const key = signature(parsed.units) + '\0' + gloss;
    if (wordReviews.has(key)) throw new Error('Duplicate boundary review: ' + spelling + ' / ' + gloss);
    wordReviews.set(key, review);
  }
  if (contexts) {
    const first = parsed.units[0];
    if (!exampleReviews.has(first)) exampleReviews.set(first, []);
    exampleReviews.get(first).push({ ...review, contexts: contexts.split(' ') });
  }
}
for (const reviews of exampleReviews.values()) reviews.sort((a, b) => b.units.length - a.units.length);

function reviewWord(units, gloss) {
  return wordReviews.get(signature(units) + '\0' + cleanGloss(gloss));
}

function reviewExample(units, zh, inferred) {
  const gloss = cleanGloss(zh);
  const separators = inferred.separators.slice();
  let reviewed = 0;
  let partial = false;
  for (let start = 0; start < units.length;) {
    const match = exampleReviews.get(units[start])?.find(review =>
      review.units.every((unit, i) => unit === units[start + i]) &&
      review.contexts.some(context => gloss.includes(context)));
    if (!match) {
      start++;
      continue;
    }
    const end = start + match.units.length;
    separators.splice(start, match.separators.length, ...match.separators);
    if (start && separators[start - 1] === '') separators[start - 1] = ' ';
    if (end < units.length && separators[end - 1] === '' &&
        !PARTICLE_UNITS.has(units[end])) separators[end - 1] = ' ';
    reviewed += match.units.length;
    partial ||= match.basis === 'unreviewed';
    start = end;
  }
  return { ...inferred, separators, basis: partial ? 'unreviewed' : reviewed === units.length ? 'reviewed' : inferred.basis };
}

function withSiteSpelling(text, ipa, site) {
  const canonical = text.toLowerCase().replace(/([zcsr])ie(?=[xfrv])/g, (_, onset) => site.normalizeNorthernSibilantRime(onset + 'ie'));
  return site.normalizeYeInitials(canonical, ipa);
}

function sourceSpelling(row) {
  if (row.tujia_pinyin) return { ye: row.tujia_pinyin, ipa: row.ipa };
  // Some transcribed rows have an unmatched angle bracket around the pronunciation.
  const beforeExample = row.raw_entry.split('*', 1)[0];
  const matches = [...beforeExample.matchAll(/(?:\]\s*<?|<)\s*([a-züê]+(?:\s+[a-züê]+)*)\s*>?\s*\(\s*([^()]+[⁰¹²³⁴⁵⁶⁷⁸⁹])\s*\)/giu)];
  if (matches.length === 1 && spellingParts(matches[0][1])) {
    return { ye: matches[0][1], ipa: matches[0][2], recovered: true };
  }
  return { ye: '', ipa: '' };
}

function splitClauses(text) {
  return text.split(/([,，、;；.。!?！？…•·]+)/u);
}

function normalizedIPA(ipa, groups, site) {
  const source = site.normalizeIPA(ipa);
  const pieces = splitClauses(source);
  const phonetic = pieces.filter((part, i) => i % 2 === 0 && part.trim());
  if (phonetic.length !== groups.length) return source;
  let index = 0;
  return pieces.map((part, i) => {
    if (i % 2 || !part.trim()) return part;
    const group = groups[index++];
    const units = part.trim().match(/[^⁰¹²³⁴⁵⁶⁷⁸⁹]+[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu);
    if (!group || units?.length !== group.units.length) return part;
    return (group.affix ? '-' : '') + joinParts(units.map(unit => unit.replace(/\s+/gu, '')), group.separators);
  }).join('');
}

// The source contains homophones for most particles. Select them by construction.
const ASPECT = new Map([
  ['liaov', '了'], ['liaor', '了'], ['luv', '了'], ['lur', '了'],
  ['bor luf', '了'], ['bor lar huf', '了'], ['bor lar', '过'], ['bor xif', '着'],
  ['bor mor', '着'], ['bov lav', '着'], ['bor', '着'], ['bov', '着'],
  ['liev', '了'], ['huv', '了'], ['tav', '不'], ['daf', '不'],
  ['lav huv', '正在'], ['lav niev', '还在'], ['daov huv', '得了'], ['tir huf', '必须'],
]);
const ASSOCIATIVE = new Set(['niev', 'nier', 'nier xif', 'niev xif', 'xir', 'xif']);
const NOMINAL = new Set(['mav', 'mav dev']);
const PARTICLES = new Set([...ASPECT.keys(), ...ASSOCIATIVE, ...NOMINAL]);
const PARTICLE_UNITS = new Set([...PARTICLES].flatMap(form => form.split(' ')));
const VERB_GLOSSES = new Set(
  '种 播种 耕种 栽 插 移植 收割 收 种植 吃 喝 啃 咬 嚼 吞 尝 煮 炒 烧 蒸 炖 煎 炸 腌 烤 煨 熬 做 制 造 打 揍 打死 开 关 抬 挑 扛 抱 提 拿 背 抓 挂 放 拴 缚 绑 捆 拧 绞 拉 推 扯 拔 摘 割 砍 伐 切 劈 破 拆 剥 拍 捏 捣 挖 填 搭 盖 铺 扫 擦 抹 抛 扔 甩 磨 洗 刷 穿 戴 脱 梳 织 缝 绣 补 裁 买 卖 换 送 还 借 给 取 领 喂 养 放养 认 找 见 看 读 听 瞧 望 闻 摸 说 讲 叫 喊 唱 读 写 骂 问 答 学 教 记 想 知道 懂 得 得到 生 死 杀 救 哭 笑 跑 走 来 去 爬 上 下 掉 睡 醒 躺 坐 站 碰 撞 撒 踢 踩 蹬 捅 戳 射 播 浇 舀 赶 等 进 出 跳 逃 追 玩 渡 称 数 赌 骗 迎 接 防 防止 搅 抢 喊 吹 哄 骑 搬 捉 拍 割 稳 擤'.split(' '),
);
const EXPLICIT_PHRASES = new Map([
  ['jief riv', ['播种', '耕种', '耕作', '稼穑', '劳作', '生产', '务农', '种地', '种田', '做活儿']],
  ['zir gaf', ['吃饭', '吃干饭']],
  ['ser kiev riv', ['种田']],
  ['guf wov', ['洗脸']], ['cer zav', ['洗澡']], ['siv bav zaf', ['洗衣服']],
  ['kar gav', ['砍柴']], ['kar mongr tav', ['砍树']], ['kar tongr liaor', ['砍树']],
  ['lav hxif', ['走路', '行走']],
]);
const LEXICAL = new Map([
  ['ax liex', '蛋'], ['af af', '搅'], ['ar sir', '白'], ['av ser', '谁'],
]);
const PERSON = new Map([['ngaf', '我'], ['nif', '你'], ['guof', '他'], ['nganf', '我们']]);

function makeReferences(rows, existingWords, site) {
  const meanings = new Map();
  const matches = new Map();
  const verbs = new Set();
  const nouns = new Map();
  const predicates = new Map();
  const attestedNV = new Map();
  const toneMatches = new Map();
  const looseKey = units => signature(units.map(unit => unit.replace(/v$/u, 'x')));
  const index = (map, key, value) => {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(value);
  };
  function add(form, zh, pos) {
    const parsed = spellingParts(form);
    if (!parsed || parsed.affix) return;
    const key = signature(parsed.units);
    if (!meanings.has(key)) meanings.set(key, new Set());
    for (const value of zh.split(/[;；、，]/u).map(cleanGloss).filter(Boolean)) {
      meanings.get(key).add(value);
      const verb = VERB_GLOSSES.has(value) || /^(?:vt\.?|vi\.?|v\.?|动词|及物动词|不及物动词)$/i.test(pos);
      if (verb) verbs.add(key);
      if (verb || !pos && isVerb(value)) index(predicates, key, value);
      if (/^(?:n\.?|noun|名词)$/i.test(pos) || !pos && isNoun(value)) index(nouns, key, value);
    }
  }
  for (const row of rows) {
    const reading = row.reading;
    if (!reading.ye) continue;
    for (const part of splitClauses(withSiteSpelling(reading.ye, reading.ipa, site))) add(part, row.headword, '');
  }
  for (const word of existingWords) {
    for (const value of word._display?.ye ?? []) {
      if (value.ambiguous) continue;
      const parsed = spellingParts(value.text);
      if (!parsed) continue;
      const key = signature(parsed.units);
      add(value.text, word.zh, word.pos);
      if (!matches.has(key)) matches.set(key, []);
      const reference = { ...parsed, meanings: word.zh.split(/[;；、，]/u).map(cleanGloss) };
      matches.get(key).push(reference);
      const loose = looseKey(parsed.units);
      if (!toneMatches.has(loose)) toneMatches.set(loose, []);
      toneMatches.get(loose).push(reference);
    }
  }
  // A source example of the form “~N” can independently establish that its
  // attested verb follows N, even if the Chinese noun lacks a WordNet sense.
  for (const row of rows) {
    const gloss = cleanGloss(row.headword);
    for (const example of row.examples.split(' | ')) {
      const match = example.match(/^\*\s*[~～]\s*(\p{Script=Han}{1,7})\s*<([^<>]+)>[。！.!]?$/u);
      if (!match) continue;
      const parsed = spellingParts(withSiteSpelling(match[2], '', site));
      if (!parsed) continue;
      for (let after = 1; after < parsed.units.length; after++) {
        const predicate = signature(parsed.units.slice(after));
        if (!predicates.get(predicate)?.has(gloss)) continue;
        const key = signature(parsed.units);
        if (!attestedNV.has(key)) attestedNV.set(key, []);
        attestedNV.get(key).push({ gloss: gloss + match[1], after, verbEnd: parsed.units.length });
      }
    }
  }
  return { meanings, matches, verbs, nouns, predicates, attestedNV, toneMatches, looseKey };
}

function evidence(units, zh, references, inSentence) {
  const key = signature(units);
  const { meanings, matches, verbs, toneMatches, looseKey } = references;
  const gloss = cleanGloss(zh);
  const lexical = Array(units.length - 1).fill('');
  const matchingGloss = value => value.meanings.some(value => almostSame(value, gloss));
  const exactTone = (matches.get(key) ?? []).filter(matchingGloss);
  // The introduction explicitly records 55 ~ 53 alternation. Borrow boundary evidence only.
  const exact = exactTone.length ? exactTone : (toneMatches.get(looseKey(units)) ?? []).filter(matchingGloss);
  const patterns = new Map(exact.map(value => [JSON.stringify([value.separators, value.affix]), value]));
  if (patterns.size === 1) {
    const { separators, affix } = patterns.values().next().value;
    return { separators, affix, basis: 'site' };
  }
  if (EXPLICIT_PHRASES.get(key)?.includes(gloss)) {
    lexical[units.length - 2] = ' ';
    return { separators: lexical, basis: 'object-verb' };
  }
  const phrase = [];
  for (let i = 1; i < units.length; i++) {
    const left = signature(units.slice(0, i));
    const right = signature(units.slice(i));
    if (!verbs.has(right)) continue;
    const objects = meanings.get(left) ?? [];
    const predicates = meanings.get(right) ?? [];
    if ([...predicates].some(verb => [...objects].some(object => gloss === verb + object))) phrase.push(i);
  }
  if (phrase.length === 1) {
    lexical[phrase[0] - 1] = ' ';
    return { separators: lexical, basis: 'object-verb' };
  }
  if (units.length === 2 && isPersonalSubject(units[0], gloss) && verbs.has(units[1])) {
    return { separators: [' '], basis: 'subject-predicate' };
  }
  for (let i = 1; i < units.length; i++) {
    const left = signature(units.slice(0, i));
    const right = signature(units.slice(i));
    const aspect = ASPECT.get(right);
    const nominal = NOMINAL.has(right);
    const associative = ASSOCIATIVE.has(right);
    if (!aspect && !nominal && !associative) continue;
    const base = units.slice(0, i);
    const predicateEnd = base.findIndex((_, start) => verbs.has(signature(base.slice(start))));
    const nominalGloss = /(?:的人|者|之人|员|工|民|客|家|手|徒|生|师|夫|妇|人|匠|翁|汉|士|母|父|婿)$/u;
    const localGloss = meanings.get(left) ?? new Set();
    const prefix = [...localGloss].some(meaning => gloss.startsWith(meaning));
    const glossMatches = nominal ? nominalGloss.test(gloss) || inSentence && /的人|者/u.test(gloss)
      : associative ? (inSentence ? /的/u : /的$/u).test(gloss)
      : !!aspect && (inSentence ? gloss.includes(aspect) : gloss.endsWith(aspect) || gloss.startsWith(aspect));
    const canAttach = predicateEnd >= 0 || associative && (prefix || inSentence && meanings.has(left));
    if (!canAttach || !glossMatches) continue;
    const explicitBase = EXPLICIT_PHRASES.get(left);
    if (explicitBase) lexical[i - 2] = ' ';
    else if (predicateEnd > 0) lexical[predicateEnd - 1] = ' ';
    lexical[i - 1] = '-';
    for (let j = i; j < lexical.length; j++) lexical[j] = '-';
    return { separators: lexical, basis: 'suffix' };
  }
  if (units.length === 1) return { separators: lexical, basis: 'single' };
  return null;
}

function isPersonalSubject(unit, gloss) {
  const meaning = PERSON.get(unit);
  return !!meaning && (gloss.includes(meaning) || meaning === '他' && gloss.includes('她'));
}

function addLexicalEvidence(lexicon, group, zh) {
  const key = signature(group.units);
  if (!lexicon.has(key)) lexicon.set(key, []);
  const candidates = lexicon.get(key);
  const boundaries = JSON.stringify(group.separators);
  let candidate = candidates.find(item => item.boundaries === boundaries);
  if (!candidate) {
    candidate = { ...group, boundaries, glosses: new Set() };
    candidates.push(candidate);
  }
  if (zh) candidate.glosses.add(zh);
  if (group.basis !== 'unreviewed') candidate.basis = group.basis;
}

function segmentText(units, zh, lexicon, references, example) {
  const direct = evidence(units, zh, references, false);
  // A single syllable may be a productive suffix of the previous word in the sentence.
  if (direct && units.length > 1) return direct;
  const gloss = cleanGloss(zh);
  const best = [{ score: 0, separators: [], provisional: false }];
  for (let end = 1; end <= units.length; end++) {
    let winner;
    for (let start = Math.max(0, end - 10); start < end; start++) {
      const span = units.slice(start, end);
      const key = signature(span);
      const options = [...(lexicon.get(key) ?? [])];
      if (span.length === 1) options.push({ separators: [], glosses: new Set(), basis: 'single' });
      else if (example) {
        const derived = evidence(span, zh, references, true);
        if (derived && derived.basis === 'suffix') options.push({ ...derived, glosses: new Set() });
      }
      for (const option of options) {
        if (option.affix) continue;
        const subjectIndex = span.findIndex((unit, i) => i < span.length - 1 && isPersonalSubject(unit, gloss) && ['mev', 'sif'].includes(span[i + 1]));
        if (subjectIndex >= 0 && option.separators[subjectIndex] !== ' ') continue;
        const previous = best[start];
        const matchesGloss = [...option.glosses].some(meaning => meaning && gloss.includes(meaning));
        // Use a broad source gloss only with matching context. A reviewed site word
        // can still disambiguate lexical boundaries when the example is a free translation.
        if (span.length > 1 && option.basis === 'unreviewed' && !matchesGloss) continue;
        if (span.length > 1 && !matchesGloss && span.some(unit => PARTICLE_UNITS.has(unit)) &&
            option.basis !== 'site') continue;
        const score = previous.score + (matchesGloss ? 3 * span.length + 1 : 0) +
          (span.length - 1) * (option.basis === 'suffix' ? 3.1 : option.basis === 'site' ? 2.2 : 1.2) -
          (span.length === 1 ? 0.3 : 0);
        if (!winner || score > winner.score) {
          winner = {
            score,
            separators: [...previous.separators, ...(start ? [' '] : []), ...option.separators],
            provisional: previous.provisional || option.basis === 'unreviewed' || span.length === 1 && !matchesGloss,
          };
        }
      }
    }
    best.push(winner);
  }
  const result = best.at(-1);
  return { separators: result.separators, basis: result.provisional ? 'unreviewed' : 'lexicon' };
}

function normalizeText(text, ipa, zh, site, identify) {
  const groups = [];
  const pieces = splitClauses(withSiteSpelling(text, ipa, site));
  const ye = pieces.map((value, i) => {
    if (i % 2) return value;
    const part = value.trim();
    if (!part) return part;
    const parsed = spellingParts(part);
    if (!parsed) {
      groups.push(null);
      return part;
    }
    const result = identify(parsed, zh);
    const group = { ...parsed, ...result };
    groups.push(group);
    return (group.affix ? '-' : '') + joinParts(group.units, group.separators);
  }).join('').replace(/([,，、;；.。!?！？…•·]+)(?=[a-züê])/giu, '$1 ');
  return { ye, ipa: normalizedIPA(ipa, groups, site), groups };
}

function exampleItems(row, site, lexicon, references) {
  const split = row.examples ? row.examples.split(' | ') : [];
  return split.map((raw, index) => {
    const firstForm = raw.indexOf('<');
    const originalZh = firstForm < 0 ? raw : raw.slice(0, firstForm);
    const zh = originalZh.replace(/^\*\s*/u, '').replace(/\[[^\]]*\]/gu, '').replace(/[~～]/gu, row.headword).trim();
    const forms = [...raw.matchAll(/<([^<>]*)>/gu)].map(match => {
      const originalYe = match[1].trim();
      const normalized = normalizeText(originalYe, '', zh, site, parsed => {
        const audit = crossCheckNV(parsed.units, cleanGloss(zh), references, ASPECT);
        const segments = audit.status === 'supported' ? { separators: audit.separators, basis: 'object-verb' }
          : segmentText(parsed.units, zh, lexicon, references, true);
        return reviewExample(parsed.units, zh, segments);
      });
      return { ye: normalized.ye, originalYe, boundaryReview: normalized.groups.some(group => !group || group.basis === 'unreviewed') };
    });
    return { id: row.id + '-ex-' + (index + 1), zh, forms, original: raw, page: row.printed_page, pdfPage: row.pdf_page };
  });
}

function importSource(sourcePath, root) {
  const existing = name => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, name + '.json.gz'))));
  const write = (name, data) => fs.writeFileSync(path.join(root, name + '.json.gz'), zlib.gzipSync(JSON.stringify(data), { level: 9 }));
  const input = fs.readFileSync(sourcePath);
  const sourceSHA256 = createHash('sha256').update(input).digest('hex');
  const rows = JSON.parse(execFileSync('python3', ['-c', [
    'import csv,json,sys',
    "with open(sys.argv[1], encoding='utf-8-sig', newline='') as f:",
    " print(json.dumps(list(csv.DictReader(f, delimiter='\\t')), ensure_ascii=False))",
  ].join('\n'), sourcePath], { maxBuffer: 48 * 1024 * 1024 }));
  if (!rows.length || !rows.every(row => /^\d+$/u.test(row.printed_page) && /^\d+$/u.test(row.sense_no) && han.test(row.headword))) {
    throw new Error('Unexpected dictionary TSV schema');
  }
  const data = existing('data');
  const dictionary = existing('dictionary');
  const prepared = existing('prepared/core');
  const site = vm.createContext({
    localStorage: { getItem: () => null },
    document: { addEventListener() {} },
  });
  for (const file of ['notation-profiles.js', 'ipa-normalize.js', 'notation-ui.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), site, { filename: file });
  }
  const duplicates = new Map();
  for (const row of rows) {
    row.reading = sourceSpelling(row);
    const fingerprint = [row.printed_page, row.headword, row.cn_pinyin, row.sense_no, row.reading.ye, row.reading.ipa].join('\0');
    const base = 'han-tujia-' + row.printed_page + '-' + createHash('sha256').update(fingerprint).digest('hex').slice(0, 14);
    const occurrence = (duplicates.get(base) ?? 0) + 1;
    duplicates.set(base, occurrence);
    row.id = occurrence === 1 ? base : base + '-' + occurrence;
  }
  const references = makeReferences(rows, prepared.words.filter(word => word.source !== SOURCE), site);
  const inferWord = (parsed, zh) => {
    const audit = crossCheckNV(parsed.units, cleanGloss(zh), references, ASPECT);
    const existing = evidence(parsed.units, zh, references, false);
    if (existing?.basis === 'site' || existing?.basis === 'object-verb') return { ...existing, audit };
    if (audit.status === 'supported') return { separators: audit.separators, basis: 'object-verb', audit };
    return { ...(existing ?? { separators: Array(parsed.units.length - 1).fill(''), basis: 'unreviewed' }), audit };
  };
  const lexicon = new Map();
  for (const options of references.matches.values()) {
    for (const { meanings, ...group } of options) {
      for (const gloss of meanings) addLexicalEvidence(lexicon, { ...group, basis: 'site' }, gloss);
    }
  }
  for (const row of rows) {
    const { ye, ipa } = row.reading;
    row.zh = row.headword === '阿' ? LEXICAL.get(ye) ?? row.headword : row.headword;
    row.normalized = normalizeText(ye, ipa, row.zh, site, parsed => inferWord(parsed, row.zh));
    if (row.normalized.groups.length === 1 && row.normalized.groups[0]) {
      addLexicalEvidence(lexicon, row.normalized.groups[0], cleanGloss(row.zh));
    }
  }
  const words = [];
  const retained = [];
  for (const row of rows) {
    const { reading } = row;
    const hasReview = row.normalized.groups.some(group => group && reviewWord(group.units, row.zh));
    const normalized = hasReview ? normalizeText(reading.ye, reading.ipa, row.zh, site, parsed => {
      const inferred = inferWord(parsed, row.zh);
      const reviewed = reviewWord(parsed.units, row.zh);
      return reviewed ? { ...reviewed, audit: inferred.audit } : inferred;
    }) : row.normalized;
    const examples = exampleItems(row, site, lexicon, references);
    const original = {
      rowType: row.headword_type, headword: row.headword, pinyin: row.cn_pinyin, sense: Number(row.sense_no),
      readingHanzi: row.hanzi_pron, originalYe: row.tujia_pinyin, originalIPA: row.ipa,
      page: row.printed_page, pdfPage: row.pdf_page, hasSic: row.has_sic === '1', text: row.raw_entry,
      boundaryAssessment: normalized.groups.length ? normalized.groups.map(group => ({
        status: group?.audit?.status ?? 'unparsed', basis: group?.basis ?? '',
        ...(group?.audit?.candidates?.length ? { candidates: group.audit.candidates } : {}),
      })) : [{ status: 'no-reading' }],
      ...(reading.ye ? { editedYe: normalized.ye, boundaryReview: normalized.groups.some(group => !group || group.basis === 'unreviewed') } : {}),
      ...(reading.recovered ? { recoveredYe: reading.ye, recoveredIPA: reading.ipa } : {}),
    };
    if (!reading.ye) {
      retained.push({ id: row.id, source: SOURCE, ...original, ...(examples.length ? { examples } : {}) });
      continue;
    }
    const broken = normalized.groups.some(group => !group);
    const pos = /(?:^|\s)助词[。\s①]/u.test(row.raw_entry) ? '助词'
      : /(?:^|\s)前缀[。\s①]/u.test(row.raw_entry) ? '前缀'
      : '';
    const word = {
      id: row.id, source: SOURCE, sourceIds: [SOURCE], term: broken ? normalized.ipa || normalized.ye : normalized.ye,
      zh: row.zh, en: '', pos, scheme: broken ? 'IPA' : SCHEME, locator: '第 ' + row.printed_page + ' 页',
      dialect: '北部', dialects: ['北部'], collection: '汉土家语词典', ...(examples.length ? { examples } : {}),
      attestations: [{
        id: row.id, source: SOURCE, term: reading.ye, zh: row.headword, pos, scheme: SCHEME,
        locator: '第 ' + row.printed_page + ' 页', dialect: '北部', collection: '汉土家语词典',
        originalIPA: reading.ipa, dictionarySource: original,
      }],
      notations: {
        ye: broken || !normalized.ye ? [] : [{ text: normalized.ye, method: 'source', attestationIds: [row.id], ipaForms: normalized.ipa ? [normalized.ipa] : [] }],
        ipa: normalized.ipa ? [{ text: normalized.ipa, method: 'source', attestationIds: [row.id], originalTexts: [reading.ipa] }] : [],
      },
      boundaryReview: broken || normalized.groups.some(group => group.basis === 'unreviewed'),
    };
    words.push(word);
  }

  require('./align-han-tujia-examples.cjs').alignSourceExamples(words, retained);
  require('./align-example-variants.cjs').alignExampleVariants(words, retained);
  const topic = '词汇与词义';
  const source = {
    id: SOURCE, title: TITLE,
    mime_type: 'text/tab-separated-values', size: String(input.length),
    url: 'https://drive.google.com/file/d/' + SOURCE + '/view', can_download: true,
    topics: [topic], dialect: '北部', locations: ['坡脚'], text: '', status: '词条已结构化',
    kind: '词表', description: '田禹顺、田辉编著，2021年。以北部方言坡脚话为主要记音依据，按汉语词目编排。词条附土家语拼音、音标和原书页码。',
    originalBook: BOOK,
    grammarScope: 'unassigned',
  };
  const topicEntry = data.topics.find(item => item.name === topic);
  if (!topicEntry) throw new Error('Missing vocabulary source topic');
  data.sources = [...data.sources.filter(record => record.id !== SOURCE), source];
  if (!topicEntry.sources.includes(SOURCE)) topicEntry.sources.push(SOURCE);
  const aliases = Object.fromEntries(Object.entries(dictionary.wordAliases ?? {}).filter(([id]) => !id.startsWith('han-tujia-')));
  const articles = groupSourceWords(words, aliases, dictionary.words.filter(word => word.source === SOURCE));
  require('./normalize-han-tujia-negation.cjs').normalizeNegativeBoundaries(articles);
  dictionary.words = [...dictionary.words.filter(word => word.source !== SOURCE), ...articles];
  dictionary.wordAliases = aliases;
  // Keep source references with no recoverable reading out of searchable word rows.
  dictionary.dictionarySourceRows = { ...(dictionary.dictionarySourceRows ?? {}), [SOURCE]: retained };
  data.dictionaryImports = {
    ...(data.dictionaryImports ?? {}), [SOURCE]: { sha256: sourceSHA256, rows: rows.length, wordRows: words.length, articles: articles.length, referenceRows: retained.length },
  };
  write('data', data);
  write('dictionary', dictionary);
  console.log(JSON.stringify({
    sourceRows: rows.length, wordRows: words.length, entries: articles.length, referenceRows: retained.length,
    examples: rows.reduce((count, row) => count + (row.examples ? row.examples.split(' | ').length : 0), 0),
    entryBoundariesToReview: words.filter(word => word.boundaryReview).length,
    recoveredReadings: rows.filter(row => row.reading.recovered).length,
  }));
}

if (require.main === module) {
  if (!process.argv[2]) throw new Error('Provide the corrected source TSV');
  importSource(process.argv[2], path.resolve(process.argv[3] ?? 'site'));
}

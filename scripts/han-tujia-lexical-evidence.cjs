'use strict';
const fs = require('node:fs');
const path = require('node:path');

const chineseSenses = new Map(fs.readFileSync(path.join(__dirname, 'han-tujia-chinese-senses.tsv'), 'utf8')
  .trim().split('\n').map(line => {
    const [lemma, senses] = line.split('\t');
    return [lemma, new Set(senses.split(' '))];
  }));

const senses = lemma => chineseSenses.get(lemma) ?? new Set();
const sharesSense = (a, b, pos) => [...senses(a)].some(id => (!pos || id.endsWith('-' + pos)) && senses(b).has(id));
const isNoun = gloss => [...senses(gloss)].some(id => id.endsWith('-n'));
const isVerb = gloss => [...senses(gloss)].some(id => id.endsWith('-v'));
const sameLemma = (a, b, pos) => a === b || sharesSense(a, b, pos);
const wordsKey = units => units.join(' ');
// These Chinese headwords contain a possible verb character but denote a
// thing, quality or adverbial construction in this source.
const nonObjectGlosses = new Set('包皮 飞泉 废人 干饭 好说话儿 好天儿 随手 碎米 有点 在家'.split(' '));

function crossCheckNV(units, gloss, references, aspect) {
  if (units.length < 2) return { status: 'single' };
  const { nouns, predicates, attestedNV } = references;
  const candidates = new Map();
  // Each hypothesis must account for both parts of the Chinese gloss in their
  // attested senses. A matching prefix by itself does not establish a noun.
  for (let at = 1; at < units.length; at++) {
    const objectKey = wordsKey(units.slice(0, at));
    const objects = nouns.get(objectKey) ?? new Set();
    if (!objects.size && !attestedNV.has(wordsKey(units))) continue;
    for (let end = units.length; end > at; end--) {
      const verbs = predicates.get(wordsKey(units.slice(at, end)));
      if (!verbs?.size) continue;
      const particle = end === units.length ? '' : aspect.get(wordsKey(units.slice(end)));
      if (end < units.length && !particle) continue;
      for (let boundary = 1; boundary < gloss.length; boundary++) {
        const left = gloss.slice(0, boundary);
        const right = gloss.slice(boundary);
        const v = particle && left.endsWith(particle) ? left.slice(0, -particle.length) : left;
        const n = right.replace(/儿$/u, '');
        if (!v || !n || particle && v === left) continue;
        const verb = [...verbs].find(candidate => sameLemma(v, candidate, 'v'));
        const fromExample = attestedNV.get(wordsKey(units))?.some(example => example.gloss === gloss && example.after === at && example.verbEnd === end);
        const noun = fromExample ? n : [...objects].find(candidate => sameLemma(n, candidate.replace(/儿$/u, ''), 'n'));
        if (!verb || !noun) continue;
        // A Chinese noun-only headword (e.g. a dish) needs separate evidence
        // before it is analyzed as an object–verb phrase.
        const nounOnly = nonObjectGlosses.has(gloss) || !fromExample && isNoun(gloss) && !isVerb(gloss);
        const candidate = { after: at, verbEnd: end, noun, verb, nounOnly };
        candidates.set(at + ':' + end, candidate);
      }
    }
  }
  const matches = [...candidates.values()];
  if (matches.length !== 1) return { status: matches.length ? 'ambiguous' : 'unconfirmed', candidates: matches };
  const match = matches[0];
  const separators = Array(units.length - 1).fill('');
  separators[match.after - 1] = ' ';
  if (match.verbEnd < units.length) separators[match.verbEnd - 1] = '-';
  return { status: match.nounOnly ? 'ambiguous' : 'supported', candidates: matches, separators };
}

const curatedSenses = [
  ['guv zef', '摆龙门阵', '讲古'], ['pofgaf', '老师', '教师', '师', '阿訇'],
  ['davyir', '拜访', '拜会'], ['tavdivgaiv-nierxif', '百分制', '百分法'],
  ['zef', '报', '报告'], ['zef', '告', '告诉', '知照', '通知'],
  ['zef', '讲', '叙', '述'], ['zef', '口', '嘴'], ['zef', '狭', '窄'],
];
function synonymKeys(word) {
  const curated = curatedSenses.findIndex(([form, ...glosses]) => word.term === form && glosses.includes(word.zh));
  return curated === -1 ? senses(word.zh) : new Set(['source:' + curated]);
}

const unique = values => [...new Set(values)];
const pronunciation = word => word.notations.ipa.map(form => form.text.normalize('NFC').replace(/[\s-]/gu, '')).join('~');
const sameGloss = (a, b) => a.zh === b.zh &&
  a.attestations[0].dictionarySource.pinyin === b.attestations[0].dictionarySource.pinyin;

function groupSourceWords(words, aliases, previousWords) {
  const buckets = new Map();
  const priorSizes = new Map(previousWords.map(word => [word.id, word.attestations.length]));
  for (const word of words) {
    const sound = pronunciation(word) || word.term;
    const key = JSON.stringify([sound, word.term, word.pos, word.scheme]);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(word);
  }
  const articles = [];
  for (const bucket of buckets.values()) {
    // An intersecting synset is shared across the whole group. Avoid
    // connecting two separate meanings through a single polysemous gloss.
    const groups = [];
    for (const word of bucket) {
      const keys = synonymKeys(word);
      const identical = groups.find(group => group.words.some(member => sameGloss(member, word)));
      const candidates = groups.filter(group => !group.words.some(member => member.zh === word.zh && !sameGloss(member, word)) &&
        [...group.senses].some(key => keys.has(key)));
      const target = identical ?? (candidates.length === 1 ? candidates[0] : null);
      if (target) {
        target.words.push(word);
        if (!identical) target.senses = new Set([...target.senses].filter(key => keys.has(key)));
      } else {
        groups.push({ words: [word], senses: candidates.length > 1 ? new Set() : keys });
      }
    }
    for (const { words: group } of groups) {
      const base = group.reduce((best, word) => (priorSizes.get(word.id) ?? 0) > (priorSizes.get(best.id) ?? 0) ? word : best);
      const attestations = group.flatMap(word => word.attestations);
      const glosses = unique(group.map(word => word.zh));
      const examples = group.flatMap(word => word.examples ?? []);
      const notations = Object.fromEntries(['ye', 'ipa'].map(kind => {
        const combined = new Map();
        for (const form of group.flatMap(word => word.notations[kind])) {
          if (!combined.has(form.text)) combined.set(form.text, { ...form, attestationIds: [], originalTexts: [] });
          const value = combined.get(form.text);
          value.attestationIds.push(...form.attestationIds);
          value.originalTexts = unique([...value.originalTexts, ...(form.originalTexts ?? [])]);
        }
        return [kind, [...combined.values()]];
      }));
      for (const member of group) if (member.id !== base.id) aliases[member.id] = base.id;
      articles.push(group.length === 1 ? base : {
        ...base, zh: glosses.join('; '), zhVariants: glosses, attestations, notations,
        mergedWordIds: group.map(word => word.id),
        ...(examples.length ? { examples } : {}),
        boundaryReview: group.some(word => word.boundaryReview),
      });
    }
  }
  const bySound = new Map();
  for (const article of articles) {
    const sound = pronunciation(article) || article.term;
    if (!bySound.has(sound)) bySound.set(sound, []);
    bySound.get(sound).push(article.id);
  }
  for (const article of articles) {
    const others = bySound.get(pronunciation(article) || article.term);
    if (others.length > 1) article.homophoneIds = others.filter(id => id !== article.id);
  }
  return articles;
}
module.exports = { senses, crossCheckNV, groupSourceWords, isNoun, isVerb };

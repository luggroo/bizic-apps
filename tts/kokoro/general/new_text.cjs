'use strict';
const { readWords, encodeWord } = require('../frontend.cjs');
const vocab = require('../models/tokenizer.json').model.vocab;
const lookup = require('./pos.json');

const byWord = (w) => lookup[w] || 'unk';
function analyze(w) {
  let tags = w.map(byWord);
  for (let i = 0; i < w.length; i++) {
    let a = w[i],
      p = w[i - 1],
      n = w[i + 1],
      last = !n;
    if (a === 'lax') tags[i] = last ? 'pt' : 'num';
    if (p === 'lax' && a === 'tixkex') tags[i] = 'clf';
    if (a === 'dox' && !last) tags[i] = 'adv';
    if (a === 'gof' && i > 0 && tags[i - 1] === 'n' && n) tags[i] = 'case?';
    if (['liex', 'dier'].includes(a) && i > 0 && n) tags[i] = 'particle?';
    if (a === 'niex' && last && tags[i - 1] === 'pred') tags[i] = 'pt';
    if (a === 'niex' && n && /^hxi/.test(n)) tags[i] = 'num';
    if (a === 'gav') tags[i] = n && /^hxi/.test(n) ? 'num' : 'pred';
    if (a === 'biev' && n && tags[i + 1] === 'pred') tags[i] = 'topic';
    if (
      (a === 'hxix' && p === 'niex') ||
      (a === 'hxir' && p === 'gav') ||
      (a === 'xix' && p === 'lax') ||
      (a === 'pex' && p === 'lax')
    )
      tags[i] = 'clf';
    if (a === 'xix' && last && tags[i - 1] === 'pred') tags[i] = 'pt';
    if (['liaof', 'liaox', 'nief', 'dar', 'xier'].includes(a) && last) tags[i] = 'pt';
    if (a === 'xir' && tags[i - 1] === 'pred') tags[i] = 'pt';
    if (a === 'xief' && last) tags[i] = 'pred';
    if (['pongrnir', 'paixlanr'].includes(a)) tags[i] = 'adv';
    if (/^(.{2,})\1$/.test(a)) tags[i] = 'repeat';
  }
  return tags;
}

function prepare(row) {
  const readings = readWords(row.input ?? row.ye, row.notation);
  const clean = readings.map((r) => r.word);
  const tags = analyze(clean);
  const words = [],
    tones = [],
    ends = [],
    marks = [],
    groups = [],
    attachments = [];
  const notes = new Set(),
    baseDelta = [];
  let text = '';
  for (const [i, reading] of readings.entries()) {
    const { word, mark, units, ipa } = reading;
    const start = tones.length;
    const item = { word, ipa, pos: tags[i], size: units.length, start };
    if (reading.via) item.via = reading.via;
    words.push(item);
    const bind = row.r8 && i > 0 && word === 'biev' && clean[i - 1] !== 'biev';
    if (bind) {
      item.pos = 'enclitic';
      item.host = i - 1;
      attachments.push(start);
    } else if (i) {
      text += ' ';
    }
    if (mark) marks.push([start, mark]);
    const model = encodeWord(reading, vocab);
    for (const note of model.notes) notes.add(note);
    for (const [offset, amount] of model.change) baseDelta.push([text.length + offset, amount]);
    if (units.length === 4 && units[0].ipa === units[2].ipa && units[1].ipa === units[3].ipa) {
      groups.push({ start, kind: 'word' });
    }
    for (const [j, unit] of units.entries()) {
      tones.push(unit.tone);
      ends.push(j === units.length - 1);
    }
    text += model.text;
  }
  for (let i = 0; i + 3 < words.length; i++) {
    if (
      words.slice(i, i + 4).every((w) => w.size === 1) &&
      clean[i] === clean[i + 2] &&
      clean[i + 1] === clean[i + 3] &&
      clean[i] !== clean[i + 1]
    ) {
      groups.push({ start: words[i].start, kind: 'split' });
      i += 3;
    }
  }
  if (!text || text.length > 160) throw Error('每个分句上限为 160 个模型符号');
  const v = tones.map((tone, i) => {
    if (tone !== 'v') return null;
    if (ends[i]) return 'end';
    return tones[i + 1] === 'r' ? 'before-r' : 'high';
  });
  return {
    ...row,
    ye: clean.join(' '),
    ipa: words.map((w) => w.ipa).join(' '),
    words,
    text,
    tracks: [[row.id]],
    tones,
    ends,
    v,
    marks,
    groups,
    attachments,
    baseDelta: row.r8 ? baseDelta : [],
    notes: [...notes],
  };
}

try {
  const rows = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  console.log(JSON.stringify(rows.map(prepare)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

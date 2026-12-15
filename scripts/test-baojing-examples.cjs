'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const site = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'site');
const read = name => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(site, name + '.json.gz'))));
const source = '1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ';
const selection = JSON.parse(fs.readFileSync(path.join(root, 'research/baojing-example-selection.json')));
const selected = [...selection.subjectObjectRows, ...selection.otherSentenceRows, ...selection.aspectRows, ...selection.otherInflectedRows];
assert.equal(new Set(selected).size, selected.length);
const dictionary = read('dictionary');
const data = read('data');
const book = data.corpus.filter(c => c.bookSentence && c.source === source);
assert.equal(book.length, selected.length);
const corpus = new Map(book.map(c => [c.sourceRow, c]));
assert.equal(corpus.size, book.length);
const ids = new Set(dictionary.words.map(w => w.id));
for (const line of selected) {
  const c = corpus.get(line);
  assert(c, 'Missing source row ' + line);
  assert.equal(c.id, 'baojing-shilu-' + String(line).padStart(4, '0'));
  assert(!ids.has(c.id), c.id + ' is still a dictionary entry');
  assert.equal(c.originalIPA, c.sourceRecord.ipa);
  assert.equal(c.hanzi, c.sourceRecord.tujia_hanzi_marked);
  assert.equal(c.title, c.sourceRecord.headword);
  assert.equal(c.page, Number(c.sourceRecord.pdf_page));
  if (c.annotation) assert.equal(c.spellings.length, 0, c.id + ' has an unreviewed spelling');
}
for (const [id, meaning] of [['baojing-shilu-2856','站'],['baojing-shilu-2876','放'],
                             ['baojing-shilu-2961','哭'],['baojing-shilu-1739','卖猪'],
                             ['baojing-shilu-2860','躲'],['baojing-shilu-2866','伸'],
                             ['baojing-shilu-2984','捡'],['baojing-shilu-3145','刨']]) {
  assert.equal(dictionary.words.find(w => w.id === id)?.zh, meaning);
}
assert.equal(corpus.get(4002).annotation, '原表标音待核');
const prepared = path.join(site, 'prepared/corpus-index.json.gz');
if (fs.existsSync(prepared)) {
  const index = JSON.parse(zlib.gunzipSync(fs.readFileSync(prepared))).corpus;
  for (const c of book) {
    const item = index.find(x => x.id === c.id);
    assert(item?.bookSentence, 'Missing example index for ' + c.id);
    assert.equal(item.originalIPA, c.originalIPA);
    assert.equal(item.annotation, c.annotation);
  }
}
console.log('PASS: ' + book.length + ' Baojing examples, source transcriptions, stable IDs and verb lemmas');

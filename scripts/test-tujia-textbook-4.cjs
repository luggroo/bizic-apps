'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const site = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'site');
const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(site, 'data.json.gz'))));
const sourceId = 'tujia-textbook-4';

assert(data.sources.some(s => s.id === sourceId), 'Missing source tujia-textbook-4');
const lessons = data.corpus.filter(c => c.source === sourceId);
assert.equal(lessons.length, 24);
assert.equal(lessons[0].printedPage, 1);
assert.equal(lessons.at(-1).lastPrintedPage, 76);

let pairs = 0;
let tuOnly = 0;
let stage = 0;
for (const [i, c] of lessons.entries()) {
  assert.equal(c.id, `${sourceId}-${String(i + 1).padStart(2, '0')}`);
  assert.equal(c.externalText, true);
  assert.equal(c.textbookLesson, true);
  assert.equal(c.genre, '课本课文');
  assert.equal(c.dialect, '北部');
  assert(c.title && c.titleTu && c.text);
  for (const [j, b] of c.blocks.entries()) {
    assert.equal(b.number, j + 1);
    assert(b.page >= 1 && b.page <= 76);
    if (b.kind === 'parallel') { assert(b.ye && b.zh); pairs += 1; }
    else if (b.kind === 'tujia_only') { assert(b.ye && !b.zh); tuOnly += 1; }
    else if (b.kind === 'stage_direction') { assert(!b.ye && b.zh); stage += 1; }
    else assert.fail('Unexpected block kind: ' + b.kind);
  }
}
assert.equal(pairs, 603);
assert.equal(tuOnly, 15);
assert.equal(stage, 5);
assert.equal(lessons[5].title, '六课 𠮨哟𠮨');
assert(lessons[4].text.includes('团馓'));
assert.equal(lessons[22].title, '二十三课 倮羿射日');

const prepared = path.join(site, 'prepared/corpus-index.json.gz');
if (fs.existsSync(prepared)) {
  const index = JSON.parse(zlib.gunzipSync(fs.readFileSync(prepared))).corpus;
  for (const c of lessons) {
    const item = index.find(x => x.id === c.id);
    assert(item?.textbookLesson, 'Missing textbook lesson in corpus index: ' + c.id);
  }
}
console.log(`PASS: ${lessons.length} textbook lessons, ${pairs} parallel pairs, ${tuOnly} tujia-only, ${stage} stage directions`);

const assert = require('node:assert/strict');
const { alignExampleVariants } = require('./align-example-variants.cjs');
const source = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const raw = '例①[甲]<af>。*[句一]<af>。②[乙]<bav>。[丙]<caf>。*两个<na bav>或<na caf>。';
function word(id, han, ye) {
  return { id, attestations: [{ id, source, dictionarySource: {
    page: '1', headword: '例', pinyin: 'li', text: raw, readingHanzi: han, originalYe: ye,
  }}] };
}
const a = word('a', '甲', 'af'), b = word('b', '乙', 'bav'), c = word('c', '丙', 'caf');
c.examples = [{ id: 'a-ex-1', zh: '两个', original: '*两个<na bav>', forms: [{ originalYe: 'na bav', ye: 'na bav' }] }];
const changes = alignExampleVariants([a,b,c], []);
assert.equal(changes.length, 1);
assert.deepEqual(changes[0].to, ['b', 'c']);
assert.equal(b.examples[0].id, c.examples[0].id);
assert.deepEqual(b.examples[0].forms.map(f => f.originalYe), ['na bav', 'na caf']);
assert.match(b.examples[0].original, /或<na caf>$/);
const different = word('different', '乙', 'bav');
different.examples = [{ id: 'a-ex-2', zh: '无关', original: '*两个<na bav>', forms: [{ originalYe: 'unknown', ye: 'unknown' }] }];
assert.equal(alignExampleVariants([a, different, word('c2', '丙', 'caf')], []).length, 0);
console.log('PASS: examples follow their attested readings and retain alternatives');

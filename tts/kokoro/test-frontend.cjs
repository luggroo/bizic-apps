'use strict';
const assert = require('node:assert/strict');
const { readWords, encodeWord } = require('./frontend.cjs');
const { BizicSpellingRules: rows } = globalThis;
const vocab = process.argv.includes('--vocab')
  ? require('./models/tokenizer.json').model.vocab
  : null;
const one = (input, scheme) => {
  const words = readWords(input, scheme);
  assert.equal(words.length, 1, input);
  return words[0];
};
for (const [ipa, ye, accent, brassett] of rows) {
  const exact = one(ipa, 'ipa');
  assert.equal(exact.ipa, ipa);
  assert.equal(one(brassett, 'brassett').ipa, ipa);
  // More than one row can share a Ye spelling, e.g. ji and i.
  const reading = one(ye, 'ye');
  assert.equal(one(accent, 'accent').ipa, reading.ipa);
  if (vocab) {
    for (const word of [exact, reading]) {
      const { text } = encodeWord(word, vocab);
      for (const symbol of text) assert.ok(Object.hasOwn(vocab, symbol), ipa + ' ' + symbol);
    }
  }
}
assert.equal(one('i55', 'ipa').units[0].body, 'i');
assert.equal(one('ji55', 'ipa').units[0].body, 'ji');
assert.equal(one('ŋa²⁴', 'ipa').ipa, one('ngaf').ipa);
assert.equal(one('nga2').ipa, one('ngaf').ipa);
assert.equal(one('gaf-lie').ipa, one('gafliex').ipa);
assert.equal(one('hxix').units[0].body, 'ɣɨ');
assert.equal(one('sir').units[0].body, 'sɿ');
assert.equal(one('duor').units[0].body, 'tuɔ');
assert.equal(one('hanf').units[0].tone, 'f');
assert.equal(one('cerdanfdanx').units.length, 3);
assert.throws(() => readWords('baoxwa'));
assert.throws(() => readWords('han'));
assert.deepEqual(
  readWords('*ngaf ngaf ~ngaf').map((w) => w.mark),
  ['*', '', '~'],
);
for (const s of ['ŋa33', 'ŋa', 'ŋa243', 'a35$']) assert.throws(() => readWords(s, 'ipa'));
for (const s of ['ng9', 'gaf--lie', '', 'ngaf-']) assert.throws(() => readWords(s));
console.log('OK · ' + rows.length + ' 行龙山拼写及 IPA' + (vocab ? '，含模型词表检查' : ''));
if (process.argv.includes('--entries')) {
  const lookup = require('./entry.cjs').dictionary();
  assert.equal(lookup('w2306').ye, 'tongrqianr');
  assert.equal(lookup('w7054').id, 'w1585');
  assert.equal(lookup('w7054').ye, 'ngaf');
  assert.throws(() => lookup('w2'), /--form/);
  assert.equal(lookup('w2', 'biev').ye, 'biev');
  assert.throws(() => lookup('w2', 'ngaf'), /--form/);
  assert.throws(() => lookup('stedt-rn-290146'), /仅支持龙山/);
  assert.throws(() => lookup('__proto__'), /找不到词条/);
  console.log('OK · 词条、旧 ID、多读音与方言范围');
}

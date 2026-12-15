const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '../site');
const context = vm.createContext({localStorage: {getItem: () => null}, document: {addEventListener() {}}});
for (const file of ['ipa-normalize.js', 'notation-profiles.js', 'notation-ui.js', 'southern-notation.js', 'yubao.js', 'grammar-notation.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, {filename: file});
}
for (const [ipa, ye] of [['zie53', 'rev'], ['tsie35', 'zef'], ['tsʰie55', 'cex'], ['sie21', 'ser'], ['ɕie55', 'xiex']]) {
  const result = context.convertNotation(ipa, 'stedt-610ab69a37');
  assert.equal(result.rows[0].ye, ye, ipa);
}
assert.equal(context.grammarNorthSyllable('zie', '53').accent, 'rè');
assert.equal(context.grammarNorthSyllable('tsie', '35').ye, 'zef');
assert.equal(context.northernSurveySpelling('zie53', '60757').ye, 'rev');
assert.equal(context.wanmipoSpelling('zie53').ye, 'rev');
assert.equal(context.northernSurveySpelling('tsɿ55', '60757').ye, 'zix');
assert.equal(context.grammarNorthSyllable('ɕie', '55').ye, 'xiex');
const word = {attestations: [{id: 'cute', source: 'stedt-610ab69a37', dialect: '北部', term: 'zie⁵³'}], notations: {ye: [], brassett: [], ipa: []}};
assert.equal(context.sourceNotationValues(word).ye[0].text, 'rev');
assert.equal(word.attestations[0].term, 'zie⁵³');
console.log('PASS: source, grammar and survey sibilant spellings and source preservation');

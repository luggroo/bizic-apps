const assert = require('node:assert/strict');
const { normalizeNegativeBoundaries } = require('./normalize-han-tujia-negation.cjs');
const source = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
function sample(headword) {
  return { id: headword, source, term: 'duor daf', zh: headword,
    attestations: [{ id: headword, term: 'duor daf', dictionarySource: {
      headword, originalYe: 'duor daf', originalIPA: 'tuo²¹ ta³⁵', editedYe: 'duor daf',
    }}],
    notations: { ye: [{text: 'duor daf', ipaForms:['tuo²¹ ta³⁵']}], ipa:[{text:'tuo²¹ ta³⁵',originalTexts:['tuo²¹ ta³⁵']}] },
    examples: [{ forms:[{ye:'riv duor daf', originalYe:'riv duor daf'}] }],
  };
}
const negative = sample('不对'), homophone = sample('对');
const changes = normalizeNegativeBoundaries([negative, homophone]);
assert.equal(changes.length, 1);
assert.equal(negative.term, 'duor-daf');
assert.equal(negative.notations.ipa[0].text, 'tuo²¹-ta³⁵');
assert.equal(negative.notations.ipa[0].originalTexts[0], 'tuo²¹ ta³⁵');
assert.equal(negative.attestations[0].dictionarySource.originalYe, 'duor daf');
assert.equal(negative.examples[0].forms[0].ye, 'riv duor-daf');
assert.equal(homophone.term, 'duor daf');
assert.equal(normalizeNegativeBoundaries([negative, homophone]).length, 0);
console.log('PASS: negative endings, source notation and unrelated homophones');

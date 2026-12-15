// Mark a predicate-final negator in the site's spelling, preserving the source
// reading and IPA in the attestation. Scope this to explicitly negative source
// headwords; unrelated homophones and initial prohibitives are not changed.
const fs = require('node:fs');
const zlib = require('node:zlib');
const source = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const ending = /\s+(daf|tav)$/u;
const joinLast = text => String(text || '').replace(ending, '-$1');
const joinLastIPA = text => String(text || '').replace(/\s+(t(?:ʰ|h)?a[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/u, '-$1');

function normalizeNegativeBoundaries(words) {
  const changes = [];
  for (const word of words) {
    if (word.source !== source || !ending.test(word.term || '') || !word.attestations?.length ||
        !word.attestations.every(a => /^不/u.test(a.dictionarySource?.headword || ''))) continue;
    const before = word.term, after = joinLast(before);
    for (const form of word.notations?.ye || []) {
      if (form.text === before) form.text = after;
      if (form.ipaForms) form.ipaForms = form.ipaForms.map(joinLastIPA);
    }
    for (const form of word.notations?.ipa || []) form.text = joinLastIPA(form.text);
    for (const a of word.attestations) {
      if (a.dictionarySource?.editedYe === before) a.dictionarySource.editedYe = after;
    }
    for (const e of word.examples || []) for (const form of e.forms || []) {
      form.ye = form.ye?.replace(before, after) || form.ye;
    }
    word.term = after;
    changes.push({ id: word.id, zh: word.zh, before, after });
  }
  // The same negated verb also occurs in the source example for “休”.
  const stop = words.find(w => w.attestations?.some(a => a.id === 'han-tujia-611-3f01eb91d35718'));
  for (const e of stop?.examples || []) if (e.id === 'han-tujia-611-02c9c620649958-ex-2') {
    for (const f of e.forms || []) f.ye = f.ye.replace(/\bpov\s+tav\b/u, 'pov-tav');
  }
  return changes;
}
module.exports = { normalizeNegativeBoundaries };
if (require.main === module) {
  const [input, output, report] = process.argv.slice(2);
  if (!input || !output || !report) throw Error('Usage: node normalize-han-tujia-negation.cjs input.gz output.gz report.json');
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(input)));
  const changes = normalizeNegativeBoundaries(data.words);
  fs.writeFileSync(output, zlib.gzipSync(JSON.stringify(data), { level: 9 }));
  fs.writeFileSync(report, JSON.stringify(changes, null, 2));
  console.log(`Normalized ${changes.length} source negative boundaries`);
}

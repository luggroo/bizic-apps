// Run on the source files, before the reader resolves dictionary aliases.
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../site/pnt-data.js');
require('../site/history-word-links.js');
const { entries, pbzMap } = window.PNT_2207;
const byId = new Map(entries.map(p => [p.id, p]));
assert.equal(byId.size, entries.length);
for (const p of entries) {
  for (const alias of p.aliases || []) {
    assert(!byId.has(alias), alias);
    byId.set(alias, p);
  }
  if (!p.witnesses) continue;
  const links = Object.values(window.HISTORY_WORD_LINKS[p.id]).flat();
  for (const [source, ids] of Object.entries(p.witnesses)) {
    const forms = p.r[source].split(' / ');
    const rows = links.filter(row => row[2] === source);
    assert.deepEqual(rows, ids.map((id, i) => [id, forms[i], source]), p.id + ' ' + source);
    assert.equal(ids.length, forms.length);
  }
  for (const note of [p.nt, p.ntEn]) {
    for (const id of note.match(/NT\d{4}/g) || []) assert(byId.has(id), p.id + ' → ' + id);
    if (p.compare) assert(note.includes(p.compare.form), p.id);
  }
}
const tree = byId.get('NT0442');
assert.equal(byId.get('NT1130'), tree);
assert.equal(tree.r.TS21, 'kʰa²¹mu²¹ / kʰa²¹mũ²¹');
for (const id of ['NT0442','NT0210','NT0259','NT0644','NT0938','NT1074','NT2204','NT2208','NT2209']) {
  const p = byId.get(id);
  for (const form of [p.p3, p.pf]) assert(form.includes('kʰaᴮ-muᴮ'), id);
  assert(!p.sal?.includes('muŋ'), id);
}
for (const key of ['pf', 'p3']) {
  assert.equal(byId.get('NT0148')[key], '*tʰuᴬ-muᴮ');
  assert.equal(byId.get('NT2131')[key], '*Øãᴬ-ŋaᴬ-tʰuᴬ-muᴮ');
}
assert.equal(pbzMap['2055–2056'].find(x => x.id === 'NT0148').pnt, byId.get('NT0148').pf);
assert.equal(byId.get('NT2172').r['60757'], 'muŋ³³');
assert.equal(byId.get('NT0853').r.TS21, 'tɕʰi⁵³mo²¹ / tɕʰiũ⁵³');
for (const [id, suffix] of [['NT2211','na²¹'], ['NT2212','nie²¹']]) {
  const forms = byId.get(id).r.PJ.split(' / ');
  for (const base of ['NT1707', 'NT1708']) assert(forms.includes(byId.get(base).r.PJ + suffix), id);
}
console.log('PASS: PNT readings, source links, aliases, compounds and contraction parallels');

// Exercise the complete merge/display path against the reviewed source forms.
// Run after `make data`; JavaScript comes from site/, source JSON from build/data/.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const site = path.resolve(__dirname, '../site');
const dataRoot = path.resolve(process.argv[2] || path.join(__dirname, '../build/data'));
const prepare = fs.readFileSync(path.join(__dirname, 'prepare-search-data.cjs'), 'utf8');
const filesMatch = prepare.match(/const files\s*=\s*(\[[\s\S]*?\]);/);
assert(filesMatch, 'preparation script declares its runtime modules');
const files = vm.runInNewContext(filesMatch[1]);
assert(files.includes('lexical-form-reviews.js'), 'prepared builds load lexical form reviews');
const read = name => JSON.parse(fs.readFileSync(path.join(dataRoot, name), 'utf8'));
const ctx = vm.createContext({
  console, URL, URLSearchParams, Map, Set,
  window: { addEventListener() {} },
  document: { addEventListener() {} },
  localStorage: { getItem: () => null },
  fetch: async name => ({ ok: true, json: async () => read(name) }),
});
for (const name of files) {
  vm.runInContext(fs.readFileSync(path.join(site, name), 'utf8'), ctx, { filename: name });
}
const app = fs.readFileSync(path.join(site, 'app.js'), 'utf8');
const appEnd = app.indexOf("window.addEventListener('popstate'");
assert(appEnd > 0, 'application has a non-DOM initialization prefix');
vm.runInContext(app.slice(0, appEnd), ctx, { filename: 'app.js' });
const reviews = vm.runInContext('LEXICAL_FORM_REVIEWS', ctx);
const spellingVariantReviews = vm.runInContext('LEXICAL_SPELLING_VARIANT_GROUPS', ctx);
const searchNormalize = vm.runInContext('searchNormalize', ctx);
const expectedKeep = new Set([36, 83, 84, 85, 97, 116]);
const failures = [];
let checks = 0;
function check(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}
function same(actual, expected, message) {
  check(JSON.stringify(actual) === JSON.stringify(expected), message);
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}
const sourceJSON = value => JSON.stringify(stable(value));
const ipaKey = text => ctx.normalizeIPA(String(text)).normalize('NFC').replace(/\s+/gu, '');
const spellingKey = text => String(text).normalize('NFC').toLowerCase().replace(/[\s'’\-]+/gu, '');
const searchKey = text => searchNormalize(text).replace(/[\s'\-]+/gu, '');
function resolve(id, aliases, report = true) {
  const seen = new Set();
  while (aliases[id]) {
    if (seen.has(id)) {
      if (report) check(false, 'alias cycle at ' + id);
      return null;
    }
    seen.add(id);
    id = aliases[id];
  }
  return id;
}

(async () => {
  const numbers = new Set(reviews.map(review => review.number));
  check(numbers.size === reviews.length, 'review case numbers are unique');
  for (let number = 1; number <= 135; number++) check(numbers.has(number), 'case ' + number + ' is reviewed');
  for (const review of reviews) {
    check(['keep', 'split'].includes(review.decision), review.id + ' has an explicit decision');
    if (review.number <= 135) {
      check((review.decision === 'keep') === expectedKeep.has(review.number), 'case ' + review.number + ' retains the reviewed keep/split decision');
    }
    check(review.decision === 'keep' ? review.groups.length === 1 : review.groups.length > 1,
      review.id + ' has the expected number of families');
    check(new Set(review.groups.map(group => group.key)).size === review.groups.length, review.id + ' family keys are unique');
  }

  const data = Object.assign(read('data.json'), read('dictionary.json'));
  await ctx.loadYubao(data);
  await ctx.loadLongshanTexts(data);
  ctx.normalizeIPAData(data);
  ctx.data = data;
  vm.runInContext('D=data;removeExcludedSource(D);S=Object.fromEntries(D.sources.map(s=>[s.id,s]));', ctx);
  const oldAliases = { ...data.wordAliases };
  const originalWords = new Map(data.words.map(word => [word.id, word]));
  const originalByAttestation = new Map();
  const originalAttestations = new Map();
  for (const word of data.words) for (const attestation of word.attestations || []) {
    if (!originalByAttestation.has(attestation.id)) originalByAttestation.set(attestation.id, word);
    const value = sourceJSON(attestation);
    if (!originalAttestations.has(attestation.id)) originalAttestations.set(attestation.id, new Set());
    originalAttestations.get(attestation.id).add(value);
  }
  const originalWord = id => originalWords.get(resolve(id, oldAliases, false)) || originalByAttestation.get(id);
  const originalEvidence = new Map();
  const keptIPA = new Map();
  for (const review of reviews) {
    const ids = new Set();
    for (const group of review.groups) for (const member of group.members) {
      const word = originalWord(member);
      for (const attestation of word?.attestations || []) ids.add(attestation.id);
    }
    for (const split of review.splits) {
      const word = originalWord(split.id);
      check(!!word, review.id + ' source exists: ' + split.id);
      if (word) {
        const attestation = (word.attestations || []).find(item => item.id === split.id);
        check(attestation?.term === split.term, split.id + ' reviewed source text matches the original');
        for (const item of word.attestations || []) ids.add(item.id);
      }
    }
    originalEvidence.set(review.id, ids);
    if (review.decision === 'keep') {
      const sounds = new Set();
      for (const member of review.groups[0].members) {
        const word = originalWord(member);
        if (word) for (const ipa of ctx.wordIPA(word)) sounds.add(ipaKey(ipa));
      }
      keptIPA.set(review.id, sounds);
    }
  }

  ctx.mergeDictionaryWords(data);
  vm.runInContext('WordClasses.initialize(D.words)', ctx);
  ctx.initializeSpellingBoundaries(data);
  const words = new Map(data.words.map(word => [word.id, word]));
  const finalEvidence = new Map();
  for (const word of data.words) for (const attestation of word.attestations || []) {
    if (!finalEvidence.has(attestation.id)) finalEvidence.set(attestation.id, []);
    finalEvidence.get(attestation.id).push({ word, attestation });
  }
  const get = id => words.get(resolve(id, data.wordAliases));
  const displayedIPA = word => new Set(ctx.wordIPA(word).map(ipaKey));
  const displayedYe = word => new Set(ctx.completeSpellings(word).map(value => spellingKey(value.text)));
  const indexedForms = word => new Set(ctx.indexedWord(word).forms.map(searchKey));
  vm.runInContext("spellingDisplay='ye';southernDisplay='accent';", ctx);

  const cowId = 'yubao-60757-v-0262';
  const cowEntries = data.words.filter(word => (word.attestations || []).some(a => a.id === cowId));
  check(cowEntries.length === 2, 'Longshan survey cow has two separate lexical entries');
  for (const [id, ye, ipa, originalReading] of [
    [cowId, 'wuf', 'u²⁴', 'u24'],
    [cowId + '--form-2', 'wanf', 'uan²⁴', 'uan24'],
  ]) {
    const word = get(id);
    check(!!word, id + ' resolves to an entry');
    if (!word) continue;
    check(displayedYe(word).has(ye) && !displayedYe(word).has(ye === 'wuf' ? 'wanf' : 'wuf'), id + ' displays only its own spelling');
    check(displayedIPA(word).has(ipaKey(ipa)), id + ' retains its own IPA');
    check(indexedForms(word).has(searchKey(ye)), id + ' is searchable by its spelling');
    same(word.attestationReadings?.[cowId], [originalReading], id + ' scopes the source reading');
    check(word.attestations.some(a => a.id === cowId && a.term === 'u24 uan24'), id + ' retains the complete original attestation');
  }

  for (const old of Object.keys(oldAliases)) {
    const target = resolve(old, data.wordAliases);
    check(words.has(target), 'legacy alias still resolves: ' + old);
  }
  for (const [old, target] of Object.entries(data.wordAliases)) {
    check(old !== target && words.has(resolve(old, data.wordAliases)), 'output alias has a live target: ' + old);
  }

  for (const review of spellingVariantReviews) {
    const target = get(review.ids[0]);
    check(!!target, review.id + ' spelling family has a live target');
    if (!target) continue;
    check(ctx.wordVarietyInfo(target).kind === review.variety, review.id + ' keeps its survey variety');
    const sources = new Map((target.attestations || []).map(value => [value.id, value]));
    for (const id of review.ids) {
      check(get(id)?.id === target.id, review.id + ' member ' + id + ' joins the reviewed same-sense family');
      for (const source of originalWord(id)?.attestations || []) {
        check(sources.has(source.id) && sourceJSON(sources.get(source.id)) === sourceJSON(source),
          review.id + ' retains every original field of ' + source.id);
      }
    }
    const forms = displayedYe(target);
    for (const form of review.forms) check(forms.has(spellingKey(form)), review.id + ' retains original spelling ' + form);
  }
  for (const [left, right] of [
    ['w733', 'stedt-rn-393618'],
    ['w938', 'han-tujia-72-d7b632d5f6133d'],
    ['w940', 'han-tujia-72-a5647f5196b1c7'],
    ['w2087', 'han-tujia-155-8d27abccbcbf08'],
    ['baojing-shilu-0135', 'yubao-60823-v-1239'],
    ['baojing-shilu-0327', 'baojing-shilu-2019'],
  ]) check(get(left)?.id === get(right)?.id, left + ' retains the reviewed x/v or nonlabial ie/e variant ' + right);
  for (const [left, right] of [
    ['han-tujia-313-550835432035b6', 'han-tujia-109-ffc6e1b8fd7c45'],
    ['han-tujia-503-d7ba983e866ea3', 'han-tujia-133-cfb99ac74de888'],
    ['stedt-rn-289025', 'yubao-60757-v-0714'],
    ['yubao-60756-v-1919', 'yubao-60756-v-1920'],
    ['yubao-60823-v-0008', 'yubao-60823-v-1212'],
    ['yubao-60823-v-0282', 'yubao-60823-v-2501'],
    ['yubao-60823-v-1543', 'yubao-60823-v-2004'],
  ]) check(get(left)?.id !== get(right)?.id, left + ' remains separate from unresolved or different sense ' + right);

  let sourceReadings = 0;
  for (const review of reviews) {
    const label = 'case ' + review.number + ' (' + review.id + ')';
    const groups = new Map(review.groups.map(group => [group.key, group]));
    const resolvedGroups = new Map();
    for (const group of review.groups) {
      const word = get(group.id);
      check(!!word, label + ' family ' + group.key + ' has a live canonical entry');
      if (!word) continue;
      resolvedGroups.set(group.key, word);
      for (const member of group.members) {
        check(get(member)?.id === word.id, label + ' member ' + member + ' resolves within family ' + group.key);
      }
    }
    check(new Set([...resolvedGroups.values()].map(word => word.id)).size === review.groups.length,
      label + ' distinct families remain distinct after every merge pass');

    const seenEvidence = new Set();
    for (const word of resolvedGroups.values()) for (const attestation of word.attestations || []) {
      if (!originalEvidence.get(review.id).has(attestation.id)) continue;
      seenEvidence.add(attestation.id);
      check(originalAttestations.get(attestation.id)?.has(sourceJSON(attestation)),
        label + ' preserves every source field of ' + attestation.id);
    }
    for (const id of originalEvidence.get(review.id)) {
      // An older raw word can contain both dialects. The existing dialect split
      // keeps the other dialect outside this review, with its source unchanged.
      const elsewhere = (finalEvidence.get(id) || []).some(({ word, attestation }) =>
        ['北部', '南部'].includes(attestation.dialect) &&
        [...resolvedGroups.values()].every(groupWord => !(groupWord.dialects || [groupWord.dialect]).includes(attestation.dialect)) &&
        (word.dialects || [word.dialect]).includes(attestation.dialect) &&
        originalAttestations.get(id)?.has(sourceJSON(attestation)));
      check(seenEvidence.has(id) || elsewhere, label + ' retains source record ' + id + ' in its original dialect');
    }

    if (review.decision === 'keep' && resolvedGroups.size === 1) {
      const sounds = displayedIPA([...resolvedGroups.values()][0]);
      for (const ipa of keptIPA.get(review.id)) check(sounds.has(ipa), label + ' retains phonological variant ' + ipa);
    }

    for (const split of review.splits) {
      const order = [...new Set(split.readings.map(reading => reading.group))];
      for (const [index, key] of order.entries()) {
        const word = resolvedGroups.get(key);
        check(groups.has(key), split.id + ' reading names an existing family ' + key);
        if (!word) continue;
        const fragment = index ? split.id + '--form-' + (index + 1) : split.id;
        check(get(fragment)?.id === word.id, split.id + ' source-fragment ID resolves to family ' + key);
        const selected = split.readings.filter(reading => reading.group === key).map(reading => reading.term);
        const scope = word.attestationReadings?.[split.id];
        same(scope ? [...scope].sort() : null, [...new Set(selected)].sort(),
          split.id + ' exact source-reading scope for family ' + key);
        const original = (word.attestations || []).find(attestation => attestation.id === split.id);
        check(original?.term === split.term && originalAttestations.get(split.id)?.has(sourceJSON(original)),
          split.id + ' complete original attestation survives on family ' + key);
        const sounds = displayedIPA(word);
        const indexed = indexedForms(word);
        const own = new Set(selected.map(ipaKey));
        for (const reading of split.readings) {
          const ipa = ipaKey(reading.term);
          if (reading.group === key) {
            sourceReadings++;
            check(sounds.has(ipa), split.id + ' displays ' + reading.term + ' on family ' + key);
            check(indexed.has(searchKey(ctx.normalizeIPA(reading.term))),
              split.id + ' indexes its assigned reading on family ' + key);
          } else if (!own.has(ipa)) {
            check(!sounds.has(ipa), split.id + ' excludes foreign IPA ' + reading.term + ' from family ' + key);
            check(!indexed.has(searchKey(ctx.normalizeIPA(reading.term))),
              split.id + ' excludes foreign full-form search reading from family ' + key);
          }
        }
        if (order.length > 1) check(!indexed.has(searchKey(split.term)),
          split.id + ' does not index the unsplit source string on family ' + key);
      }
    }
    for (const group of review.groups) {
      const word = resolvedGroups.get(group.key);
      if (!word) continue;
      const shown = displayedYe(word);
      const own = new Set(group.forms.map(spellingKey));
      for (const other of review.groups) if (other.key !== group.key) for (const form of other.forms) {
        if (!own.has(spellingKey(form))) check(!shown.has(spellingKey(form)),
          label + ' excludes foreign displayed spelling ' + form + ' from family ' + group.key);
      }
    }
  }

  // Independent examples prevent a mistaken review table from defining its own success.
  function contrast(leftId, rightId, leftForm, rightForm, leftSyllables, rightSyllables) {
    const left = get(leftId), right = get(rightId);
    check(left && right && left.id !== right.id, leftId + ' / ' + rightId + ' are distinct entries');
    if (!left || !right) return;
    for (const [word, own, foreign, syllables] of [[left, leftForm, rightForm, leftSyllables], [right, rightForm, leftForm, rightSyllables]]) {
      const spellings = displayedYe(word), indexed = indexedForms(word), ipa = ctx.wordIPA(word);
      check(spellings.has(spellingKey(own)), word.id + ' displays ' + own);
      check(!spellings.has(spellingKey(foreign)), word.id + ' does not display ' + foreign);
      check(indexed.has(searchKey(own)) && !indexed.has(searchKey(foreign)), word.id + ' exact spelling search stays within its family');
      check(ipa.length > 0 && ipa.every(text => (text.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu) || []).length === syllables),
        word.id + ' keeps all its ' + syllables + '-syllable IPA readings without cross-family forms');
    }
  }
  contrast('w2060', 'w2092', 'sir', 'sirkarcar', 1, 3);
  contrast('w617', 'w369', 'diefkaxlax', 'caxhox', 3, 2);

  const familyEntry=(number,key)=>get(reviews.find(review=>review.number===number).groups.find(group=>group.key===key).id);
  check(familyEntry(77,'B')?.id===familyEntry(55,'B')?.id,
    'the independently attested grandmother form is shared across the two reviewed cases');
  check(familyEntry(10,'A')?.id===familyEntry(29,'A')?.id,
    'the identical bad / drawback form is shared without importing either synonym');
  check(familyEntry(19,'B')?.id!==familyEntry(46,'A')?.id,
    'big and hemp remain separate homonyms');
  check(familyEntry(4,'B')?.id!==familyEntry(24,'B')?.id,
    'grasp and wash remain separate homonyms');
  check(familyEntry(122,'A')?.id!==get('w1280')?.id,
    'an unresolved nanr / lan transcription conflict does not merge the two families');

  // A tone review used to live on a mixed canonical entry. Its linguistic role
  // follows the matching form when that form receives a separate entry.
  for (const [id, role, form] of [
    ['w1710', 'underlying', 'pextaxcifpif'], ['w1710', 'surface', 'pextaxcifpix'],
    ['w1579', 'underlying', 'mufjianf'], ['w1579', 'surface', 'mufjianx'],
    ['stedt-rn-226056', 'underlying', 'cofwuf'], ['stedt-rn-226056', 'surface', 'cofwux'],
    ['w746', 'recorded', 'geixdir'], ['w746', 'recorded', 'geivdir'],
    ['w2087', 'recorded', 'sixhxer'], ['w2087', 'recorded', 'sivhxer'],
  ]) {
    check(get(id)?.lexicalToneVariants?.[role]?.includes(form),
      id + ' preserves the reviewed ' + role + ' role of ' + form);
  }

  const branch = get('stedt-rn-288648--form-3');
  check(branch && displayedIPA(branch).has(ipaKey('kha²¹a³⁵tɕe⁵')),
    'tree-branch fragment retains its incomplete original tone');
  if (branch) {
    check(!displayedIPA(branch).has(ipaKey('kha²¹a³⁵tɕe⁵⁵')), 'tree-branch fragment does not invent a completed tone');
    check(ctx.completeSpellings(branch).length === 0, 'tree-branch fragment does not invent a complete spelling');
  }

  const wind = get('han-tujia-98-7e6d18b3cc6e73');
  const erroneousWindIPA = 'pie³⁵tʰe⁵³ pʰo⁵³';
  check(!!wind, 'the source with the wind-transcription conflict remains reachable');
  if (wind) {
    check(!displayedIPA(wind).has(ipaKey(erroneousWindIPA)), 'wind does not display the unrelated source IPA as a pronunciation');
    check(!indexedForms(wind).has(searchKey(erroneousWindIPA)), 'wind does not index the unrelated source IPA as a pronunciation');
    const source = wind.attestations.find(attestation => attestation.id === 'han-tujia-98-7e6d18b3cc6e73');
    check(source?.originalIPA === 'pie³⁵ the⁵³ pho⁵³' && source.dictionarySource?.hasSic === true,
      'wind retains the original transcription conflict in its source evidence');
  }

  if (failures.length) {
    console.error(failures.slice(0, 100).map(message => 'FAIL: ' + message).join('\n'));
    if (failures.length > 100) console.error('... ' + (failures.length - 100) + ' additional failures');
    throw Error(failures.length + ' failures in ' + checks + ' lexical-form checks');
  }
  console.log('PASS: ' + checks + ' checks; ' + reviews.length + ' reviewed cases; ' + spellingVariantReviews.length + ' supplementary spelling groups; ' + sourceReadings +
    ' scoped source readings; all families, original evidence, legacy aliases, IPA, spelling and search separation.');
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });

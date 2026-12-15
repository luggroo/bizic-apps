const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gunzipSync } = require('node:zlib');
const root = path.resolve(process.argv[2] || 'site');
const sourceId = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const read = name => JSON.parse(gunzipSync(fs.readFileSync(path.join(root, name + '.json.gz'))));
const data = read('data');
const dictionary = read('dictionary');
const words = dictionary.words.filter(word => word.source === sourceId);
const witnesses = words.flatMap(word => word.attestations);
const hasGloss = (word, gloss) => word.attestations.some(attestation => attestation.zh === gloss);
const references = dictionary.dictionarySourceRows[sourceId];
const attachedExamples = [...words, ...references].flatMap(row => row.examples ?? []);
const pendingExamples = [...witnesses.map(a => a.dictionarySource), ...references].flatMap(r => r.unassignedExamples ?? []);
const examples = [...attachedExamples, ...pendingExamples];
const source = data.sources.find(record => record.id === sourceId);

assert.equal(data.dictionaryImports[sourceId].rows, 23755);
assert.equal(witnesses.length + references.length, 23755);
assert.equal(new Set(witnesses.map(witness => witness.id)).size, witnesses.length);
assert.equal(new Set(examples.map(example => example.id)).size, 9041);
assert.equal(new Set(dictionary.words.map(word => word.id)).size, dictionary.words.length);
const byExampleId = new Map();
for (const example of examples) {
  if (byExampleId.has(example.id)) assert.deepEqual(example, byExampleId.get(example.id));
  else byExampleId.set(example.id, example);
}
assert.equal(source.dialect, '北部');
assert.deepEqual(source.locations, ['坡脚']);
assert(data.topics.find(topic => topic.name === '词汇与词义').sources.includes(sourceId));
assert(data.corpus.every(record => record.source !== sourceId));
assert(witnesses.every(witness => witness.source === sourceId && witness.dictionarySource.boundaryAssessment.length));
assert(references.every(reference => reference.boundaryAssessment[0].status === 'no-reading'));
assert(examples.every(example => example.original && example.forms.length && example.page));
for (const [id, targetId] of [
  ['han-tujia-11-21b444709d8e27-ex-2', 'han-tujia-282-9b676cd23427f4'],
  ['han-tujia-347-78b4b7c30186f3-ex-2', 'han-tujia-652-6fd8ae98e6f3da'],
  ['han-tujia-602-5c9d589db4984e-ex-3', 'han-tujia-16-bcf1cce11c65cd'],
  ['han-tujia-42-477735d8348507-ex-2', 'han-tujia-328-b21aba1ba29e33'],
  ['han-tujia-466-92941c7da32365-ex-1', 'han-tujia-484-456cd5204e9307'],
  ['han-tujia-586-cf7a7f44fee623-ex-1', 'han-tujia-586-434668668abf02'],
]) {
  const word = words.find(row => row.attestations.some(a => a.id === targetId));
  assert(word?.examples?.some(example => example.id === id), `missing source example ${id}`);
}
const eating = words.find(word => hasGloss(word, '吃饭') && word.term === 'zir gaf');
assert(eating, 'keep the object and verb separate');
assert.equal(eating.attestations[0].term, 'zir gaf');
assert.equal(eating.notations.ipa[0].text, 'tsi²¹ ka³⁵');
const teacher = words.find(word => hasGloss(word, '老师') && word.term === 'pofgaf');
assert(teacher, 'join syllables of the same word');
for (const gloss of ['教师', '师', '阿訇']) assert(hasGloss(teacher, gloss));
assert.equal(words.filter(word => word.term === 'pofgaf' && hasGloss(word, '阿訇')).length, 1);
assert.equal(teacher.attestations[0].term, 'pof gaf');
const working = words.find(word => hasGloss(word, '务农') && word.term === 'jief riv');
assert(working.examples.some(example => example.forms.some(form => form.ye === 'jief riv-mav')),
  'attach the nominalizer to its verb while preserving the object boundary');
assert(working.examples.some(example => example.forms.some(form => form.originalYe === 'jief riv mav')));
assert(words.some(word => hasGloss(word, '行人') && word.term === 'lav hxif-mav'));
assert(words.some(word => word.attestations[0].dictionarySource.recoveredYe));
for (const [zh, term, original] of [
  ['百分法', 'tavdivgaiv-nierxif', 'tav div gaiv nier xif'],
  ['百分制', 'tavdivgaiv-nierxif', 'tav div gaiv nier xif'],
  ['摆龙门阵', 'guv zef', 'guv zef'],
  ['拜师', 'pofgaf bov kavtavbuf', 'pof gaf bov kav tav buf'],
  ['拜佛', 'pursar bor kavtavbuf', 'pur sar bor kav tav buf'],
  ['拜把子', 'qianvgav renf', 'qianv gav renf'],
  ['报名', 'minrzif zef', 'minr zif zef'],
  ['看法', 'bav-nierxif', 'bav nier xif'],
  ['带路人', 'lav cuov-sevbav', 'lav cuov sev bav'],
  ['种地人', 'jief riv-sevbav', 'jief riv sev bav'],
  ['背着手', 'jief avhuv', 'jief av huv'],
  ['背着手', 'jief wov-bor', 'jief wov bor'],
  ['传话', 'sar avdav', 'sar av dav'],
]) {
  const word = words.find(word => hasGloss(word, zh) && word.term === term);
  assert(word, zh + ' needs the reviewed boundary');
  assert(word.attestations.some(attestation => attestation.zh === zh && attestation.term === original));
  assert.equal(word.boundaryReview, false);
}
assert(words.some(word => hasGloss(word, '词句') && word.term === 'sarzef' && word.boundaryReview),
  'the reporting construction does not rewrite the nominal homophone');
assert(words.some(word => hasGloss(word, '报失') && word.term === 'yirdaof zef' && word.boundaryReview),
  'a confirmed verb boundary does not clear uncertainty about the rest of the form');
assert(examples.some(example => example.zh === '报名' && example.forms.some(form =>
  form.ye === 'minrzif zef' && form.originalYe === 'minr zif zef' && !form.boundaryReview)));
const storytelling = words.find(word => hasGloss(word, '讲古') && word.term === 'guv zef');
assert(hasGloss(storytelling, '摆龙门阵'));
for (const word of words) {
  for (const a of word.attestations) if (a.id !== word.id) assert.equal(dictionary.wordAliases[a.id], word.id);
}

const renderer = vm.createContext({ E: value => value, spellingDisplay: 'ye', yeToAccent: () => 'jié rì-mà' });
vm.runInContext(fs.readFileSync(path.join(root, 'word-entry.js'), 'utf8'), renderer);
assert.equal(renderer.wordEntryExamplesHTML({}), '');
const rendered = renderer.wordEntryExamplesHTML(working);
assert.match(rendered, /<h3>例句<\/h3>/);
assert.match(rendered, /jief riv-mav/);
assert.match(rendered, /务农\s*的人/);
renderer.spellingDisplay = 'accent';
assert.match(renderer.wordEntryExamplesHTML(working), /jié rì-mà/);

if (fs.existsSync(path.join(root, 'prepared/core.json.gz'))) {
  const prepared = read('prepared/core');
  const yearly = read('prepared/entries/han-tujia-365-4973a699da3296');
  assert.equal(yearly._reader.head._display.accent[0].text, 'nàlòng hìliě');
  assert.equal(yearly._reader.head._display.ye[0].text, 'navlongv hivlier');
  assert.equal(yearly.notations.ipa[0].text, 'na⁵³luŋ⁵³ xi⁵³lie²¹');
  assert.equal(yearly.attestations[0].term, 'nav ningv hiv lier');
  assert.equal(yearly.attestations[0].originalIPA, 'na⁵³ tong⁵³ xi⁵³ lie²¹');
  assert.equal(yearly.attestations[0].dictionarySource.readingHanzi, '那垄黑衣列');
  const entry = read('prepared/entries/' + (prepared.wordAliases[working.id] || working.id));
  assert.deepEqual(entry.examples.filter(example => working.examples.some(sourceExample => sourceExample.id === example.id)), working.examples);
  const mergedTeacher = read('prepared/entries/stedt-rn-288683');
  assert.equal(prepared.wordAliases[teacher.id], mergedTeacher.id);
  assert(mergedTeacher.sourceIds.includes(sourceId));
  assert(mergedTeacher.sourceIds.includes('stedt-cb523fc3dc'));
  for (const gloss of ['教师', '老师', '师', '师傅', '阿訇']) assert(hasGloss(mergedTeacher, gloss));
  for (const attestation of teacher.attestations) assert.equal(prepared.wordAliases[attestation.id], mergedTeacher.id);
  assert(mergedTeacher.examples.every(example => Object.hasOwn(example, 'page')));
  assert(!mergedTeacher.homophoneIds.includes(mergedTeacher.id));
  assert.equal(prepared.wordAliases.w1745, mergedTeacher.id);
  assert.deepEqual(mergedTeacher.lexicalToneVariants, { underlying: ['pofgaf'], surface: ['pofgax'] });
  assert(mergedTeacher.homophoneIds.includes('han-tujia-324-b757f55ce335af'), '老道 remains a separate homophone');
  assert.equal(prepared.words.find(word => word.id === mergedTeacher.id)._display.ye[0].text, 'pofgaf');
  assert.equal(prepared.wordAliases.w1579, 'stedt-rn-288666', 'apply the rule to 木匠 from other books');
  assert.deepEqual(read('prepared/entries/stedt-rn-288666').lexicalToneVariants,
    { underlying: ['mufjianf'], surface: ['mufjianx'] });
  const pity = read('prepared/entries/han-tujia-306-ec863b3ed89dc9');
  assert.deepEqual(new Set(pity.dialects), new Set(['北部', '南部']));
  assert.equal(prepared.wordAliases['yubao-60824-v-2903'], pity.id);
  assert.equal(prepared.wordAliases['han-tujia-496-94b3aaad9db6c8'], 'w2090');
  assert(prepared.words.some(word => word.id === entry.id));
  assert(prepared.words.every(word => !word.examples));
  // Chinese headwords can distribute one Tujia action over very different registers.
  const article = id => read('prepared/entries/' + (prepared.wordAliases[id] || id));
  const byId = (word, id) => (word.examples || []).find(example => example.id === id);
  const variantExample = 'han-tujia-739-2923e31c9b5a06-ex-3';
  const firstGrab = article('han-tujia-739-2aaa34d5b462b9');
  const secondGrab = article('han-tujia-739-73a0868e13d39e');
  assert(byId(firstGrab, variantExample) && byId(secondGrab, variantExample));
  assert.deepEqual(byId(firstGrab, variantExample).forms.map(form => form.originalYe),
    ['banf guof rar biev', 'banf rar dar']);
  const qifNar = article('han-tujia-697-c4e5fbec549273');
  const qifNier = article('han-tujia-697-5837a5475625d8');
  const howExample = 'han-tujia-697-0597818db3b892-ex-1';
  assert(byId(qifNar, howExample));
  if (qifNar.id !== qifNier.id) assert(!byId(qifNier, howExample));
  const basic = word => word.zh.split(/[;；]/).map(value => value.trim());
  const stop = article('han-tujia-611-3f01eb91d35718');
  assert.equal(basic(stop)[0], '停止');
  assert.equal(article('han-tujia-653-4b8352530270fe').id, stop.id);
  assert.equal(article('han-tujia-724-7a37a9bce18f70').id, stop.id);
  assert.notEqual(article('han-tujia-155-803a370cb31e1a').id, stop.id, 'pov “放” remains separate');
  const continuing = article('han-tujia-54-b6bf5feb0bcfa7');
  assert.equal(basic(continuing)[0], '不停');
  for (const id of ['han-tujia-55-c78273803c85f8', 'han-tujia-55-f859e78fc1fedf', 'han-tujia-55-f6ac389ac42757'])
    assert.equal(article(id).id, continuing.id);
  assert(prepared.words.find(word => word.id === continuing.id)._display.ye.some(form => form.text === 'pov-tav'));
  const touch = article('han-tujia-6-9f446cfa89e2b7');
  assert.deepEqual(basic(touch).slice(0, 3), ['摸', '揉', '抚摸']);
  assert.equal(article('han-tujia-95-3f47c1567519d8').id, touch.id);
  assert.equal(article('han-tujia-177-d3222b0fff6eb6').id, touch.id);
  assert(touch.examples.some(example => example.zh.includes('老汉抚摩')));
  assert(touch.lexicalToneVariants.recorded.includes('buxbur'));
  const turning = article('han-tujia-8-710defe971ac98');
  assert.deepEqual(basic(turning).slice(0, 3), ['转', '转动', '转圈']);
  assert.equal(article('han-tujia-616-ced7452aef79b1').id, turning.id);
  assert(turning.examples.some(e => e.zh.replace(/\s+/g,'') === '摇纺车。'));
  assert(!touch.examples.some(e => e.zh === '探亲'));
  assert(!article('han-tujia-523-7b10f1ab70e0c9').examples?.some(e => e.zh === '探亲'));

  assert.notEqual(article('han-tujia-509-188158a5228cd1').id, turning.id);
  assert(basic(turning).indexOf('翱翔') > basic(turning).indexOf('盘旋'));
  assert.deepEqual(basic(mergedTeacher).slice(0,2), ['老师','教师']);
  assert.notEqual(article('han-tujia-324-b757f55ce335af').id, mergedTeacher.id);
  assert.equal(basic(article('han-tujia-7-fd1f83aaa1e287'))[0], '煮');
  assert.equal(basic(article('han-tujia-7-c3c45303478cde'))[0], '煮');
  assert.notEqual(article('han-tujia-7-fd1f83aaa1e287').id, article('han-tujia-7-c3c45303478cde').id);
  // The sources transcribe the same site spelling with different IPA conventions.
  assert.equal(article('han-tujia-113-d67aec897ca7c4').id, article('w2494').id, '打铁');
  assert.equal(article('han-tujia-162-c56dcc57005231').id, article('w2015').id, '放屁');
  const firstPerson = article('w1585');
  assert.equal(article('han-tujia-572-72fa67e9c66160').id, firstPerson.id);
  assert.equal(article('han-tujia-692-c68a7e224c552d').id, firstPerson.id);
  assert.equal(basic(firstPerson)[0], '我');
  assert.notEqual(article('stedt-rn-289756').id, article('stedt-rn-289965').id, '磨坊 and the verb 磨');
  assert(!Object.hasOwn(prepared, 'dictionarySourceRows'));
  assert(read('prepared/corpus-index').corpus.every(record => record.source !== sourceId));
}
console.log('PASS: source, stable witnesses, word boundaries and entry-only examples');

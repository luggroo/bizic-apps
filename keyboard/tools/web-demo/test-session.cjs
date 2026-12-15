// Run on a staged WASM bundle only. No network or librime.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
function load(file, experiment) {
  const ctx = vm.createContext({WebAssembly, atob, TextDecoder, TextEncoder});
  for (const p of [file, path.join(__dirname, 'ui/core-runtime.js'), path.join(__dirname, 'session.js')]) {
    vm.runInContext(read(p), ctx);
  }
  return ctx.openTujiaCore(ctx.tujiaCoreData, experiment ? ctx.createBizicSession : undefined);
}

function compareReverse(legacy, session) {
  const keys = read(path.join(__dirname, '../../rime/comparison-keys.txt')).trim().split(/\r?\n/);
  const prefixes = keys.flatMap(key => Array.from(key, (_, i) => key.slice(0, i + 1)));
  const added = {}, reordered = [];
  for (const input of prefixes) {
    const before = Array.from(legacy.reverseChinese(input, 0, 1, '', false));
    const remaining = new Set(before);
    const prior = [], unchanged = [];
    for (const c of session.query(input, {intent:'reverse'})) {
      const row = before.find(r => remaining.has(r) && r.form === c.text && r.ids === c.lexemeIds &&
          r.short === c.shortMeaning && r.length === c.consumed);
      if (!row) {
        assert.equal(c.rankReason, 'ov', input);
        added[c.source] = (added[c.source] || 0) + 1;
        continue;
      }
      remaining.delete(row);
      assert.equal(c.meaning, row.meaning, input);
      assert.equal(c.lastSyllable, row.sound, input);
      prior.push(before.indexOf(row));
      if (c.rankReason !== 'ov') unchanged.push(before.indexOf(row));
    }
    assert.equal(remaining.size, 0, 'missing candidate for ' + input);
    const ordered = list => list.every((value, i) => !i || list[i - 1] < value);
    assert(ordered(unchanged), 'unexpected order for ' + input);
    if (!ordered(prior)) reordered.push(input);
  }
  console.log('PASS: WASM reverse comparison', {prefixes:prefixes.length, added, reordered});
}

const core = load(process.argv[2], true);
const ipa = read(path.join(__dirname, '../../app/src/main/assets/ipa-completions.tsv'));
const session = core.openSession(ipa), other = core.openSession();
try {
  if (process.argv[3]) compareReverse(load(process.argv[3], false), other);
  const cases = read(path.join(__dirname, 'session-cases.tsv')).trim().split(/\r?\n/);
  for (const line of cases) {
    const [output, input, text, ids] = line.split('\t');
    const menu = session.query(input, {output});
    assert(menu.some(c => c.text === text && (!ids || c.lexemeIds === ids)), line);
  }
  const meal = session.query('chifan-lie')[0];
  assert.equal(meal.phraseGloss, '吃饭');
  assert.equal(meal.verbHost, 'w684');
  assert.equal(meal.shortMeaning, '了');
  assert(core.lookup('gaf', 0, 0).some(c => c.form === 'gaf'));
  const stale = session.query('chirou').find(c => c.composed);
  assert(stale);
  const current = session.query('chirou').reverse().find(c => c.lexemeIds === 'w2059 w684');
  assert(current && current.composed && current.rankReason && current.verbHost && current.nextEndings.length);
  assert.equal(current.consumed, 6);
  assert(!current.meaning.includes('w2059'));
  assert(!session.commit(stale) && !session.commit({...current}) && !other.commit(current));
  assert(session.commit(current) && !session.commit(current));
  assert.equal(session.history, 'w2059 w684');
  assert.equal(other.history, '');
  assert(session.reset('w309'));
  const hand = session.query('𠀀前波粒后', {intent:'handwritten', mode:1, caret:5}).find(c => c.text === '波立垄');
  assert.deepEqual([hand.start, hand.end, hand.handPrefixLength, hand.history], [3, 5, 2, 'w309']);
  const south = session.query('a²¹dʑe⁵⁵', {intent:'ipaPrefix', dialects:2});
  assert(south.some(c => c.dialect === 'south' && c.meaning === '手'));
  assert(session.query('a²¹dʑe⁵⁵', {intent:'ipaPrefix', dialects:1}).every(c => c.dialect !== 'south'));
  assert(session.query('波', {intent:'nextGlyph'}).some(c => c.text === '俐' && c.exactHandCompletion));
  assert.equal(session.query('ga\u0301', {caret:2}).length, 0);
  assert.equal(session.query('𠀀', {caret:1}).length, 0);
  assert.equal(session.query('ga\0f').length, 0);
  const verb = session.query('gaf',{learn:true}).find(c => c.lexemeIds === 'w684' && !c.chain);
  assert(verb && session.commit(verb));
  assert.equal(session.query('gaf',{learn:true})[0].rankReason, 'learned');
  const unit = session.query('kir',{intent:'lookup',mode:1}).find(c => c.text === '克移');
  assert.deepEqual(Array.from(unit.joinedHanRanges), [0,2]);
  assert(!session.addPhrase('x'.repeat(129), 'too long'));
  assert(session.addPhrase('XXQA', '雪"\n🌲'));
  assert(session.query('xxqa', {learn:true}).some(c => c.text === '雪"\n🌲'));
  assert(!other.query('xxqa', {learn:true}).some(c => c.text === '雪"\n🌲'));
  console.log('PASS: WASM snapshots, session isolation, UTF-16 edits and', cases.length, 'shared Swift cases');
} finally {
  session.close();
  other.close();
}
assert.equal(session.query('chirou').length, 0);

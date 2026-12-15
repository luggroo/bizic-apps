// Within a printed sense, an example can follow several alternative readings.
// Attach it to the reading actually present in that example, not automatically
// to the last reading printed before it. Leave non-matches for source review.
const fs = require('node:fs');
const zlib = require('node:zlib');
const source = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const compact = value => String(value || '').normalize('NFC').replace(/\s+/gu, '');
const spelling = value => compact(value).toLowerCase().replace(/[-’',.，。!?！？]/gu, '');
const tokens = value => String(value || '').toLowerCase().match(/[a-züê]+/gu) || [];
const contains = (haystack, needle) => needle.length > 0 &&
  haystack.some((_, start) => needle.every((token, n) => token === haystack[start + n]));
const marker = /[①-⑳㉑-㉟]/gu;
// Here the example appears to use a variant of a longer form; a shorter
// homophone is also present, but a partial match alone cannot decide it.
const ambiguous = new Set(['han-tujia-612-644d03ac542a1c-ex-2', 'han-tujia-706-fd5b1ae52b222b-ex-1']);
// Each pair has an independently attested, identical reading and compatible
// meaning elsewhere in this same book. The example retains its original ID,
// source transcription and page. These rules do not invent new headword rows.
const crossEntryEvidence = [
  ['han-tujia-11-21b444709d8e27-ex-2', 'han-tujia-282-9b676cd23427f4'], // 罢官 / 解除职务
  ['han-tujia-347-78b4b7c30186f3-ex-2', 'han-tujia-652-6fd8ae98e6f3da'], // 漏字 / 遗漏字
  ['han-tujia-602-5c9d589db4984e-ex-3', 'han-tujia-16-bcf1cce11c65cd'], // 花谢 / 花败
  ['han-tujia-42-477735d8348507-ex-2', 'han-tujia-328-b21aba1ba29e33'], // 冰牙齿 / 冷牙齿
  ['han-tujia-466-92941c7da32365-ex-1', 'han-tujia-484-456cd5204e9307'], // 嗓音 / 声音
  ['han-tujia-586-cf7a7f44fee623-ex-1', 'han-tujia-586-434668668abf02'], // 显 / 显露
];

function sourceEntry(text) {
  const input = compact(text), sections = [], anchors = [];
  let start = 0;
  for (const m of input.matchAll(marker)) {
    if (m.index > start) sections.push({ start, end: m.index });
    start = m.index + m[0].length;
  }
  sections.push({ start, end: input.length });
  for (const m of input.matchAll(/\[([^\[\]]+)\](?:<([^<>]*)>|([a-züê]+)(?=[(（])|(?=[(（]))/giu)) {
    anchors.push({ start: m.index, han: m[1], ye: spelling(m[2] || m[3] || '') });
  }
  return { input, sections, anchors, records: [] };
}

function alignExampleVariants(words, references) {
  const groups = new Map(), witnesses = new Map(), jobs = [], changes = [];
  function register(id, raw, host) {
    const key = JSON.stringify([raw.page, raw.headword, raw.pinyin, raw.text]);
    if (!groups.has(key)) groups.set(key, sourceEntry(raw.text));
    const group = groups.get(key), record = { id, raw, host, group };
    group.records.push(record);
    witnesses.set(id, record);
    for (const example of raw.unassignedExamples || []) jobs.push({ host, example, unassigned: raw });
  }
  for (const word of words) for (const record of word.attestations || []) {
    if (record.source === source && record.dictionarySource) register(record.id, record.dictionarySource, word);
  }
  for (const row of references) register(row.id, row, row);
  for (const host of [...words, ...references]) for (const example of host.examples || []) jobs.push({ host, example });
  for (const job of jobs) {
    if (ambiguous.has(job.example.id) || !String(job.example.zh || '').trim()) continue;
    const witness = witnesses.get(job.example.id.replace(/-ex-\d+$/, ''));
    if (!witness) continue;
    const { input, sections, anchors, records } = witness.group;
    const quote = compact(job.example.original);
    if (!quote) continue;
    const positions = [];
    for (let at = input.indexOf(quote); at !== -1; at = input.indexOf(quote, at + quote.length)) positions.push(at);
    // Identical examples in separate positions cannot be attributed this way.
    if (positions.length !== 1) continue;
    const pos = positions[0], section = sections.find(s => s.start <= pos && pos + quote.length <= s.end);
    if (!section) continue;
    // A short labelled lexical example such as “蛋[阿列]<...>” supplies its
    // own heading; explanatory prose within the example does not.
    const hasInlineHeadword = /^\*[\p{Script=Han}]{1,3}\[/u.test(quote);
    const readingLimit = hasInlineHeadword ? pos + quote.length : pos;
    const readings = anchors.filter(a => a.start >= section.start && a.start < readingLimit);
    // The source table sometimes cuts off a second spelling after “或”.
    // Restore it from the same source entry and keep its word boundary under review.
    const rawText = witness.raw.text, rawAt = rawText.indexOf(job.example.original);
    if (rawAt >= 0) {
      let tail = rawText.slice(rawAt + job.example.original.length), added = '';
      while (true) {
        const more = tail.match(/^(\s*或\s*<([^<>]+)>)/u);
        if (!more) break;
        const originalYe = more[2].trim();
        if (!(job.example.forms || []).some(f => f.originalYe === originalYe)) {
          (job.example.forms ||= []).push({ ye: originalYe, originalYe, boundaryReview: true });
        }
        added += more[1]; tail = tail.slice(more[1].length);
      }
      if (added) job.example.original += added;
    }
    const forms = (job.example.forms || []).map(form => tokens(form.originalYe)).filter(form => form.length);
    const candidates = [];
    for (const reading of readings) for (const record of records) {
      const ye = record.raw.recoveredYe || record.raw.originalYe || '';
      if (compact(record.raw.readingHanzi) !== reading.han || (reading.ye && spelling(ye) !== reading.ye)) continue;
      const units = tokens(ye);
      forms.forEach((form, formIndex) => {
        if (contains(form, units)) candidates.push({ host: record.host, length: units.length, formIndex });
      });
    }
    if (!candidates.length) continue;
    const targets = new Set();
    let complete = true;
    for (let index = 0; index < forms.length; index++) {
      const matches = candidates.filter(c => c.formIndex === index);
      if (!matches.length) { complete = false; continue; }
      const longest = Math.max(...matches.map(c => c.length));
      const owners = [...new Set(matches.filter(c => c.length === longest).map(c => c.host))];
      if (owners.length === 1) targets.add(owners[0]); else complete = false;
    }
    if (!complete || !targets.size || targets.size === 1 && targets.has(job.host) && !job.unassigned) continue;
    if (!job.unassigned && targets.has(job.host) && [...targets].every(target =>
      (target.examples || []).some(example => example.id === job.example.id))) continue;
    // When two alternatives have independent entries, show the same example on
    // both. The source example ID stays the same, so it remains one source item.
    if (job.unassigned) {
      job.unassigned.unassignedExamples = job.unassigned.unassignedExamples.filter(e => e.id !== job.example.id);
      if (!job.unassigned.unassignedExamples.length) delete job.unassigned.unassignedExamples;
    } else if (!targets.has(job.host)) {
      job.host.examples = job.host.examples.filter(e => e.id !== job.example.id);
      if (!job.host.examples.length) delete job.host.examples;
    }
    for (const target of targets) {
      if (!(target.examples || []).some(e => e.id === job.example.id)) (target.examples ||= []).push(job.example);
    }
    changes.push({ id: job.example.id, from: job.unassigned ? 'unassigned' : job.host.id, to: [...targets].map(t => t.id), zh: job.example.zh });
  }
  for (const [id, targetId] of crossEntryEvidence) {
    const job = jobs.find(item => item.example.id === id);
    const target = witnesses.get(targetId);
    // The function is also used on partial datasets in tests and diagnostics.
    if (!job || !target || !witnesses.get(id.replace(/-ex-\d+$/, ''))) continue;
    const forms = (job.example.forms || []).map(form => tokens(form.originalYe));
    const reading = tokens(target.raw.recoveredYe || target.raw.originalYe);
    if (!forms.some(form => contains(form, reading))) throw Error('Cross-entry evidence does not match: ' + id);
    if (target.host === job.host && !job.unassigned) continue;
    if (job.unassigned) {
      job.unassigned.unassignedExamples = job.unassigned.unassignedExamples.filter(example => example.id !== id);
      if (!job.unassigned.unassignedExamples.length) delete job.unassigned.unassignedExamples;
    } else {
      job.host.examples = job.host.examples.filter(example => example.id !== id);
      if (!job.host.examples.length) delete job.host.examples;
    }
    if (!(target.host.examples || []).some(example => example.id === id)) (target.host.examples ||= []).push(job.example);
    changes.push({ id, from: job.unassigned ? 'unassigned' : job.host.id, to: [target.host.id], zh: job.example.zh, evidence: targetId });
  }
  return changes;
}

module.exports = { alignExampleVariants };
if (require.main === module) {
  const [file, output, log] = process.argv.slice(2);
  if (!file || !output || !log) throw Error('Usage: node align-example-variants.cjs input.gz output.gz changes.json');
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  const changes = alignExampleVariants(data.words, data.dictionarySourceRows[source]);
  fs.writeFileSync(output, zlib.gzipSync(JSON.stringify(data), { level: 9 }));
  fs.writeFileSync(log, JSON.stringify(changes, null, 2));
  console.log(`Reviewed exact source-reading matches: ${changes.length} examples`);
}

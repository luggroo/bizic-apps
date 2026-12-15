// Resolve an example against the numbered sense in the printed entry. Its stable
// ID follows the original transcription even when its dictionary article changes.
const fs = require('node:fs');
const zlib = require('node:zlib');
const source = '129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
const compact = text => String(text || '').normalize('NFC').replace(/\s+/gu, '');
const spelling = text => compact(text).toLowerCase().replace(/[-’',.，。!?！？]/gu, '');
const markers = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟';

function printedSenses(text) {
  const input = compact(text), senses = [], anchors = [];
  let sense = 1, start = 0;
  for (const match of input.matchAll(/[①-⑳㉑-㉟]/gu)) {
    if (match.index > start) senses.push({sense, start, end:match.index});
    sense = markers.indexOf(match[0]) + 1;
    start = match.index + match[0].length;
  }
  senses.push({sense,start,end:input.length});
  // Some unbracketed romanizations were skipped in the tabular transcription.
  // The Chinese reading and romanization at the printed position identify the
  // sense even when later source rows have been numbered consecutively.
  for(const m of input.matchAll(/\[([^\[\]]+)\](?:<([^<>]*)>|([a-züê]+)(?=[(（])|(?=[(（]))/giu)){
    anchors.push({start:m.index,han:m[1],ye:spelling(m[2]||m[3]||'')});
  }
  return {input, senses, anchors};
}

function alignSourceExamples(words, references) {
  const witnesses = new Map(), entries = new Map(), jobs = [], log = [];
  function register(id, raw, host) {
    const key = JSON.stringify([raw.page, raw.headword, raw.pinyin, raw.text]);
    if (!entries.has(key)) entries.set(key, {senses: printedSenses(raw.text), records: []});
    const entry = entries.get(key);
    const item = {id, raw, host, entry};
    entry.records.push(item);
    witnesses.set(id, item);
  }
  for (const word of words) {
    for (const record of word.attestations || []) {
      if (record.source === source && record.dictionarySource) register(record.id, record.dictionarySource, word);
    }
  }
  for (const row of references) register(row.id, row, row);
  for (const host of [...words, ...references]) {
    for (const example of host.examples || []) {
      const witness = witnesses.get(example.id.replace(/-ex-\d+$/, ''));
      if (witness) jobs.push({host, example, witness});
    }
  }
  for (const {host, example, witness} of jobs) {
    // The transcription of 多 ran into the next numbered reading because the
    // example's romanization is enclosed in parentheses in the printed source.
    if(example.id==='han-tujia-145-b9de2dda673d94-ex-7' && example.original.includes('⑫')){
      example.original=example.original.slice(0,example.original.indexOf('⑫'));
      example.zh='街上人多。';
      example.forms=[{ye:'pavyouv nuov hongvhongv',originalYe:'pav youv nuov hongv hongv',boundaryReview:false}];
    }
    const {entry} = witness;
    if (new Set(entry.records.map(r => r.host)).size === 1) continue;
    const quoted = compact(example.original);
    const {input,senses,anchors} = entry.senses;
    const matches = [];
    for(let pos=quoted?input.indexOf(quoted):-1;pos!==-1;pos=input.indexOf(quoted,pos+quoted.length))matches.push(pos);
    const matched=new Set(), evidence=new Set();
    const forms = example.forms.map(f => spelling(f.originalYe)).filter(Boolean);
    for(const pos of matches){
      const section=senses.find(s=>s.start<=pos && pos<s.end);
      if(!section || pos+quoted.length>section.end)continue;
      matched.add(section.sense);
      const isReadingLabel=/^\*\[/.test(quoted);
      const before=pos+(isReadingLabel?1:0);
      const heading=anchors.filter(h=>h.start>=section.start && h.start<=before).at(-1);
      let eligible;
      if(heading){
        eligible=entry.records.filter(r=>compact(r.raw.readingHanzi)===heading.han &&
          (!heading.ye || spelling(r.raw.originalYe)===heading.ye || spelling(r.raw.editedYe)===heading.ye));
      }else{
        eligible=entry.records.filter(r=>r.raw.sense===section.sense);
      }
      for(const r of eligible)evidence.add(r);
    }
    let pool=[...evidence];
    if (new Set(pool.map(r=>r.host)).size>1) {
      const hits = pool.filter(r => {
        const head = spelling(r.raw.originalYe);
        return head && forms.some(form => form.includes(head));
      });
      if (hits.length) pool = hits;
    }
    const hosts = [...new Set(pool.map(r => r.host))];
    const target = hosts.length === 1 ? hosts[0] : null;
    if (target && target !== host) {
      host.examples = host.examples.filter(e => e.id !== example.id);
      if (!host.examples.length) delete host.examples;
      (target.examples ||= []).push(example);
      log.push([example.id, '移到原书义项', host.id, target.id, [...matched][0], example.zh]);
    } else if (!target && !hosts.includes(host)) {
      // Preserve the transcription on the source row without assigning the
      // example to an unrelated reading in the public dictionary.
      host.examples=host.examples.filter(e=>e.id!==example.id);
      if(!host.examples.length)delete host.examples;
      (witness.raw.unassignedExamples ||= []).push(example);
      log.push([example.id, '义项待核', host.id, '', [...matched].join('/'), example.zh]);
    }
  }
  return log;
}

module.exports = {alignSourceExamples};

if (require.main === module) {
  const file = process.argv[2];
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  const log = alignSourceExamples(data.words, data.dictionarySourceRows[source]);
  fs.writeFileSync(file,zlib.gzipSync(JSON.stringify(data), {level:9}));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(log));
  console.log(log.reduce((counts,row) => {counts[row[1]]=(counts[row[1]]||0)+1;return counts;}, {}));
}

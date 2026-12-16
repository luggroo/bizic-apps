'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname,'..');
const site = path.resolve(process.argv[2]||path.join(root,'build/data'));
const research = path.join(root,'research/li-qiqun-2021');
const read = file => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
const source = '1VDngCDDjw0JOIYIY2J0-024kzALIHJqf';
const raw = zlib.gunzipSync(fs.readFileSync(path.join(research,'source.tsv.gz'))).toString();
const [header,...lines] = raw.replace(/\r?\n$/u,'').split(/\r?\n/u);
const fields = header.split('\t');
const rows = new Map(lines.map(line=>{
  const values=line.split('\t');
  const row=Object.fromEntries(fields.map((name,i)=>[name,values[i]]));
  return ['li2021-'+row.printed_page+'-'+row.line,row];
}));
const dictionary = read(path.join(site,'dictionary.json.gz'));
const data = read(path.join(site,'data.json.gz'));
const hidden = read(path.join(research,'withheld.json.gz'));
const core = read(path.join(site,'prepared/core.json.gz'));
const readings = read(path.join(site,'prepared/corpus-readings.json.gz'));
const coreIds = new Set(core.words.map(w=>w.id));
const publicWords = dictionary.words.filter(w=>w.source===source);
const publicCorpus = data.corpus.filter(c=>c.source===source);
const keyboardWords = fs.readFileSync(path.join(root,'keyboard/shared/bundle/Assets/northern-words.tsv'),'utf8')
  .split('\n').map(line=>line.split('\t'));
const keyboardSpellings = new Set(keyboardWords.map(([id,ye])=>id+'\t'+ye));
const allHeads = new Set();
const corpora = new Map();
for(const [visible,words,corpus] of [[true,publicWords,publicCorpus],[false,hidden.words,hidden.corpus]]){
  for(const record of [...words,...corpus]){
    const head = record.id.split('-ex-')[0];
    const row = rows.get(head);
    assert(row,record.id);
    assert.equal(visible,head==='li2021-48-16'||['P0','P1'].includes(row.priority_tier)||/(?:pʰ?|m)ɨ/u.test(row.headword),record.id);
    if(record.id===head){
      assert(!allHeads.has(head),head);
      allHeads.add(head);
    }
    if(record.bookSentence){
      assert(!corpora.has(record.id),record.id);
      corpora.set(record.id,record);
      if(visible && record.id.includes('-ex-'))assert.equal(readings[record.id],record.ipa);
      assert(!coreIds.has(record.id));
      assert.equal(record.printedPage,+row.printed_page);
      assert.equal(record.page,+row.pdf_page);
      assert(record.title&&record.originalIPA,record.id);
    }else{
      const original=record.attestations[0].dictionarySource;
      assert.equal(original.text,row.raw_entry);
      assert.equal(original.originalIPA,row.headword);
      if(/(?:pʰ?|m)ɨ/u.test(row.headword)){
        assert(record.notations.ye.length,head);
        for(const form of record.notations.ye){
          assert(keyboardSpellings.has(head+'\t'+form.text),head+' missing keyboard spelling '+form.text);
        }
      }
      assert.equal(coreIds.has(core.wordAliases[head]||head),visible,head);
    }
  }
}
assert.equal(allHeads.size,rows.size);
assert.equal(rows.size,8311);
const corrections=[...publicWords,...hidden.words].map(w=>w.attestations[0]).filter(a=>a.correctionStatus);
assert.equal(corrections.length,56);
assert.equal(publicWords.filter(w=>w.attestations[0].correctionStatus).length,33);
assert.equal(publicCorpus.filter(c=>c.correctionStatus).length,51);
assert.equal(hidden.corpus.filter(c=>c.correctionStatus).length,15);
assert.equal(publicWords.find(w=>w.id==='li2021-48-16').attestations[0].term,'jiɛ⁵⁵pʰi⁵⁵jiɛ⁵⁵pʰa⁵⁵');
assert.equal(corpora.get('li2021-271-29').spellings.length,0);
for(const c of corpora.values())if(c.correctionStatus)assert(c.previousIPA && c.previousIPA!==c.ipa);

assert.equal(new Set(core.corpus.filter(c=>c.source===source).map(c=>c.id)).size,publicCorpus.length);
for(const word of [...publicWords,...hidden.words])for(const e of word.examples||[]){
  assert.equal(corpora.get(e.id).title,e.zh);
  assert.equal(corpora.get(e.id).ipa,e.forms[0].ipa);
}
for(const group of dictionary.sourceMergeGroups[source])for(const id of group.slice(1)){
  const canonical=core.wordAliases[group[0]]||group[0];
  assert.equal(core.wordAliases[id],canonical,id);
  const entry=read(path.join(site,'prepared/entries/'+canonical+'.json.gz'));
  assert(entry.attestations.some(a=>a.id===id&&a.source===source),id);
  assert(entry.attestations.some(a=>a.source!==source),canonical);
}
const proverb=corpora.get('li2021-10-22');
assert(proverb.originalIPA.includes('tsɿɪ³⁵'));
assert(proverb.spellings[0].ye.includes('zeif'));
assert(corpora.get('li2021-1-28').title.startsWith('鬼都怕恶人'));
assert(publicWords.some(w=>w.zh==='叔伯姊妹。'));
console.log('Passed source-row coverage, visibility, word/example routing, both proverb spellings, citations and every canonical merge.');

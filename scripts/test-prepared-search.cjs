// Compare cached search/display records with their complete source records.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const read=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',n+'.json.gz'))));
const core=read('core');
const rising=core.words.find(w=>w.id==='w1579');
for(const key of ['mu35tɕiɛn35','mu24tɕiɛn24','mu24tɕiɛn55'])assert(rising._search.forms.includes(key),key);
const wheelHead=core.words.find(w=>w.id==='baojing-shilu-1482');
assert.equal(wheelHead._display.accent[0].text,'cākōbǎ');
assert.equal(wheelHead._display.ye[0].text,'caxkoxbar');
assert.deepEqual(wheelHead._ipa,['tsʰa⁵⁵kʰo⁵⁵pa²¹']);
assert.equal(read('entries/'+wheelHead.id).attestations[0].term,'tʻa⁵⁵kʻo⁵⁵pa²¹');
const typhoon=core.words.find(w=>w.id==='baojing-shilu-0108');
assert.equal(typhoon._display.accent[0].text,'résītié gǎ');
assert.equal(typhoon._display.ye[0].text,'refsixtief gar');
assert.deepEqual(typhoon._ipa,['ze³⁵si⁵⁵tʰie³⁵ ka²¹']);
assert.equal(read('entries/'+typhoon.id).dictionarySource.ipa,'ze³⁵si⁵⁵tʻie³⁵ ka²¹');
assert.equal(core.words.find(w=>w.id==='baojing-shilu-0105')._display.accent[0].text,'résīdī dǐ');
// The two rising transcriptions of dú share a headword. The low tone dǔ has its own sources.
for(const [id,ye,ipa] of [['w639','duf',['tu²⁴','tu³⁵']],['stedt-rn-206013','dur',['tu²¹']]]){
 const word=core.words.find(w=>w.id===id);
 assert.deepEqual(word._display.ye.map(v=>v.text),[ye],id);
 assert.deepEqual(word._ipa,ipa,id);
}
// A shared gloss must not collapse Ye f and r in any syllable.
for(const word of core.words){
 const seen=new Map();
 for(const {text} of word._display.ye||[]){
  const form=text.replace(/[ ’'-]/gu,'');
  const key=form.replace(/[fr]/g,'#');
  if(seen.has(key))assert.equal(form,seen.get(key),word.id+' has conflicting f/r readings');
  seen.set(key,form);
 }
}
const salt=read('entries/stedt-rn-288774');
assert.equal(core.wordAliases['stedt-rn-348156'],salt.id,'Longshan salt variants resolve to one entry');
const saltIPA=core.words.find(w=>w.id===salt.id)._ipa;
for(const ipa of ['la²⁴pu⁵⁵','la³⁵pu³⁵','la³⁵pu⁵⁵','la⁵⁵pu⁵⁵'])assert(saltIPA.includes(ipa),ipa);
assert(salt.attestations.some(a=>a.id==='stedt-rn-348156'),'salt preserves the original source record');
assert(core.words.some(w=>w.id==='yubao-60756-v-0418'),'Yangchao salt retains its own entry');
const fire=read('entries/w1544');
const recordedTones=Object.values(fire.lexicalToneVariants).flat().map(s=>s.replace(/\s+/g,''));
assert(recordedTones.includes('mivtuf')&&recordedTones.includes('mixtuf'),'x/v source forms remain visible on one entry');
const fullWords=fs.readdirSync(path.join(root,'prepared')).filter(n=>/^words-\d+\.json.gz$/.test(n)).sort((a,b)=>parseInt(a.slice(6))-parseInt(b.slice(6))).flatMap(n=>read(n.replace('.json.gz','')));
function context(data,compact=false){
 const ctx=vm.createContext({console,URL,URLSearchParams,Map,Set,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}}});
 const files=['brassett-grammar.js','grammar-data.js','comparison-merge.js','research.js','grammar-dialects.js','south-zhou-phonology.js','notation-profiles.js','ipa-normalize.js','notation-ui.js','southern-notation.js','grammar-integrated.js','grammar-evidence.js','yubao.js','semantic-categories.js','lexical-reviews.js','word-classes.js','editorial-notes.js','spelling-boundaries.js','notation-pairs.js'];
 for(const f of [...files.filter(f=>!compact||!['lexical-reviews.js','editorial-notes.js','spelling-boundaries.js'].includes(f)),'word-index.js','word-entry.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
 if(!compact)vm.runInContext(fs.readFileSync(path.join(root,'ui-translations.js'),'utf8'),ctx);
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf("window.addEventListener('popstate'")),ctx);
 ctx.data=data;if(compact){ctx.payload=read('word-search');Object.assign(data,vm.runInContext('WordIndex.unpack(payload)',ctx));}
 vm.runInContext('D=data;S=Object.fromEntries(D.sources.map(s=>[s.id,s]));WordClasses.initialize(D.words);',ctx);
 ctx.initializeSemanticCategories(data.words);return ctx;
}
const baseline=context({...core,words:fullWords}),fast=context(core),compact=context({...core,words:[]},true);
assert(vm.runInContext("WordClasses.matches(D.words.find(w=>w.id==='baojing-shilu-0108'),'noun')",compact));
// Compare every decoded row and alias after restoring original tie order.
{
 const home=read('home'),batches=home._wordBatches;
 assert(!home.sourceMergeGroups&&!home.editorialNotesByWordId,'keep build inputs out of the page bootstrap');
 const singleBytes=fs.statSync(path.join(root,'prepared/word-search.json.gz')).size;
 assert(batches.first.bytes+batches.rest.bytes<=singleBytes*1.05,'keep the web batches within 5% of the compact single index');
 const joined=new Array(core.words.length);const aliases={};
 const unpack=vm.runInContext('WordIndex.unpack',compact);
 let next=0;
 for(const [tier,batch] of Object.entries(batches)){
  const payload=read(batch.file),decoded=unpack(payload);
  assert.equal(payload.format,3);
  assert.equal(fs.statSync(path.join(root,'prepared',batch.file+'.json.gz')).size,batch.bytes);
  assert.equal(decoded.words.length,batch.count);
  for(const [i,word] of decoded.words.entries()){
   while(joined[next])next++;
   const slot=tier==='first'?payload.positions[i]:next;
   assert.equal(joined[slot],undefined);
   joined[slot]=word;
  }
  for(const [alias,id] of Object.entries(decoded.wordAliases)){
   assert(!Object.hasOwn(aliases,alias));aliases[alias]=id;
  }
 }
 assert.deepEqual(aliases,core.wordAliases);
 for(const [i,w] of joined.entries()){
  assert.deepEqual([...compact.englishWordSet(w._search)],[...compact.englishWordSet(compact.data.words[i]._search)]);
  assert.deepEqual(w,compact.data.words[i]);
 }
}
{
 const {priorityPositions}=require('./word-search-batches.cjs');
 const entry=(form,gloss,dialect='北部')=>({zh:gloss,dialects:[dialect],_ipa:[],_display:{ye:[{text:form}]},_search:{chinese:[gloss]}});
 const words=[entry('gaf','甲'),entry('gaf','乙'),entry('gaf','乙'),entry('gaf','甲','南部'),entry('bax','家'),entry('nor','家'),entry('xor','国家'),entry('tix','家门外')];
 const corpus=[{dialect:'北部',blocks:[{glosses:[{ye:'Gaf',zh:'甲'},{ye:'gaf',zh:'乙'},{ye:'ga',zh:'甲'}]}]}];
 const chinese=new Map([['家',700],['国家',600]]);
 assert.deepEqual(priorityPositions(words,corpus,chinese,2),[0,4]);
 assert.deepEqual(priorityPositions(words,corpus,chinese,3),[0,4,6]);
 assert.deepEqual(priorityPositions(words,corpus,chinese,30),[0,4,5,6],'only unique attested senses and exact Mandarin words qualify');
}
if(process.argv.includes('--check-offline')){
 const bundled=JSON.parse(zlib.gunzipSync(fs.readFileSync(0)));
 const classes=vm.runInContext('WordClasses',compact),parents=new Map(),totals=new Map();
 function walk(nodes,parent){for(const node of nodes){parents.set(node.id,parent);walk(node.children||[],node.id);}}
 walk(classes.tree,null);
 assert.equal(bundled.words.length,compact.data.words.length);
 assert.equal(JSON.stringify(bundled.wordAliases),JSON.stringify(compact.data.wordAliases));
 assert.equal(JSON.stringify(bundled.sourceFilters),JSON.stringify([...new Set(compact.data.words.flatMap(compact.wordSources))]));
 bundled.words.forEach(({_classIds,...actual},i)=>{
  const word=compact.data.words[i],ids=classes.ids(word);
  const expected={...word,_search:{...word._search,englishWords:[...compact.englishWordSet(word._search)]}};
  assert.equal(JSON.stringify(actual),JSON.stringify(expected),word.id+' expanded search record');
  assert.equal(JSON.stringify(_classIds),JSON.stringify(ids),word.id+' class IDs');
  const ancestors=new Set();
  for(const id of ids)for(let key=id;key;key=parents.get(key))ancestors.add(key);
  for(const key of ancestors)totals.set(key,(totals.get(key)||0)+1);
 });
 assert.deepEqual(bundled.classCounts,Object.fromEntries(totals));
 console.log('PASS: every expanded reader search value, reviewed card, lexical ID, POS ID, class count and source filter agrees with the packed website index');
}
// A basic noun and its compound have separate entries. Their shared source
// attestation stays intact, while each display/search view uses its own reading.
const husks=['stedt-rn-288782','stedt-rn-288782--form-2'].map(id=>fullWords.find(w=>w.id===id));
assert(husks.every(Boolean),'both reviewed husk forms remain independently addressable');
const huskReadings=['kʰo⁵⁵tsʰo⁵⁵','pʰɨe⁵⁵tʰa⁵⁵kʰo⁵⁵tsʰo⁵⁵'];
const huskSource=husks[0].attestations.find(a=>a.id==='stedt-rn-288782');
assert(huskSource.term.includes('~'),'original alternative separator retained');
for(const [i,husk]of husks.entries()){
 assert.equal(JSON.stringify(husk.attestations.find(a=>a.id===huskSource.id)),JSON.stringify(huskSource),'both views preserve the complete original attestation');
 assert(husk.lexicalRelatedIds.includes(husks[1-i].id),'related lexical forms link to one another');
 const ipa=Array.from(baseline.wordIPA(husk));
 assert(ipa.includes(huskReadings[i]),'entry displays its assigned husk reading');
 assert(!ipa.includes(huskReadings[1-i]),'entry excludes the other lexical form from its IPA');
}
for(const mode of ['accent','ye']){
 for(const c of [baseline,fast,compact]){c.mode=mode;vm.runInContext('spellingDisplay=mode;',c);}
 for(const [i,husk]of husks.entries()){
  const huskCore=core.words.find(w=>w.id===husk.id),huskCompact=compact.data.words.find(w=>w.id===husk.id);
  const pairs=baseline.pairedNotationForms(husk);
  if(pairs)assert(pairs.every(p=>!p.ipa.includes(huskReadings[1-i])),'spelling/IPA pairs stay within this lexical form');
  assert.equal(baseline.notationCells(husk),fast.notationCells(huskCore),'lazy and complete husk displays agree');
  assert.equal(baseline.notationCells(husk),compact.notationCells(huskCompact),'packed and complete husk displays agree');
  assert(!baseline.notationCells(husk).includes('~'),'unsplit source alternatives stay in provenance');
 }
}
assert.equal(baseline.pairedNotationForms({_ipa:['a⁵⁵','pa⁵⁵'],_display:{ye:[{text:'ax'},{text:'bax'}]}}),null,'do not pair by array order without source links');
assert.equal(core.words.length,fullWords.length);
let assertions=0;
const equal=(a,b,label)=>{assert.equal(JSON.stringify(a),JSON.stringify(b),label);assertions++;};
for(let i=0;i<fullWords.length;i++){
 const a=fullWords[i],b=core.words[i];equal(a.id,b.id,'record order');
 const c=compact.data.words[i];equal(c.id,a.id,'compact record order');
 const {_reader,_entryNotes,_translations,...entry}=read('entries/'+a.id);
 equal(entry,a,a.id+' standalone entry preserves every source field');
 equal(baseline.editorialNotesHTML(a),compact.wordEntryNotesHTML({...c,...entry,_entryNotes}),a.id+' standalone entry preserves all annotations');
 for(const [zh,en]of Object.entries(_translations)){
  baseline.translationKey=zh;equal(vm.runInContext('UI_TRANSLATIONS[translationKey]',baseline),en,a.id+' annotation English translation');
 }
 for(const key of ['forms','toneForms','chinese','english'])equal([...new Set(b._search[key])].sort(),[...new Set(c._search[key])].sort(),a.id+' compact search '+key);
 equal([...b._search.englishWords].sort(),[...compact.englishWordSet(compact.indexedWord(c))].sort(),a.id+' compact English tokens');
 equal(b._search.hasGlottal,c._search.hasGlottal,a.id+' compact glottal search');
 compact.posWord=c;
 equal(baseline.wordIPA(a),fast.wordIPA(b),a.id+' IPA');
 equal(baseline.modernChineseLoanInfo(a),fast.modernChineseLoanInfo(b),a.id+' loan scope');
 baseline.posWord=a;fast.posWord=b;
 equal(vm.runInContext('WordClasses.ids(posWord)',baseline),vm.runInContext('WordClasses.ids(posWord)',compact),a.id+' compact POS');
 equal(vm.runInContext('WordClasses.provenance(posWord)',baseline),vm.runInContext('WordClasses.provenance(posWord)',compact),a.id+' compact POS provenance');
 equal(vm.runInContext('WordClasses.ids(posWord)',baseline),vm.runInContext('WordClasses.ids(posWord)',fast),a.id+' POS');
 equal(vm.runInContext('WordClasses.provenance(posWord)',baseline),vm.runInContext('WordClasses.provenance(posWord)',fast),a.id+' POS provenance');
 equal(baseline.wordSemanticCategories(a),fast.wordSemanticCategories(b),a.id+' semantics');
 for(const mode of ['accent',baseline.isSouthernWord(a)?'poj':'ye']){
  for(const c of [baseline,fast,compact]){c.mode=mode;vm.runInContext('spellingDisplay=mode;southernDisplay=mode;',c);}
  equal(baseline.notationHead(a),fast.notationHead(b),a.id+' '+mode);
  equal(baseline.wordCardNotation(a),fast.wordCardNotation(b),a.id+' '+mode+' loan shading and paired forms');
  equal(baseline.wordTable([a]),compact.wordTable([c]),a.id+' '+mode+' compact card, loan shading and POS');
  equal(baseline.notationCells(a),fast.notationCells(b),a.id+' '+mode+' alternative loan shading');
 }
}
const searches=[['水',''],['water','en'],["'",'tujia'],['’','tujia'],['ce','tujia'],['here','en'],['there','en'],['否定','zh'],['ıi','tujia'],['lò',''],['lǒ','tujia'],['lo\u0301','tujia'],['','']];
for(const [q,searchLanguage]of searches)for(const exact of [false,true])for(const hideWholeLoans of [false,true]){
 for(const c of [baseline,fast,compact]){c.patch={q,searchLanguage,exact,hideWholeLoans};vm.runInContext('state={...DEFAULT_STATE,...patch}',c);}
 equal(baseline.data.words.filter(baseline.wordMatches).map(w=>w.id),fast.data.words.filter(fast.wordMatches).map(w=>w.id),'search '+JSON.stringify({q,searchLanguage,exact,hideWholeLoans}));
 equal(baseline.data.words.filter(baseline.wordMatches).map(w=>w.id),compact.data.words.filter(compact.wordMatches).map(w=>w.id),'compact search '+JSON.stringify({q,searchLanguage,exact,hideWholeLoans}));
}
for(const q of ['lò','lǒ','ló','lo\u0300','mòba']){
 for(const c of [baseline,fast,compact]){c.query=q;vm.runInContext("state={...DEFAULT_STATE,q:query}",c);}
 equal(baseline.rankedWords(baseline.data.words).map(w=>w.id),fast.rankedWords(fast.data.words).map(w=>w.id),'prepared tone ranking '+q);
 equal(baseline.rankedWords(baseline.data.words).map(w=>w.id),compact.rankedWords(compact.data.words).map(w=>w.id),'compact tone ranking '+q);
}
for(const [q,preferred,other] of [['lò','w1421','w1419'],['ló','w1419','w1420'],['lǒ','w1420','w1419']]){
 for(const c of [baseline,fast,compact]){
  c.query=q;vm.runInContext("state={...DEFAULT_STATE,q:query}",c);
  const ids=c.rankedWords(c.data.words).map(w=>w.id);
  assert(ids.includes(preferred)&&ids.includes(other)&&ids.indexOf(preferred)<ids.indexOf(other),q+' ranks the matching tone first');
 }
}
for(const pos of ['lexical','noun','verb','verb.transitive','pronoun','function','particle','morphology','affix.suffix','other']){
 for(const c of [baseline,fast,compact]){c.pos=pos;vm.runInContext('state={...DEFAULT_STATE,pos}',c);}
 equal(baseline.data.words.filter(baseline.wordMatches).map(w=>w.id),fast.data.words.filter(fast.wordMatches).map(w=>w.id),'POS '+pos);
 equal(baseline.data.words.filter(baseline.wordMatches).map(w=>w.id),compact.data.words.filter(compact.wordMatches).map(w=>w.id),'compact POS '+pos);
}
if(process.env.PREPARED_REFERENCE){
 const reference=JSON.parse(fs.readFileSync(process.env.PREPARED_REFERENCE));
 equal(fullWords,reference.words.map(({_search,_semantic,...w})=>w),'all evidence retained');
 for(const s of [...reference.sources,...(reference.sourceVariants||[])]){
  const mini=[...core.sources,...(core.sourceVariants||[])].find(x=>x.id===s.id);
  equal(mini._textChunk?read(mini._textChunk).text:mini.text,s.text||'',s.id+' full text');
 }
}
console.log('PASS: '+assertions+' checks; '+fullWords.length+' words; every IPA, spelling, loan marker and semantic label; '+(searches.length*4)+' query/filter combinations and 10 POS groups.');

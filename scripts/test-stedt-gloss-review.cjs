// Review projections, source preservation, exact aliases and form-specific names.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const read=name=>fs.existsSync(path.join(root,name))?fs.readFileSync(path.join(root,name),'utf8'):zlib.gunzipSync(fs.readFileSync(path.join(root,name+'.gz'))).toString();
const c=vm.createContext({console,URLSearchParams,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}},fetch:async name=>({ok:true,json:async()=>JSON.parse(read(name))})});
for(const f of ['ipa-normalize.js','notation-profiles.js','notation-ui.js','southern-notation.js','yubao.js','semantic-categories.js','word-merge-groups.js','lexical-form-reviews.js','word-merge.js','spelling-boundaries.js','lexical-reviews.js','word-classes.js','editorial-notes.js','ui-translations.js'])vm.runInContext(read(f),c,{filename:f});
const app=read('app.js');vm.runInContext(app.slice(0,app.indexOf('document.addEventListener(')),c);
const batch=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/stedt-loan-gloss-review-2026-10-23.json'),'utf8'));
const plain=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 const data=JSON.parse(read('data.json'));Object.assign(data,JSON.parse(read('dictionary.json')));
 await c.loadYubao(data);c.normalizeIPAData(data);c.removeExcludedSource(data);
 const evidence=new Map(data.words.flatMap(w=>w.attestations||[]).map(a=>[a.id,JSON.stringify(a)]));
 c.data=data;vm.runInContext('D=data;S=Object.fromEntries(D.sources.map(s=>[s.id,s]));',c);
 c.mergeDictionaryWords(data);c.initializeSpellingBoundaries(data);
 const by=new Map(data.words.map(w=>[w.id,w]));
 const splitEntries=new Map();
 for(const w of data.words)for(const id of Object.keys(w.attestationReadings||{})){
  if(!splitEntries.has(id))splitEntries.set(id,[]);
  splitEntries.get(id).push(w);
 }
 const brightId='stedt-rn-289301';
 const nativeBright=by.get(brightId+'--form-2');
 assert(nativeBright,'native bright reading is a separate entry');
 const categoryBaseline=plain(data.words),categoryById=new Map(categoryBaseline.map(w=>[w.id,w]));
 for(const d of batch.decisions){const w=categoryById.get(d.id);if(!w)continue;w.zh=d.beforeZh;if(w.lexicalGlossReview)delete w.lexicalGlossReview.semanticGloss;}
 c.initializeSemanticCategories(categoryBaseline);
 const categories=new Map(categoryBaseline.map(w=>[w.id,JSON.stringify(c.wordSemanticCategories(w))]));
 c.initializeSemanticCategories(data.words);
 for(const w of data.words)assert.equal(JSON.stringify(c.wordSemanticCategories(w)),categories.get(w.id),w.id+' topic filtering survives the new headword');
 const score=(w,q,language='zh')=>{c.fixture=w;c.query=q;c.language=language;vm.runInContext('state.q=query;state.searchLanguage=language;state.exact=true;',c);return c.wordSearchScore(w);};
 let aliases=0,forms=0;
 for(const d of batch.decisions){
  const w=by.get(data.wordAliases[d.id]||d.id),r=d.review;assert(w,d.id);
  // Homophones with the same spelling and IPA share one entry; the reviewed glosses stay among its senses.
  const merged=w.id!==d.id||(w.mergedWordIds||[]).length>1;
  const has=(whole,part,language)=>{const all=c.dictionaryGlosses([whole],language);return c.dictionaryGlosses([part],language).every(g=>all.includes(g));};
  if(merged){assert(has(w.zh,r.zh,'zh'),d.id+' display Chinese');assert(has(w.en,r.en,'en'),d.id+' display English');}
  else{assert.equal(w.zh,r.zh,d.id+' display Chinese');assert.equal(w.en,r.en,d.id+' display English');}
  const actualIPA=Array.from(c.wordIPA(w));
  const expectedIPA=d.originalIPA.map(ipa=>{
   const witness=w.attestations?.find(a=>a.id===d.id);
   if(witness?.source==='stedt-cb523fc3dc'&&witness.dialect==='南部'&&/h̄|ẖ|ẖ/u.test(ipa)){
    const display=ipa.normalize('NFC').replace(/h̄|ẖ/gu,'ħ');
    assert.equal(witness.originalTerm,ipa,d.id+' original source transcription');
    assert.equal(witness.term,display,d.id+' normalized southern attestation');
    assert(w.notations.ipa.some(n=>n.text===display&&n.originalTexts?.includes(ipa)),d.id+' linked original IPA');
    return display;
   }
   const canonical=c.normalizeIPA(ipa),brassett=c.normalizeIPA(ipa,{brassett:true});
   return w.notations?.brassett?.length&&actualIPA.includes(brassett)?brassett:canonical;
  });
  const entries=splitEntries.get(d.id);
  if(entries){
   assert(entries.includes(w),d.id+' original entry points to a reviewed reading');
   for(const ipa of expectedIPA){
    const owners=entries.filter(entry=>c.wordIPA(entry).includes(ipa));
    assert.equal(owners.length,1,d.id+' canonical IPA retained in exactly one split entry: '+ipa);
    assert(owners[0].attestationReadings[d.id].some(term=>c.normalizeIPA(term)===ipa),d.id+' source reading assigned to the correct entry');
   }
  }else if(merged)assert(expectedIPA.every(ipa=>actualIPA.includes(ipa)),d.id+' canonical IPA and original tone values');else assert.deepEqual(actualIPA,expectedIPA,d.id+' canonical IPA and original tone values');
  if(d.id===brightId){
   assert.equal(c.modernChineseLoanBadge(nativeBright),'',d.id+' no inherited loan badge');
   assert.equal(c.formHeadwordHTML(nativeBright,expectedIPA[1]),'',d.id+' no inherited Chinese form name');
   assert.equal(score(nativeBright,'光明'),0,d.id+' no inherited Chinese alias');
  }
  // Loan scope is judged by form, so absorbing a same-form homophone can widen it.
  if(d.id==='stedt-rn-288498'){
   assert.equal(c.modernChineseLoanInfo(w).scope,'whole','only sirjief has the 時節 loan note');
   assert.equal(c.modernChineseLoanInfo(by.get(d.id+'--form-2')).scope,'','sirgaf remains unmarked');
  }else if(!merged)assert.equal(c.modernChineseLoanInfo(w).scope,d.originalLoanScope,d.id+' borrowing scope');
  for(const alias of r.zhAliases){
   const namedForms=(r.formHeadwords||[]).filter(form=>form.zh===alias);
   for(const entry of entries||[w]){
    const ownsAlias=!entries||!namedForms.length||namedForms.some(form=>c.wordIPA(entry).includes(form.ipa));
    if(ownsAlias){assert.equal(score(entry,alias),100,d.id+' exact Chinese alias '+alias);aliases++;}
    else assert.equal(score(entry,alias),0,d.id+' unrelated reading lacks alias '+alias);
   }
  }
  for(const mode of Object.keys(d.originalSpellings)){
   c.mode=mode;vm.runInContext('spellingDisplay=mode;southernDisplay=mode;',c);
   const expected=d.id==='stedt-rn-375184'?{accent:['cēlǔnzǐ'],ye:['cexlunrzir']}[mode]:d.originalSpellings[mode].map(v=>v.text);
   const actual=Array.from(c.completeSpellings(w),v=>v.text);
   if(entries){
    for(const form of d.originalSpellings[mode]){
     const owners=entries.filter(entry=>form.ipaForms.some(ipa=>c.wordIPA(entry).includes(ipa)));
     assert(owners.length&&owners.every(entry=>Array.from(c.completeSpellings(entry),v=>v.text).includes(form.text)),d.id+' '+mode+' spelling on its own reading: '+form.text);
    }
   }else if(merged)assert(expected.every(text=>actual.includes(text)),d.id+' '+mode+' spelling');else assert.deepEqual(actual,expected,d.id+' '+mode+' spelling');
  }
  for(const form of r.formHeadwords||[]){
   const owner=entries?.find(entry=>c.wordIPA(entry).includes(form.ipa))||w;
   assert(c.formHeadwordHTML(owner,form.ipa).includes('〔'+form.zh+'〕'),d.id+' named IPA');forms++;
   for(const entry of entries||[w])for(const ipa of c.wordIPA(entry)){
    if(!r.formHeadwords.some(f=>c.loanIPAForms(f.ipa)[0]===c.loanIPAForms(ipa)[0]))assert.equal(c.formHeadwordHTML(entry,ipa),'',d.id+' other form has no inherited Chinese name');
   }
  }
  for(const a of w.attestations||[])assert.equal(JSON.stringify(a),evidence.get(a.id),d.id+' original attestation '+a.id);
 }
 for(const [id,zh] of [['stedt-rn-288670','县长'],['stedt-rn-289611','县长'],['stedt-rn-288671','书记（文书；办事员）'],['stedt-rn-289612','书记（文书；办事员）']])assert.equal(by.get(id).zh,zh);
 for(const id of ['stedt-rn-288670','stedt-rn-289611'])assert.equal(score(by.get(id),'县官'),0,'superseded official title is not an active sense');
 for(const [ids,old] of [[['stedt-rn-288511','stedt-rn-289452','stedt-rn-384788'],'January'],[['stedt-rn-288521','stedt-rn-289462'],'November'],[['stedt-rn-288522','stedt-rn-289463'],'December']])for(const id of ids){
  const w=by.get(id);assert(w.en.includes('lunar month'));assert.equal(score(w,old,'en'),0,id+' excludes Gregorian sense');assert(w.attestations.some(a=>a.en===old),id+' original English retained');
 }
 for(const [id,name,ipa] of [['stedt-rn-288932','优点','jiu⁵⁵tiã⁵⁵'],['stedt-rn-289301','光明','kuã⁵⁵mĩ²¹']]){
  const w=splitEntries.get(id)?.find(entry=>c.wordIPA(entry).includes(ipa))||by.get(data.wordAliases[id]||id);assert(c.notationCells(w).includes('〔'+name+'〕'),id+' '+JSON.stringify({ipa:c.wordIPA(w),head:w.formHeadwords,notation:c.notationCells(w)}));const card=c.wordCardNotation(w);
  assert.equal((card.match(/class="ipa-reading"/g)||[]).length,1);
  assert.equal(card.includes('〔'+name+'〕'),card.includes('/'+ipa+'/'),id+' only label the displayed pronunciation');assert(c.formHeadwordHTML(w,ipa));
 }
 for(const item of batch.retained){
  const w=by.get(data.wordAliases[item.id]||item.id);
  assert(w,item.id+' retained entry');
  if(w.id===item.id)assert.equal(w.zh,item.zh,item.id+' pending or retained meaning');
  else for(const gloss of c.dictionaryGlosses([item.zh],'zh'))assert(c.dictionaryGlosses([w.zh],'zh').includes(gloss),item.id+' retained sense: '+gloss);
 }
 assert.equal(c.modernChineseLoanBadge(by.get('w1612')),'','little-finger comparison is not a modern loan');
 for(const id of ['w4124','yubao-60757-v-2317'])assert.equal(c.modernChineseLoanBadge(by.get(id)),'',id+' early 官 remains separate');
 for(const w of data.words)for(const a of w.attestations||[])assert.equal(JSON.stringify(a),evidence.get(a.id),a.id+' all source records preserved');
 const coreFile=path.join(root,'prepared/core.json.gz');
 if(fs.existsSync(coreFile)){
  // New cross-source merges can make a reviewed ID an alias. Compare the
  // prepared index with its complete canonical entry in that case too.
  const prepared=JSON.parse(zlib.gunzipSync(fs.readFileSync(coreFile)));
  const core=new Map(prepared.words.map(w=>[w.id,w]));
  for(const d of batch.decisions){
   const primary=prepared.wordAliases[d.id]||d.id;
   for(const id of splitEntries.get(d.id)?.map(entry=>entry.id)||[primary]){
    const mini=core.get(id);
    assert(mini,d.id+' prepared canonical entry '+id);
    const full=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared/entries',id+'.json.gz'))));
    assert.equal(mini.zh,full.zh,d.id+' prepared title');
    for(const alias of d.review.zhAliases){
     const namedForms=(d.review.formHeadwords||[]).filter(form=>form.zh===alias);
     if(id===primary&&!splitEntries.has(d.id)||!namedForms.length||namedForms.some(form=>c.wordIPA(full).includes(form.ipa))){
      assert.equal(score(mini,alias),100,id+' prepared exact alias '+alias);
     }else assert.equal(score(mini,alias),0,id+' prepared reading lacks unrelated alias '+alias);
    }
    c.mode='accent';vm.runInContext('spellingDisplay=mode;southernDisplay=mode;',c);
    assert.equal(c.wordCardNotation(mini),c.wordCardNotation(full),d.id+' prepared form-name display');
   }
  }
 }
 console.log('PASS: '+batch.decisions.length+' entry updates, '+aliases+' exact Chinese aliases, '+forms+' named IPA forms; source evidence, phonology, loan masks, native alternatives and lunar/official senses.');
})().catch(e=>{console.error(e);process.exit(1)});

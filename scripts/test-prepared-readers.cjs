// Compare catalogue summaries and individually loaded texts with the published corpus.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const read=name=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',name+'.json.gz'))));
const full=read('corpus').corpus,index=read('corpus-index').corpus,search=read('corpus-search').texts;
const ctx=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){}}});
for(const name of ['ui-translations.js','content-translations.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const translations=vm.runInContext('UI_TRANSLATIONS',ctx);
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf("window.addEventListener('popstate'")),ctx);
const normalizeSearch=vm.runInContext('searchNormalize',ctx);
assert.equal(index.length,full.length);
for(let i=0;i<full.length;i++){
 const a=full[i],b=index[i];assert.equal(b.id,a.id);
 assert.deepEqual(read('corpus-entries/'+a.id),a,a.id+' original text, metadata, audio and glosses');
 assert.equal(b._corpusEntry,a.id);assert.equal(b.text,'');assert(!b.blocks);
 for(const [key,value]of Object.entries(b))if(!key.startsWith('_')&&key!=='text')assert.deepEqual(value,a[key],a.id+' '+key);
 const haystack=c=>[c.title,c._titleEnglish??translations[c.title]??'',c._searchText??c.text,...(c.locations||[]),...(c.people||[])].join(' ');
 assert.equal(normalizeSearch(haystack(a)),normalizeSearch(haystack({...b,_searchText:search[b.id]})),a.id+' complete Chinese, English, IPA and location search text');
}
assert(fs.statSync(path.join(root,'prepared/corpus-index.json.gz')).size<fs.statSync(path.join(root,'prepared/corpus.json.gz')).size/4,'the catalogue does not carry all transcripts');
console.log('PASS: '+full.length+' corpus summaries, all standalone source records, complete search text and English title aliases.');

// Validate every canonical entry against the same live reverse index used by
// the sidebar, including entries merged from original historical witnesses.
const core=read('core');
ctx.historyData=read('history');
vm.runInContext('D=historyData;R=Object.fromEntries(D.reconstructions.map(r=>[r.id,r]));',ctx);
for(const name of ['history-data.js','pnt-data.js','history-word-links.js','history-page.js']){
 vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:name});
}
let linked=0,pntOnly=0,st=0;
for(const word of core.words){
 const expected=ctx.window.HistoryPage.wordHistoryContext(word);
 const actual=read('entries/'+word.id)._reader.history;
 assert.deepEqual(actual,JSON.parse(JSON.stringify(expected)),word.id+' standalone history matches the sidebar model');
 if(expected){linked++;if(!expected.pbzRec)pntOnly++;if(expected.stRows?.length)st++;}
}
assert(linked>100&&pntOnly>0&&st>0,'linked PBz, standalone PNT and Sino-Tibetan comparisons checked');
const blood=read('entries/yubao-60757-v-2081')._reader.history;
assert(blood?.hits.some(hit=>hit.id==='pbz-all-199'),'merged blood entry retains PBz comparison');
assert(blood.rows.some(row=>row.words.some(w=>w.id==='yubao-60757-v-2081')),'comparison keeps canonical merged dictionary link');
console.log('PASS: all '+core.words.length+' standalone history models; '+linked+' linked ('+pntOnly+' PNT-only; '+st+' Sino-Tibetan).');

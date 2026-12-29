'use strict';
// Prepared search records are ready to use; original evidence stays in lazy chunks.
const fastChunks=new Map();
const preparedVersion=document.querySelector('meta[name="prepared-data-version"]')?.content||'';
function fastChunk(name){
 if(!fastChunks.has(name)){
  const url='prepared/'+name+'.json.gz'+(preparedVersion?'?v='+encodeURIComponent(preparedVersion):'');
  const request=typeof SiteRequest==='undefined'?fetch(url).then(preparedJSON):SiteRequest.read(url,preparedJSON,{timeoutMs:['words-index','word-search'].includes(name)?45000:20000});
  fastChunks.set(name,request.catch(e=>{fastChunks.delete(name);throw e;}));
 }
 return fastChunks.get(name);
}
// Only the web edition streams the two search indexes. The offline edition
// has a single native-readable index and can open it without a network request.
const wordBatches=(()=>{
 let positions=null,failed=false,frame=0;
 const received={first:0,rest:0};
 const manifest=()=>document.documentElement?.dataset?.edition!=='offline'&&D?._wordBatches;
 const complete=()=>D.words.length===D._counts.words;
 function percent(){
  const {first,rest}=manifest();
  return Math.floor(100*(received.first+received.rest)/(first.bytes+rest.bytes));
 }
 function paint(){
  const el=document.getElementById('word-load');if(!el)return;
  if(complete()){el.remove();return;}
  const value=percent();
  const bar=el.querySelector('progress'),label=el.querySelector('[data-word-percent]').firstChild;
  const ready=el.querySelector('[data-word-ready]').firstChild,count=D.words.length.toLocaleString();
  if(bar.value!==value)bar.value=value;
  if(label.data!==value+'%')label.data=value+'%';
  if(ready.data!==count)ready.data=count;
  el.querySelector('[data-word-failure]').hidden=!failed;
 }
 function progress(tier,bytes){
  received[tier]=Math.min(bytes,manifest()[tier].bytes);
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});
 }
 function status(){
  if(!manifest()||complete())return '';
  const value=percent();
  return `<div id="word-load" class="word-load"><label><span>词典下载</span> <span data-word-percent>${value}%</span> <progress max="100" value="${value}"></progress></label><span role="status"><span>可查词条</span> <span data-word-ready>${D.words.length.toLocaleString()}</span> / ${D._counts.words.toLocaleString()}</span><span data-word-failure${failed?'':' hidden'}><span>剩余词条未能载入。</span> <button type="button" data-retry-words>重试</button></span></div>`;
 }
 // Give input and paints a turn during both decoding and alias indexing.
 // Check the clock per block, without allocating a promise for every row.
 async function inSlices(count,visit){
  let start=performance.now();
  for(let i=0;i<count;i++){
   visit(i);
   if((i+1)%64===0&&performance.now()-start>=12){
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    start=performance.now();
   }
  }
 }
 async function load(tier,modules){
  const batch=manifest()[tier];
  failed=false;progress(tier,0);
  try{
   const request=SiteRequest.read('prepared/'+batch.file+'.json.gz',response=>{
    progress(tier,0);
    return preparedJSON(response,bytes=>progress(tier,bytes));
   },{timeoutMs:45000});
   const sounds=tier==='rest'&&Homophones.prepareSearch(inSlices);
   const [payload]=await Promise.all([request,modules,sounds]);
   const {count,wordAt}=WordIndex.decoder(payload);
   const {wordAliases}=payload;
   if(count!==batch.count||!wordAliases)throw Error('Invalid word batch '+tier);
   // Stage everything privately. While this task yields, other routes and
   // detail requests must still see the previous complete set of IDs.
   const words=new Array(count),lookup=Object.assign(Object.create(null),W);
   await inSlices(count,i=>{
    const word=wordAt(i);
    if(!word.id||lookup[word.id])throw Error('Duplicate or missing word ID');
    words[i]=lookup[word.id]=word;
   });
   const aliases={...D.wordAliases},names=Object.keys(wordAliases);
   await inSlices(names.length,i=>{
    const name=names[i],id=wordAliases[name];
    if(lookup[name]||W[id]||lookup[id]?.id!==id)throw Error('Invalid word alias '+name);
    aliases[name]=id;lookup[name]=lookup[id];
   });
   if(tier==='first'){
    const slots=payload.positions,total=D._counts.words;
    if(!Array.isArray(slots)||slots.length!==count||slots.some((n,i)=>!Number.isInteger(n)||n<0||n>=total||(i&&n<=slots[i-1]))||
       count+manifest().rest.count!==total)throw Error('Invalid dictionary positions');
    positions=slots;D.words=words;
    D._classCounts=payload.classCounts;D._wordSourceFilters=payload.sourceFilters;
   }else{
    // Restore the original order, retaining hydrated priority word objects.
    const first=D.words;let a=0,b=0;
    D.words=Array.from({length:D._counts.words},(_,i)=>positions[a]===i?first[a++]:words[b++]);
   }
   W=lookup;D.wordAliases=aliases;
   progress(tier,batch.bytes);
  }catch(error){
   failed=tier==='rest';progress(tier,0);throw error;
  }
 }
 return {load,status,get enabled(){return !!manifest();},get partial(){return !!manifest()&&!complete();},get failed(){return failed;}};
})();
document.addEventListener('click',event=>{
 if(event.target.closest('[data-retry-words]'))SitePages.completeWords().catch(()=>{});
});
let fullTextReady=false,fullTextPromise=null,sourceSearchFailed=false;
async function loadSourceText(source){
 if(!source?._textChunk)return;
 const record=await fastChunk(source._textChunk);source.text=record.text;
 delete source._textChunk;delete source._textUnavailable;
}
function loadAllSourceTexts(){
 if(fullTextReady)return Promise.resolve();
 if(!fullTextPromise){
  const sources=[...D.sources,...(D.sourceVariants||[])];let next=0;
  fullTextPromise=Promise.all(Array.from({length:Math.min(6,sources.length)},async()=>{while(next<sources.length)await loadSourceText(sources[next++]);})).then(()=>{fullTextReady=true;}).catch(e=>{fullTextPromise=null;throw e;});
 }
 return fullTextPromise;
}
async function loadWordEvidence(word){
 if(word._chunk===undefined)return word;
 const inBatch=word._entry===undefined||document.documentElement?.dataset?.edition==='offline';
 const name=inBatch?'words-'+word._chunk:'entries/'+word._entry;
 const payload=await fastChunk(name),original=inBatch?(Array.isArray(payload)?payload.find(w=>w.id===word.id):null):payload;
 if(original?.id!==word.id||!Array.isArray(original.attestations)){fastChunks.delete(name);throw Error('Invalid word '+word.id);}
 Object.assign(UI_TRANSLATIONS,original._translations||{});
 // Keep object identity so history, dialect filters and WeakMap caches remain valid.
 const {_reader,...evidence}=original;
 Object.assign(word,evidence);delete word._chunk;delete word._entry;invalidateWordResults();return word;
}
async function loadAllWordEvidence(words){
 if(!words){
  if(window.SitePages)await SitePages.completeWords();
  words=D.words;
 }
 if(window.SitePages)await SitePages.group('dictionary');
 const chunks=[...new Set(words.filter(w=>w._chunk!==undefined).map(w=>w._chunk))];
 for(const n of chunks){
  const name='words-'+n,rows=await fastChunk(name);
  const valid=Array.isArray(rows)&&rows.every(w=>w?.id&&Array.isArray(w.attestations));
  const ids=new Set(valid?rows.map(w=>w.id):[]);
  if(!valid||words.some(w=>w._chunk===n&&!ids.has(w.id))){fastChunks.delete(name);throw Error('Invalid word batch '+n);}
  for(const original of rows){const word=W[original.id];if(word){Object.assign(word,original);delete word._chunk;delete word._entry;}}
  invalidateWordResults();
 }
}
async function loadWordEvidenceForExport(words){
 if(words.length<=1){
  if(words.length){await loadWordEvidence(words[0]);if(!Array.isArray(words[0]._entryNotes)&&window.SitePages)await SitePages.group('dictionary');}
  return;
 }
 await loadAllWordEvidence(words);
}
async function loadCorpusEvidence(c){
 if(!c?._corpusEntry)return c;
 const bundled=document.documentElement?.dataset?.edition==='offline';
 const name=bundled?'corpus':'corpus-entries/'+c._corpusEntry,payload=await fastChunk(name);
 const entry=bundled?payload.corpus.find(item=>item.id===c.id):payload;
 if(entry?.id!==c.id){fastChunks.delete(name);throw Error('Mismatched corpus '+c.id);}
 Object.assign(c,entry);delete c._corpusEntry;return c;
}
async function loadAllCorpusEvidence(){
 const payload=await fastChunk('corpus');
 for(const entry of payload.corpus){const c=C[entry.id];if(c){Object.assign(c,entry);delete c._corpusEntry;}}
}
let evidenceRequest=0;
async function openPreparedDetail(id){
 const token=++evidenceRequest,dialog=$('#detail'),wasOpen=dialog.open;
 currentDetail=id;currentOverlay=id;
 $('#detail-label').textContent=W[id]?'词汇条目':C[id]?'语料详情':(R[id]||/^(?:NT\d+|pbz-)/.test(id))?'历史比较':'文献详情';
 $('#detail-spelling-control').innerHTML='';
 $('#detail-entry-actions').replaceChildren();
 $('#detail-corpus-search').replaceChildren();
 $('#detail-body').innerHTML='<p role="status">正在载入条目…</p>';
 showDetailDialog(id);
 commitDetailNavigation(id,wasOpen);
 if(window.TujiaUI)TujiaUI.refresh();
 try{
  const ready=window.SitePages?SitePages.prepare(state,id):Promise.resolve();
  if(W[id]?._chunk!==undefined)await Promise.all([ready,loadWordEvidence(W[id])]);
  else {
   await ready;
   if(W[id]?._chunk!==undefined)await loadWordEvidence(W[id]);
   else if(C[id]?._corpusEntry)await loadCorpusEvidence(C[id]);
   else if(S[id]?._textChunk){
   try{await loadSourceText(S[id]);}catch{S[id]._textUnavailable=true;S[id]._skipTextOnce=true;}
   }
  }
  if(token===evidenceRequest)openDetail(id);
 }catch{if(token===evidenceRequest){$('#detail-body').innerHTML='<p role="status">条目未能载入，请重试。</p><button data-open="'+E(id)+'">重试</button>';if(window.TujiaUI)TujiaUI.refresh();}}
}
function refreshSourceResults(requested){
 if(viewHash()!==requested)return;
 const input=document.querySelector('#query'),draft=input?.value,focused=document.activeElement===input;
 const start=input?.selectionStart,end=input?.selectionEnd;
 render();
 const next=document.querySelector('#query');
 if(next&&draft!==undefined){next.value=draft;if(focused){next.focus();next.setSelectionRange(start,end);}}
}
function ensureSourceSearch(){
 if(fullTextReady||!state.q.trim()||state.view!=='sources')return false;
 const requested=viewHash();
 $('#main').innerHTML='<p role="status">正在检索文献全文…</p>';
 if(window.TujiaUI)TujiaUI.refresh();
 loadAllSourceTexts().then(()=>{if(viewHash()===requested)render();}).catch(()=>{if(viewHash()===requested){$('#main').innerHTML='<p role="status">文献全文未能载入。离线时可使用词汇检索。</p><button data-results="words">检索词汇 →</button>';if(window.TujiaUI)TujiaUI.refresh();}});
 return true;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-retry-source-search]')){sourceSearchFailed=false;render();}});
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-comparison-words]');if(!button)return;
 const id=button.dataset.comparisonWords;button.disabled=true;
 try{
  await Promise.all([SitePages.prepare({...DEFAULT_STATE,view:'words'}),SitePages.completeWords()]);
  if(currentDetail===id&&$('#detail').open){const top=$('#detail').scrollTop;openDetail(id);$('#detail').scrollTop=top;}
 }catch{button.disabled=false;button.textContent='相关词条未能载入，请重试。';window.TujiaUI?.refresh();}
});
// Handle both home screens, including input before the reader is ready.
function searchHome(e,form,view='home'){
 if(!form?.classList.contains('academy-search'))return false;
 e.preventDefault();
 const input=form.querySelector('#query'),q=input.value.trim();
 if(!q)input.focus();
 else if(window.fastReady)setView(view,false,{q});
 else location.hash=view+'?q='+encodeURIComponent(q);
 return true;
}
let startupAction=null;
function queueStartupSearch(e){
 e.preventDefault();e.stopImmediatePropagation();
 startupAction={type:'search',q:document.querySelector('#query')?.value||''};
}
document.addEventListener('submit',e=>{
 if(searchHome(e,e.target))return;
 if(!window.fastReady&&e.target.id==='search-form')queueStartupSearch(e);
},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.target.id!=='query'||e.isComposing)return;
 if(!searchHome(e,e.target.form)&&!window.fastReady)queueStartupSearch(e);
},true);
document.addEventListener('click',e=>{
 // Keep site search as the native submit action for mobile search keyboards.
 const button=e.target.closest('button[name=academy-scope][value=words]');
 if(button&&searchHome(e,button.form,button.value))return;
 if(window.fastReady)return;
 if(e.target.closest('#search-form button,[data-search-language]')){queueStartupSearch(e);return;}
 const b=e.target.closest('[data-view],[data-query],[data-grammar-dialect],[data-open]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();startupAction={type:'click',dataset:{...b.dataset}};
},true);
async function initializePreparedData(){
 try{
  const initial=document.getElementById('site-bootstrap-data');
  const data=typeof SitePages==='undefined'?await fastChunk('core'):initial?JSON.parse(initial.textContent):await fastChunk('home');D=data;
  S=Object.fromEntries([...(D.sourceVariants||[]),...D.sources].map(x=>[x.id,x]));
  W=Object.fromEntries(D.words.map(x=>[x.id,x]));
  for(const [old,id]of Object.entries(D.wordAliases||{}))W[old]=W[id];
  C=Object.fromEntries(D.corpus.map(x=>[x.id,x]));R=Object.fromEntries((D.reconstructions||[]).map(x=>[x.id,x]));
  if(typeof WordClasses!=='undefined')WordClasses.initialize(D.words);
  window.fastReady=true;
  const input=document.querySelector('#query'),draft=input?.value,focused=document.activeElement===input,start=input?.selectionStart,end=input?.selectionEnd;
  initializeNavigation();
  if(startupAction?.type==='search')setView('home',false,{q:startupAction.q});
  else if(startupAction?.type==='click'){
   const d=startupAction.dataset;
   if(d.view)setView(d.view);
   else if(d.query)setView('home',false,{q:d.query});
   else if(d.grammarDialect)setView('grammar',false,{grammarDialect:d.grammarDialect});
   else if(d.open)openDetail(d.open);
  }
  if(!startupAction&&state.view==='home'&&!state.q&&draft){const input=document.querySelector('#query');if(input){input.value=draft;if(focused){input.focus();input.setSelectionRange(start,end);}}}
  document.documentElement.dataset.readyMs=String(Math.round(performance.now()));
  const status=document.getElementById('startup-status');if(status)status.hidden=true;
 }catch(error){console.error(error);window.fastReady=false;const status=document.getElementById('startup-status');if(status)status.hidden=true;const notice=document.createElement('div');notice.innerHTML='<p role="status">资料未能载入，请检查网络后重试。</p><button>重试</button>';notice.querySelector('button').onclick=()=>{notice.remove();initializePreparedData()};$('#main').prepend(notice);window.TujiaUI?.refresh();}
}
function applyPreparedPart(name,payload){
 if(name==='words-index'||name==='word-search'){
  if(typeof WordIndex!=='undefined')payload=WordIndex.unpack(payload);
  D.words=payload.words;D.wordAliases=payload.wordAliases;
  D._classCounts=payload.classCounts;D._wordSourceFilters=payload.sourceFilters;
  W=Object.create(null);
  for(let i=0;i<D.words.length;i++){const word=D.words[i];W[word.id]=word;}
  for(const alias of Object.keys(D.wordAliases||{}))W[alias]=W[D.wordAliases[alias]];
 }else if(name==='catalogue'){
  for(const key of ['sources','sourceVariants','topics','folders'])D[key]=payload[key];
  S=Object.fromEntries([...(D.sourceVariants||[]),...D.sources].map(s=>[s.id,s]));
 }else if(name==='corpus'||name==='corpus-index'){D.corpus=payload.corpus;C=Object.fromEntries(D.corpus.map(c=>[c.id,c]));}
 else if(name==='corpus-readings'){for(const [id,ipa]of Object.entries(payload))if(C[id])C[id].ipa=ipa;}
 else if(name==='corpus-search'){for(const [id,text]of Object.entries(payload.texts))if(C[id])C[id]._searchText=text;}
 else if(name==='history'){D.reconstructions=payload.reconstructions;R=Object.fromEntries(D.reconstructions.map(r=>[r.id,r]));if(typeof HistoryPage!=='undefined')HistoryPage.ensureData();}
 else if(name==='notation-pairs'){D.notationPairs=payload;}
}

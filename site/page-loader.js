/* Load each reader tool when its route is opened; the home screen stays independent. */
'use strict';
window.SITE_HOME_HTML=(document.getElementById('site-home-content')||document.getElementById('main')).innerHTML;
const SitePages=(()=>{
 const definitions={
  inflate:{files:['vendor/pako_inflate.min.js']},
  keyboard:{files:['spelling-converter/rules.js','spelling-converter/engine.js','spelling-converter/ui.js'],css:['spelling-converter/ui.css']},
  notation:{files:['notation-profiles.js','ipa-normalize.js','notation-ui.js','southern-notation.js','yubao.js','notation-pairs.js'],css:['notation-pairs.css']},
  catalogue:{requires:['notation'],files:['research.js']},
  'grammar-base':{requires:['catalogue'],files:['brassett-grammar.js','grammar-data.js','grammar-dialects.js']},
  interface:{files:['ui-translations.js']},
  'corpus-en':{requires:['interface'],files:['content-translations.js']},
  'grammar-en':{requires:['interface'],files:['content-translations.js','grammar-reviewed-i18n.js']},
  'word-list':{requires:['notation'],files:['semantic-categories.js','word-classes.js','word-index.js','word-class-ui.js','homophone-groups.js','homophones.js','entry-pronunciations.js','word-entry.js']},
  'word-detail':{requires:['word-list'],files:[]},
  dictionary:{requires:['word-list'],files:['word-merge-groups.js','lexical-reviews.js','han-tujia-cross-source-groups.js','lexical-variant-groups.js', 'semantic-gloss-reviews.js','longshan-sense-groups.js','lexical-form-reviews.js','word-merge.js','editorial-notes.js','spelling-boundaries.js','ui-translations.js']},
  grammar:{requires:['grammar-base','notation'],files:['south-zhou-phonology.js','grammar-integrated.js','grammar-evidence.js','grammar-notation.js','grammar-reviewed-data.js','grammar-xiaren-data.js','grammar-glosses.js','grammar-reviewed.js','grammar-pages.js'],css:['grammar-integrated.css','grammar-reviewed.css']},
  corpus:{requires:['notation'],files:['longshan-texts.js','corpus-player.js','corpus-search.js']},
  history:{requires:['catalogue','notation'],files:['comparison-merge.js','history-data.js','pnt-data.js','history-word-links.js','history-page.js'],css:['history-page.css']}
 };
 const assets=JSON.parse(document.getElementById('site-assets')?.textContent||'{}');
 const packaged=document.documentElement?.dataset?.edition==='offline';
 // The generated asset is the feature marker, so old/packaged shells retain
 // their existing dependency graph without relying on new prepared records.
 const compactWords=!packaged&&!!assets['homophone-search.js'];
 if(compactWords){
  definitions['notation-display']={files:['ipa-normalize.js','notation-ui.js','southern-notation.js','yubao.js']};
  definitions.notation={requires:['notation-display'],files:['notation-profiles.js','notation-pairs.js'],css:['notation-pairs.css']};
  definitions['word-list']={requires:['notation-display'],files:['semantic-categories.js','word-classes.js','word-index.js','word-class-ui.js','homophone-search.js','homophones.js','entry-pronunciations.js','word-entry.js']};
  definitions['word-detail']={requires:['word-list','notation'],files:['homophone-groups.js']};
  definitions.dictionary.requires=['word-detail'];
 }
 if(!packaged)definitions.knowledge={files:['knowledge-map.js','knowledge.js'],css:['knowledge.css']};
 const localAssets=new Map();
 const reads=new Map(),loaded=new Set(),groups=new Map(),readyGroups=new Set(),data=new Map(),readyData=new Set();
 let requestSerial=0,waiting=false,deferred=null;
 const assetURL=name=>name+(assets[name]?'?v='+assets[name]:'');
 function readAsset(name){
  if(!reads.has(name))reads.set(name,SiteRequest.text(assetURL(name)).catch(error=>{reads.delete(name);throw error}));
  return reads.get(name);
 }
 function execute(name,source){
  if(loaded.has(name))return;
  const node=document.createElement(name.endsWith('.css')?'style':'script');node.dataset.siteAsset=name;
  if(node.tagName==='STYLE')node.textContent=source;
  else node.textContent=source+'\n//# sourceURL='+new URL(assetURL(name),location.href).href;
  let failure;
  const onError=event=>{failure=event.error||new Error(event.message)};
  window.addEventListener('error',onError);
  try{document.head.append(node);}finally{window.removeEventListener('error',onError);}
  if(failure){reads.delete(name);node.remove();failure.pageReload=true;throw failure;}
  loaded.add(name);
 }
 // The signed application serves these resources from its own origin. Loading
 // them as external scripts lets the WebView disallow inline JavaScript.
 function loadLocalAsset(name){
  if(!localAssets.has(name)){
   const node=document.createElement(name.endsWith('.css')?'link':'script');
   node.dataset.siteAsset=name;
   if(node.tagName==='LINK'){node.rel='stylesheet';node.href=assetURL(name);}
   else node.src=assetURL(name);
   const ready=new Promise((resolve,reject)=>{
    node.onload=resolve;
    node.onerror=()=>{node.remove();reject(new Error('Unable to load '+name));};
    document.head.append(node);
   });
   localAssets.set(name,ready.catch(error=>{localAssets.delete(name);throw error;}));
  }
  return localAssets.get(name);
 }
 function group(name){
  if(!groups.has(name))groups.set(name,(async()=>{
   const definition=definitions[name];
   const dependencies=Promise.all((definition.requires||[]).map(group));
   const names=[...(definition.css||[]),...definition.files];
   if(packaged){
    await dependencies;
    for(const asset of names)await loadLocalAsset(asset);
   }else{
    // Fetch in parallel; execute in dependency order. A slow request must
    // not delay the start of the other independent resource downloads.
    const [sources]=await Promise.all([Promise.all(names.map(readAsset)),dependencies]);
    names.forEach((name,i)=>execute(name,sources[i]));
   }
   readyGroups.add(name);
  })().catch(error=>{groups.delete(name);throw error}));
  return groups.get(name);
 }
 function part(name){
  if(!data.has(name)){
   let request;
   if(name==='word-search-first')request=wordBatches.load('first',group('word-list'));
   else if(name==='word-search'&&wordBatches.enabled)request=part('word-search-first').then(()=>wordBatches.load('rest'));
   else{
    const dependency={'word-search':'word-list','corpus-index':'corpus','corpus-search':'corpus',history:'history'}[name];
    request=Promise.all([fastChunk(name),dependency?group(dependency):null,['corpus-search','corpus-readings'].includes(name)?part('corpus-index'):null])
     .then(([payload])=>applyPreparedPart(name,payload));
   }
   data.set(name,request.then(()=>{
    readyData.add(name);
    if(name==='word-search'&&wordBatches.enabled)refreshWordResults();
   }).catch(error=>{data.delete(name);fastChunks.delete(name);throw error;}));
  }
  return data.get(name);
 }
 const completeWords=()=>part('word-search');

 function needs(next,id,language=window.TujiaUI?.language||'zh'){
  const modules=new Set(),parts=new Set();
  const add=view=>{
   if(view==='keyboard')modules.add('keyboard');
   if(view==='words'){
    modules.add('word-list');
    if(next.senses&&compactWords)modules.add('word-detail');
    const lookup=next.view==='words'||(next.view==='home'&&next.q);
    const first=wordBatches.enabled&&!next.senses&&lookup&&(next.page||1)===1&&(!id||W?.[id]);
    parts.add(first?'word-search-first':'word-search');
   }
   if(view==='knowledge'&&!packaged)modules.add('knowledge');
   if(view==='grammar')modules.add('grammar');
   if(view==='notation'){modules.add('catalogue');parts.add('notation-pairs');}
   if(view==='sources'){modules.add('catalogue');parts.add('catalogue');}
   if(view==='corpus'){
    modules.add('corpus');parts.add('corpus-index');
    const searching=next.q&&['home','corpus'].includes(next.view);
    if(searching)parts.add('corpus-search');
    const sources=D?._corpusReadingSources||[];
    if(sources.includes(next.corpusCollection)||(searching&&!next.corpusCollection&&sources.length))parts.add('corpus-readings');
   }
   if(view==='history'){modules.add('history');parts.add('history');}
  };
  if(next.view==='home'&&next.q){for(const view of ['words','grammar','corpus','history'])add(view);}
  else add(next.view);
  if(id){
   if(C?.[id])add('corpus');
   else if(S?.[id])add('sources');
   else if(R?.[id]||/^(?:NT\d+|pbz-)/.test(id))add('history');
   else {add('words');modules.add('word-detail');}
   if(id==='brassett-2006')modules.add('grammar-base');
  }
  // A standalone converter also uses the full interface translations.
  if(modules.delete('ui-translations'))modules.add('catalogue');
  if(language==='en'){
   if(['catalogue','grammar','corpus','history'].some(name=>modules.has(name)))modules.add('interface');
   if(modules.has('grammar'))modules.add('grammar-en');
   if(modules.has('corpus'))modules.add('corpus-en');
  }
  if([...modules].some(name=>name!=='keyboard'&&name!=='knowledge'&&(!compactWords||name!=='word-list')))parts.add('catalogue');
  return {modules:[...modules],parts:[...parts]};
 }
 function isReady(next,id){const n=needs(next,id);return n.modules.every(x=>readyGroups.has(x))&&n.parts.every(x=>readyData.has(x));}
 function initializeReadyData(){
  if((readyData.has('word-search')||readyData.has('word-search-first'))&&!window.preparedClassesReady){WordClasses.initialize(D.words,D._classCounts);window.preparedClassesReady=true;}
  if(readyGroups.has('history')&&readyData.has('history')&&window.HistoryPage)HistoryPage.ensureData();
 }
 async function prepare(next,id){
  const n=needs(next,id);await Promise.all([...n.modules.map(group),...n.parts.map(part)]);
  initializeReadyData();
 }
 function querySnapshot(){
  const input=document.querySelector('#main #query');
  return input?{value:input.value,focused:document.activeElement===input,start:input.selectionStart,end:input.selectionEnd}:null;
 }
 function restoreQuery(saved){
  const input=document.querySelector('#main #query');if(!input||!saved)return;
  input.value=saved.value;
  if(saved.focused)input.focus({preventScroll:true});
  if(saved.start!==null&&saved.start!==undefined)input.setSelectionRange(saved.start,saved.end);
 }
 function captureQuery(){return querySnapshot()||deferred?.query||null;}
 function preservePendingQuery(saved){if(deferred&&saved)deferred.query=saved;}
 function resumeTask(task,saved){
  try{task.resume();restoreQuery(saved);}catch(error){error.pageReload=true;console.error(error);task.failed(error,true);}
 }
 function resumePending(){
  const task=deferred;if(!task)return false;
  const saved=querySnapshot()||task.query;
  if(!defer(task.next,task.id,task.resume,saved)){
   resumeTask(task,saved);
  }
  return true;
 }
 function defer(next,id,resume,preservedQuery=null){
  const serial=++requestSerial;
  if(isReady(next,id)){initializeReadyData();waiting=false;deferred=null;return false;}
  const task={next,id,resume,query:preservedQuery};deferred=task;
  waiting=true;
  const main=document.getElementById('main');
  const wordSearch=next.view==='words';
  main.innerHTML=wordSearch?pageHeader('words')+search()+languageSearchButtons()+(wordBatches.status()||'<p role="status">正在准备词汇检索…</p>'):'<p role="status">正在载入页面…</p>';
  if(wordSearch)bindMain();
  restoreQuery(preservedQuery);
  document.getElementById('crumb').textContent=titles[next.view]||titles.home;
  document.body.dataset.view=next.view;
  document.querySelectorAll('aside>nav [data-view]').forEach(button=>{const current=button.dataset.view===next.view;button.classList.toggle('active',current);if(current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  window.TujiaUI?.refresh();
  const failed=(error,force=false)=>{
   if(!force&&serial!==requestSerial)return;
   task.query=querySnapshot()||task.query;
   main.innerHTML='<p role="status">页面未能载入，请重试。</p><button id="retry-page">重试</button>';
   document.getElementById('retry-page').onclick=()=>{if(error.pageReload)location.reload();else resumePending();};
   window.TujiaUI?.refresh();
  };
  task.failed=failed;
  prepare(next,id).then(()=>{if(serial===requestSerial){
   const saved=querySnapshot()||task.query;
   resumeTask(task,saved);
  }},failed);
  return true;
 }
 async function prepareLanguage(language){
  let modules=needs(state,currentDetail,language).modules;
  const key=values=>[...values].sort().join('|');
  for(;;){
   if(window.TujiaUI&&window.TujiaUI.language!==language)return;
   try{await Promise.all(modules.map(group));}catch(error){
    const current=needs(state,currentDetail,language).modules;
    if(key(current)===key(modules))throw error;
    modules=current;continue;
   }
   const current=needs(state,currentDetail,language).modules;
   if(key(current)===key(modules))return;
   modules=current;
  }
 }
 return {defer,prepare,isReady,prepareLanguage,resumePending,captureQuery,preservePendingQuery,definitions,group,completeWords,get pending(){return waiting;}};
})();
window.SitePages=SitePages;

// Prepare search and notation once during the build; lazy chunks retain all source evidence.
const fs=require('fs'),path=require('path'),vm=require('vm');
const zlib=require('node:zlib'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));const marks={};
const ctx=vm.createContext({console,URL,URLSearchParams,Map,Set,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}},fetch:async name=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'))})});
const files=['brassett-grammar.js','grammar-data.js','comparison-merge.js','research.js','grammar-dialects.js','south-zhou-phonology.js','notation-profiles.js','ipa-normalize.js','notation-ui.js','southern-notation.js','longshan-texts.js','corpus-player.js','corpus-search.js','grammar-integrated.js','grammar-evidence.js','grammar-notation.js','grammar-reviewed-data.js','grammar-xiaren-data.js','grammar-glosses.js','grammar-reviewed.js','yubao.js','semantic-categories.js','lexical-reviews.js','word-classes.js','word-merge-groups.js','han-tujia-cross-source-groups.js','lexical-variant-groups.js', 'semantic-gloss-reviews.js','longshan-sense-groups.js','lexical-form-reviews.js','word-merge.js','editorial-notes.js','spelling-boundaries.js','notation-pairs.js','ui-translations.js','content-translations.js','word-index.js','entry-pronunciations.js','word-entry.js'];
let canonicalUI;
for(const f of files){
 vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
 if(f==='ui-translations.js')canonicalUI={...vm.runInContext('UI_TRANSLATIONS',ctx)};
}
const publishedUI={...vm.runInContext('UI_TRANSLATIONS',ctx)};
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf('window.addEventListener(\'popstate\'')),ctx);
let prev=performance.now();function mark(name){const n=performance.now();marks[name]=Math.round(n-prev);prev=n;console.log(name,marks[name]+'ms');}
(async()=>{
 const data=JSON.parse(fs.readFileSync(path.join(root,'data.json')));Object.assign(data,JSON.parse(fs.readFileSync(path.join(root,'dictionary.json'))));mark('read/parse');
 await ctx.loadYubao(data);mark('survey');await ctx.loadLongshanTexts(data);ctx.normalizeIPAData(data);mark('normalize');
 ctx.data=data;vm.runInContext('D=data;removeExcludedSource(D);S=Object.fromEntries(D.sources.map(s=>[s.id,s]));',ctx);ctx.mergeDictionaryWords(data);mark('merge');
 vm.runInContext('WordClasses.initialize(D.words)',ctx);ctx.initializeSpellingBoundaries(data);ctx.initializeSemanticCategories(data.words);mark('boundaries/categories');ctx.mergeComparisons(data);mark('comparisons');
 vm.runInContext("for(const s of D.sources)s.title=s.title.replace(/^STEDT\\s*·\\s*/,'');S=Object.fromEntries([...(D.sourceVariants||[]),...D.sources].map(x=>[x.id,x]));",ctx);
 for(const w of data.words){
   const search=ctx.indexedWord(w);w._search={...search,englishWords:[...ctx.englishWordSet(search)]};
   w._semantic=ctx.wordSemanticCategories(w);
 }
 mark('search-index');
 const compiled=path.join(root,'prepared');fs.mkdirSync(compiled,{recursive:true});
 function write(name,value){fs.writeFileSync(path.join(compiled,name+'.json.gz'),zlib.gzipSync(JSON.stringify(value),{level:9}));}
 const kept=['id','term','zh','en','pos','source','sourceIds','dialect','dialects','location','locations','positions','schemes','_search','_semantic','formHeadwords','lexicalPrimaryVariety'];
 const wordClassReview=vm.runInContext('WordClasses.review',ctx);
 const coreWords=[];const chunkSize=200;
 for(let i=0;i<data.words.length;i++){
  const w=data.words[i],mini=Object.fromEntries(kept.filter(k=>w[k]!==undefined).map(k=>[k,w[k]]));
  const review=wordClassReview(w);if(review)mini._classReview=review;
  mini._loan=ctx.modernChineseLoanInfo(w);mini._ipa=ctx.wordIPA(w);mini._display={};
  // The compact index omits witnesses. Keep its IPA identical to the detail heading.
  if(ctx.reviewedEntryIPA(w))mini._reviewedReading=true;
  ctx.currentWord=w;
  for(const mode of (ctx.isSouthernWord(w)?['accent','poj']:['accent','ye'])){
   ctx.mode=mode;vm.runInContext('spellingDisplay=mode;southernDisplay=mode;',ctx);
   mini._display[mode]=ctx.completeSpellings(w).map(v=>({text:v.text,loanRanges:ctx.spellingLoanRanges(w,v,mode),...(v.ambiguous?{ambiguous:true}:{}),...(v.ipaForms?{ipaForms:v.ipaForms}:{})}));
  }
  mini._chunk=Math.floor(i/chunkSize);coreWords.push(mini);
 }
 vm.runInContext("spellingDisplay='accent';southernDisplay='accent';",ctx);
 const textNames=[];
 const stripText=s=>{if(!s.text)return {...s,text:s.text||''};const name='source-'+textNames.length;textNames.push(name);write(name,{id:s.id,text:s.text});return {...s,text:'',_textChunk:name};};
 const core={...data,words:coreWords,sources:data.sources.map(stripText),sourceVariants:(data.sourceVariants||[]).map(stripText),_textNames:textNames};
 delete core.dictionaryFile;delete core.reconstructionOriginals;delete core.dictionarySourceRows;
 // Grouping senses can shrink the dictionary between builds.
 for(const name of fs.readdirSync(compiled))if(/^words-\d+\.json\.gz$/.test(name)&&Number(name.slice(6,-8))*chunkSize>=data.words.length)fs.unlinkSync(path.join(compiled,name));
 for(let i=0;i<data.words.length;i+=chunkSize){write('words-'+Math.floor(i/chunkSize),data.words.slice(i,i+chunkSize).map(w=>{const out={...w};delete out._search;delete out._semantic;return out;}));}
 write('core',core);
 // The reading index contains no original attestations or entry notes. Its
 // normalized search forms refer to displayed strings instead of repeating them.
 const summaries=coreWords.map((w,i)=>({...w,_classReview:w._classReview||null,
  _display:Object.fromEntries(Object.entries(w._display).map(([mode,values])=>[mode,values.map(v=>({...v,...(v.ipaForms?{ipaForms:v.ipaForms.map(ipa=>ctx.displayReviewedIPA(data.words[i],ipa))}:{})}))]))
 }));
 const pack=vm.runInContext('WordIndex.pack',ctx),wordIndex=pack(summaries,core.wordAliases);
 const classes=vm.runInContext('WordClasses',ctx);
 const classCounts=classes.initialize(summaries);
 const sourceFilters=[...new Set(summaries.flatMap(ctx.wordSources))];
 const wordBatches=require('./word-search-batches.cjs').writeWordBatches({words:summaries,aliases:core.wordAliases,corpus:core.corpus,pack,classCounts,sourceFilters,compiled});
 if(process.argv.includes('--offline-reader')){
  // An old system WebView can parse prepared records natively. Expand the exact
  // public search index here, once, retaining reviewed POS and display forms.
  const reader=vm.runInContext('WordIndex.unpack',ctx)(wordIndex);
  reader.classCounts=classCounts;
  reader.sourceFilters=sourceFilters;
  for(const word of reader.words){
   word._classIds=classes.ids(word);
   word._search.englishWords=[...ctx.englishWordSet(word._search)];
  }
  write('offline-word-search',reader);
 }
 fs.rmSync(path.join(compiled,'entries'),{recursive:true,force:true});
 fs.mkdirSync(path.join(compiled,'entries'),{recursive:true});
 // Shared links survive dictionary merges without loading the search index.
 const aliasBuckets=Array.from({length:64},()=>({}));
 for(const [alias,id] of Object.entries(core.wordAliases)){
  let bucket=0;
  for(const character of alias)bucket=(bucket*31+character.charCodeAt(0))%64;
  aliasBuckets[bucket][alias]=id;
 }
 aliasBuckets.forEach((bucket,i)=>write('entry-aliases-'+i,bucket));
 const translations=canonicalUI;
 const entryHash=crypto.createHash('sha256');
 // Supply the sidebar renderer with just this headword and its linked labels.
 // Index every split gloss key once so preparing all synonym lists stays linear and matches app.js.
 const sourceTitles=new Map([...core.sourceVariants,...core.sources].map(s=>[s.id,s.title]));
 const positions=new Map(summaries.map((w,i)=>[w.id,i]));
 // Historical forms refer to original witnesses, including aliases from
 // dictionary merges. Resolve them in the staged reader before hashing assets.
 const historyFile=path.join(root,'history-word-links.js');
 const historyContext={window:{}};
 vm.runInNewContext(fs.readFileSync(historyFile,'utf8'),historyContext);
 const historyLinks=historyContext.window.HISTORY_WORD_LINKS;
 for(const [record,locations] of Object.entries(historyLinks)){
  for(const entries of Object.values(locations))for(const entry of entries){
   const id=core.wordAliases[entry[0]]||entry[0];
   if(!positions.has(id))throw Error('Unknown history link '+record+' -> '+id);
   entry[0]=id;
  }
 }
 fs.writeFileSync(historyFile,'window.HISTORY_WORD_LINKS='+JSON.stringify(historyLinks)+';\n');
 // Resolve historical comparisons against the same canonical IDs and revision
 // pipeline as the full reader, without changing the raw history data bundle.
 ctx.window.HISTORY_WORD_LINKS=historyLinks;
 for(const file of ['history-data.js','pnt-data.js','history-page.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
 }
 vm.runInContext('D={...data};R=Object.fromEntries(D.reconstructions.map(r=>[r.id,r]));',ctx);
 const historyContexts=new Map();
 for(const w of data.words){
  const history=ctx.window.HistoryPage.wordHistoryContext(w);
  if(history)historyContexts.set(w.id,history);
 }
 vm.runInContext('D=data;R=undefined;',ctx);
 const zhGlossIndex=new Map(),enGlossIndex=new Map();
 const summaryKeys=summaries.map((w,i)=>{
  const keys=ctx.synonymGlossKeys(w);
  for(const k of keys.zh){if(!zhGlossIndex.has(k))zhGlossIndex.set(k,[]);zhGlossIndex.get(k).push(i);}
  for(const k of keys.en){if(!enGlossIndex.has(k))enGlossIndex.set(k,[]);enGlossIndex.get(k).push(i);}
  return keys;
 });
 function readerContext(w,i){
  const keys=summaryKeys[i]||ctx.synonymGlossKeys(w);
  const nearby=new Set();
  for(const k of keys.zh)for(const j of (zhGlossIndex.get(k)||[]))nearby.add(j);
  for(const k of keys.en)for(const j of (enGlossIndex.get(k)||[]))nearby.add(j);
  const synonyms=ctx.synonymEntries(w,[...nearby].sort((a,b)=>a-b).map(j=>summaries[j]));
  const ids=new Set([...(w.homophoneIds||[]),...(w.lexicalRelatedIds||[]),...synonyms.map(x=>x.id)]);
  const links=[...ids].map(id=>positions.get(id)).filter(Number.isInteger).sort((a,b)=>a-b).map(j=>{
   const {id,term,zh,en,_display,_ipa}=summaries[j];
   return {id,term,zh,en,_display,_ipa,lexicalPrimaryVariety:ctx.wordVarietyInfo(summaries[j])};
  });
  const aliases={},sources={};
  for(const id of new Set([...w.attestations,...(w.examples||[])].map(row=>row.source).filter(Boolean))){
   const source=core.sourceAliases?.[id]||id;
   if(source!==id)aliases[id]=source;
   if(sourceTitles.has(source))sources[source]={title:sourceTitles.get(source)};
  }
  const {_display,_ipa,_loan,_classReview}=summaries[i];
  return {head:{_display,_ipa,_loan,_classReview},links,aliases,sources};
 }
 data.words.forEach((w,i)=>{
  if(!/^[A-Za-z0-9_-]+$/.test(w.id))throw Error('Invalid entry ID: '+w.id);
  const {_search,_semantic,...entry}=w,notes=ctx.editorialNotesFor(w);
  const labels=notes.flatMap(n=>[n.kind,n.text,n.literalMeaning,n.originalMeaning]).filter(text=>translations[text]);
  const payload={...entry,_reader:{...readerContext(w,i),history:historyContexts.get(w.id)||null},_entryNotes:notes,_translations:Object.fromEntries(labels.map(text=>[text,translations[text]]))};
  entryHash.update(JSON.stringify(payload));write('entries/'+w.id,payload);
 });
 const sourceWordCounts={};for(const w of coreWords)for(const id of w.sourceIds||[w.source])sourceWordCounts[id]=(sourceWordCounts[id]||0)+1;
 // Nested dictionary examples can outnumber all prose texts. Load their card
 // transcriptions when opening the collection or searching across sentences.
 const deferredReadings=core.corpus.filter(c=>c.bookSentence&&c.id.includes('-ex-'));
 const corpusReadings=Object.fromEntries(deferredReadings.map(c=>[c.id,c.ipa]));
 const readingSources=[...new Set(deferredReadings.map(c=>c.source))];
 write('corpus-readings',corpusReadings);
 const home={...core,_corpusReadingSources:readingSources,_wordBatches:wordBatches,words:[],wordAliases:{},sources:core.sources.map(({id,title,url,originalBook})=>({id,title,url,originalBook})),sourceVariants:core.sourceVariants.map(({id,title,url,originalBook})=>({id,title,url,originalBook})),corpus:core.corpus.map(({id})=>({id})),reconstructions:core.reconstructions.map(({id})=>({id})),_counts:{words:coreWords.length,sources:core.sources.length,corpus:core.corpus.length},_sourceWordCounts:sourceWordCounts};
 // Merge inputs and per-entry notes already contributed to the prepared entries.
 delete home.sourceMergeGroups;delete home.editorialNotesByWordId;
 write('home',home);
 write('words-index',{words:coreWords,wordAliases:core.wordAliases});
 write('word-search',wordIndex);
 write('catalogue',{sources:core.sources,sourceVariants:core.sourceVariants,topics:core.topics,folders:core.folders});
 write('corpus',{corpus:core.corpus});
 const corpusFields=['id','title','titleTu','genre','source','audio','code','dialect','dialects','location','locations','people','survey','ipa','externalText','bookSentence','textbookLesson','originalIPA','annotation'];
 const corpusTranslations=publishedUI;
 const corpusIndex={corpus:core.corpus.map(c=>({...Object.fromEntries(corpusFields.filter(key=>c[key]!==undefined&&!(Object.hasOwn(corpusReadings,c.id)&&['ipa','originalIPA'].includes(key))).map(key=>[key,c[key]])),text:'',_titleEnglish:corpusTranslations[c.title]||'',_corpusEntry:c.id}))};
 const corpusText=vm.runInContext('corpusSearchText',ctx);
 // Preserve original source spelling for excerpts; comparisons normalize at query time.
 const corpusSearch={texts:Object.fromEntries(core.corpus.map(c=>[c.id,corpusText(c)]))};
 write('corpus-index',corpusIndex);write('corpus-search',corpusSearch);
 fs.rmSync(path.join(compiled,'corpus-entries'),{recursive:true,force:true});fs.mkdirSync(path.join(compiled,'corpus-entries'));
 for(const c of core.corpus){if(!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(c.id))throw Error('Invalid corpus ID: '+c.id);write('corpus-entries/'+c.id,c);}
 write('history',{reconstructions:core.reconstructions});
 const notationPairs=ctx.packNotationPairs(data);
 write('notation-pairs',notationPairs);
 ctx.data=data;vm.runInContext('D=data;',ctx);
 // Loan scopes and precomputed spellings live in coreWords, not data.words.
 // Include them so returning readers request the refreshed prepared payload.
 const version=crypto.createHash('sha256').update(JSON.stringify(core)).update(JSON.stringify(data)).update(JSON.stringify(wordIndex)).update(JSON.stringify(wordBatches)).update(JSON.stringify(corpusIndex)).update(JSON.stringify(corpusSearch)).update(JSON.stringify(notationPairs)).update(entryHash.digest()).digest('hex').slice(0,16);
 const index=path.join(root,'index.html');
 let html=fs.readFileSync(index,'utf8').replace(/<main id="main">[\s\S]*?<\/main>/,'<main id="main">'+ctx.overview()+'</main>');
 html=html.replace(/<meta name="prepared-data-version"[^>]*>/g,'').replace(/<link[^>]*data-prepared-preload[^>]*>/g,'');
 html=html.replace(/<script id="site-(?:assets|bootstrap-data)"[^>]*>[\s\S]*?<\/script>/g,'');
 // Keep the small home labels and accent fallback aligned with the canonical UI.
 const uiRoot=path.join(root,'ui-core-translations.js');
 if(fs.existsSync(uiRoot)){
  const uiContext=vm.createContext({});vm.runInContext(fs.readFileSync(uiRoot,'utf8'),uiContext);
  const translations={...vm.runInContext('UI_TRANSLATIONS',uiContext),...canonicalUI};
  // The responsive search scope is added after the shared data is prepared.
 const essential=html+'词形、汉语或英语 搜索范围 逻词典 逻全站'+['app.js','taste.js','fast-data.js','page-loader.js','semantic-categories.js','word-classes.js','word-entry.js','yubao.js','research.js','corpus-player.js','longshan-texts.js','grammar-pages.js','grammar-reviewed.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('');
  const labels=Object.fromEntries(Object.entries(translations).filter(([text])=>essential.includes(text)||/\{\w+\}/.test(text)));
  fs.writeFileSync(uiRoot,'/* Navigation and home labels; other labels load with the reader tools. */\nvar UI_TRANSLATIONS='+JSON.stringify(labels,null,1)+';\n');
 }
 const converterAssets=fs.readdirSync(path.join(root,'spelling-converter')).map(f=>'spelling-converter/'+f);
 const assets=Object.fromEntries([...fs.readdirSync(root),...converterAssets].filter(f=>/\.(js|css)$/.test(f)).map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex').slice(0,16)]));
 assets['vendor/pako_inflate.min.js']=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'vendor/pako_inflate.min.js'))).digest('hex').slice(0,16);
 const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
 html=html.replace('</head>',`<meta name="prepared-data-version" content="${version}"></head>`).replace('</body>',`<script id="site-assets" type="application/json">${json(assets)}</script><script id="site-bootstrap-data" type="application/json">${json(home)}</script></body>`);
 fs.writeFileSync(index,html);
 const sharedPage=path.join(root,'entry/index.html');
 if(fs.existsSync(sharedPage)){
  const dialog=html.match(/<dialog id="detail"[^>]*>[\s\S]*?<\/dialog>/)[0]
   .replace('<dialog ', '<dialog class="word-detail" open ').replace('aria-label="关闭详情"','aria-label="返回词汇检索"');
  const shell=/<template id="shared-reader-shell"><\/template>|<dialog class="word-detail"[^>]*>[\s\S]*?<\/dialog>/;
  const template=fs.readFileSync(sharedPage,'utf8').replace(/<meta name="prepared-data-version"[^>]*>/g,'').replace(shell,()=>dialog);
  fs.writeFileSync(sharedPage,template.replace('</head>',`<meta name="prepared-data-version" content="${version}"></head>`));
 }
 require('./build-readable-dictionary.cjs').buildReadableDictionary({root});
 mark('prepare-lazy-chunks');
 if(process.env.PREPARED_REFERENCE)fs.writeFileSync(process.env.PREPARED_REFERENCE,JSON.stringify(data));mark('write');
 console.log('words',data.words.length,'core gzip bytes',fs.statSync(path.join(compiled,'core.json.gz')).size);
})().catch(e=>{console.error(e);process.exit(1)});

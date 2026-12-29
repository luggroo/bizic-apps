// Browser regression suite. Requires Playwright and an installed Chromium or WebKit.
// BROWSER=webkit selects WebKit; CHROMIUM_EXECUTABLE can select a local Chromium.
// BASE_URL can point to the deployed site; otherwise serve the site at its Pages subpath.
const selectTab=require('./select-tab.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const browsers=require('playwright');
const root=path.resolve(__dirname,'../site');
const mount='/bizic-dictionary/';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.woff2':'font/woff2'};
let server,browser;
const checks=[];
async function main(){
 let base=process.env.BASE_URL;
 if(!base){
  server=http.createServer((req,res)=>{
   const url=new URL(req.url,'http://localhost');
   if(!url.pathname.startsWith(mount)){res.writeHead(404).end();return;}
   const name=decodeURIComponent(url.pathname.slice(mount.length))||'index.html';
   const file=path.resolve(root,name);
   if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   try{res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.existsSync(file)?fs.readFileSync(file):zlib.gunzipSync(fs.readFileSync(file+'.gz')));}
   catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port+mount;
 }
 const engine=process.env.BROWSER||'chromium';
 browser=await browsers[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync),args:['--no-sandbox']}:{} )});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
 const errors=[],badAssets=[];
 const newPage=async()=>{
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&/\.(?:js|css|json|woff2)(?:\?|$)/.test(response.url()))badAssets.push([response.status(),response.url()]);});
  return page;
 };
 let page=await newPage();
 const captureAtlas=async name=>{
  if(!process.env.QA_SCREENSHOTS)return;
  fs.mkdirSync(process.env.QA_SCREENSHOTS,{recursive:true});
  await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,'knowledge-'+name+'.png'),fullPage:true});
 };
 const navItem=view=>['history','grammar','notation'].includes(view)?'knowledge':view;
 const ready=async view=>{
  await page.waitForFunction(v=>typeof D!=='undefined'&&D&&state.view===v&&window.fastReady&&navigationReady&&!SitePages.pending&&SitePages.isReady(state,currentDetail)&&!!document.querySelector('#main h1'),view,{timeout:90000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.locator('aside nav .active').getAttribute('data-view'),navItem(view));
 };
 const detailReady=async(expected=null)=>{
  await page.waitForFunction(wanted=>{
   const dialog=document.querySelector('#detail'),body=document.querySelector('#detail-body'),id=currentDetail,overlay=currentOverlay;
   if(!dialog?.open||!body||!SitePages.isReady(state,id))return false;
   if(wanted&&JSON.stringify(overlay)!==JSON.stringify(wanted))return false;
   if(overlay?.type==='notation-pair')return !!body.querySelector('h2,h3');
   if(!id)return false;
   if(W[id])return W[id]._chunk===undefined&&Array.isArray(W[id].attestations)&&!!body.querySelector('.word-entry-definition h2');
   if(C[id])return !C[id]._corpusEntry&&!!body.querySelector('h2')&&!!body.querySelector(C[id].externalText?'.external-text-block':'.detail-actions');
   if(R[id])return !!body.querySelector('h2')&&!!body.querySelector(window.HistoryPage?'.history-flow-wrap,.history-dtable':'h1');
   if(S[id])return !S[id]._textChunk&&!!body.querySelector('h2')&&!!body.querySelector('.detail-actions');
   return false;
  },expected,{timeout:90000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 };
 const tap=async selector=>{
  const target=page.locator(selector).first();
  if(!await target.evaluate(el=>el.tagName==='SUMMARY'))for(const detail of await target.locator('xpath=ancestor::details').all())if(await detail.getAttribute('open')===null)await detail.locator('summary').first().tap();
  await target.tap();
 };
 const nav=async view=>{await selectTab(page,view,'tap');await ready(view);};
 const closed=async()=>page.waitForFunction(()=>!document.querySelector('#detail').open);
 const close=async()=>{await tap('#close');await closed();};
 const visit=async(hash,view)=>{await page.goto(base+hash);await ready(view);};
 const back=async view=>{await page.goBack();await ready(view);};
 const pass=name=>{checks.push(name);console.log('PASS ['+engine+']: '+name);};
 const notationHistoryChecks=async()=>{
  await visit('#notation','notation');
  await tap('[data-pair-source="zhou-ts"]');await detailReady();
  const overlay=await page.evaluate(()=>currentOverlay);
  const evidence=await page.locator('#detail-body').innerText();
  await page.goBack();await closed();await ready('notation');
  await page.goForward();await detailReady(overlay);
  assert.equal(await page.locator('#detail-body').innerText(),evidence);
  await page.reload();await detailReady(overlay);
  assert.equal(await page.locator('#detail-body').innerText(),evidence);
  await close();
  await page.locator('#notation-source').selectOption('zhou-fx');
  await page.locator('#notation-input').fill('kei21');await tap('#notation-converter button');
  const converted=await page.evaluate(()=>JSON.stringify(notationState));
  await nav('words');await back('notation');
  assert.equal(await page.evaluate(()=>JSON.stringify(notationState)),converted);
  await page.reload();await ready('notation');
  assert.equal(await page.evaluate(()=>JSON.stringify(notationState)),converted);
  await page.locator('#notation-input').fill('en35');await nav('words');await back('notation');
  assert.equal(await page.inputValue('#notation-input'),'en35');
  await page.locator('#notation-source').selectOption('brassett-2004');
  assert.equal(await page.inputValue('#notation-input'),'en35');
  pass('Transcription evidence Back/Forward/Close/reload; converter and draft input restore');
 };
 if(process.env.QA_FOCUS==='notation'){
  await notationHistoryChecks();assert.deepEqual(errors,[]);assert.deepEqual(badAssets,[]);return;
 }

 await visit('#home','home');
 const tujiaLabel='[data-view=knowledge] [data-ui-tujia=knowledge]';
 assert.equal(await page.locator('aside nav '+tujiaLabel).first().textContent(),'bíxí mǒ áhxī');
 if(await page.locator('.academy-destinations').count())assert.equal(await page.locator('.academy-destinations '+tujiaLabel).textContent(),'bíxí mǒ áhxī');
 const changeSpelling=async mode=>page.locator('#spelling-control [data-spelling-display=north]').evaluate((node,value)=>{
  node.value=value;node.dispatchEvent(new Event('change',{bubbles:true}));
 },mode);
 await changeSpelling('ye');
 assert.equal(await page.locator('aside nav '+tujiaLabel).first().textContent(),'bifxif mor afhxix');
 await changeSpelling('accent');
 const oldTabs='[data-view=grammar],[data-view=notation],[data-view=history]';
 assert.equal(await page.locator('aside nav,.academy-destinations').locator(oldTabs).count(),0);
 assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/\/knowledge[-.]/.test(r.name))),false);
 await nav('knowledge');
 const atlas=page.locator('#language-atlas');
 // The atlas labels use the shared spelling font, links have separate compact
 // hit targets, and the two columns of the history preview have common edges.
 const verifyTermAlignment=async()=>{
  const centers=await atlas.evaluate(root=>{
   const center=s=>{
    const r=root.querySelector(s)?.getBoundingClientRect();
    return r?(r.top+r.bottom)/2:null;
   };
   return {comparison:center('.term-label'),control:center('.atlas-term .select'),
    reconstruction:center('.atlas-proto>span')};
  });
  assert.ok(Math.abs(centers.comparison-centers.control)<1,JSON.stringify(centers));
  if(centers.reconstruction!==null)assert.ok(Math.abs(centers.comparison-centers.reconstruction)<1,JSON.stringify(centers));
 };
 const atlasLayout=async(width,height,language)=>{
  await page.setViewportSize({width,height});
  if(await page.locator('#ui-language').inputValue()!==language){
   await page.selectOption('#ui-language',language);await ready('knowledge');
   await page.waitForFunction(lang=>document.querySelector('#atlas-tabs .atlas-tab-label')?.textContent===(lang==='en'?'History':'历史比较'),language);
  }
  await page.evaluate(()=>document.fonts.ready);
  await verifyTermAlignment();
  const layout=await atlas.evaluate(root=>{
   const box=s=>root.querySelector(s).getBoundingClientRect();
   const tabs=[...root.querySelectorAll('#atlas-tabs>div')].map(tab=>{
    const label=tab.querySelector('.atlas-tab-label'),link=tab.querySelector('a'),small=tab.querySelector('small');
    const range=document.createRange();range.selectNodeContents(label);
    const name=range.getBoundingClientRect(),jump=link.getBoundingClientRect(),r=tab.getBoundingClientRect();
    const icon=link.querySelector('svg').getBoundingClientRect();
    return {width:r.width,fit:name.left>=r.left-1&&name.right<=jump.left+1,
     compact:jump.height<=32&&jump.width<=28&&Math.abs((jump.top+jump.bottom-name.top-name.bottom)/2)<5,
     gap:icon.left-name.right,
     font:getComputedStyle(small).fontFamily,language:label.textContent};
   });
   return {tabs,overflow:document.documentElement.scrollWidth>innerWidth+1,
    ipa:getComputedStyle(root.querySelector('.tr:not(.head) span:last-child')).fontFamily,
    termInset:box('.term-label').left-box('.atlas-term').left,
    protoGap:box('.atlas-proto').left-box('.atlas-term .select').right,
    columnGap:box('#atlas-tabs').left-box('#mapbox').right,
    top:Math.abs(box('#mapbox').top-box('#atlas-tabs').bottom),
    bottom:Math.abs(box('#mapbox').bottom-box('.read').bottom),
    left:Math.abs(box('#mapbox').left-box('#atlas-tabs').left),
    right:Math.abs(box('#mapbox').right-box('#atlas-tabs').right)};
  });
  assert.equal(layout.overflow,false,`${width}px ${language}: overflow`);
  assert.deepEqual(layout.tabs.map(t=>t.language),language==='en'?['History','Grammar','Notation']:['历史比较','参考语法','记音对应']);
  assert.match(layout.ipa,/^"Charis SIL"/);
  assert.ok(layout.termInset>=9&&layout.protoGap>=0&&layout.protoGap<=10,`${width}px ${language}: comparison word and reconstruction spacing`);
  for(const tab of layout.tabs){
   assert.match(tab.font,/^"Gentium Plus"/);
   assert.ok(tab.fit&&tab.compact&&tab.gap>=0&&tab.gap<=8,`${width}px ${language}: ${JSON.stringify(tab)}`);
   assert.ok(Math.abs(tab.width-layout.tabs[0].width)<1);
  }
  if(width>795)assert.ok(layout.top<1&&layout.bottom<1&&layout.columnGap>=12&&layout.columnGap<=18,`${width}px ${language}: ${JSON.stringify(layout)}`);
  else assert.ok(layout.left<1&&layout.right<1,`${width}px ${language}: mobile edges`);
  // Long reconstructions may wrap on narrow screens without shifting either label.
  if(width===320){
   const word=atlas.locator('#word');
   const initial=await word.inputValue();
   for(const value of await word.locator('option').evaluateAll(options=>options.map(option=>option.value))){
    await word.selectOption(value);
    await verifyTermAlignment();
   }
   await word.selectOption(initial);
  }
 };
 for(const language of ['zh','en'])for(const width of [320,390,820,1024,1440])await atlasLayout(width,900,language);
 await atlasLayout(390,844,'zh');
 assert.equal(await atlas.locator('#atlas-content .ref').count(),0);
 await atlas.locator('#word').selectOption('八');
 assert.match(await atlas.locator('#atlas-content .ref').textContent(),/Zhou/);
 await atlas.locator('#word').selectOption('一');
 assert.equal(await atlas.locator('#atlas-content .ref').count(),0);
 await captureAtlas('history');
 await tap('#atlas-tabs [data-reader="history"]');await ready('history');await back('knowledge');
 assert.equal(await atlas.locator('#atlas-points button').count(),0);
 assert.equal(await atlas.locator('#atlas-points .pt:visible').count(),8);
 // Probe both sides in projected map units, independently of the label layout.
 for (const [place,x,y,zone] of [
  ['普戎',577.8,521.8,'0'],['碗米坡',544,546.4,'1'],
  ['比耳北部',525.6,526.2,'0'],['比耳南部',519.9,539.5,'1']
 ]){
  const point=await atlas.locator('#atlas-geo').evaluate((svg,[x,y])=>{
   const p=new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
   return {x:p.x,y:p.y};
  },[x,y]);
  await page.touchscreen.tap(point.x,point.y);
  assert.equal(await atlas.locator('#atlas-legend [aria-pressed=true]').getAttribute('data-zone'),zone,place);
 }
 await tap('#atlas-clear');
 await tap('#atlas-tabs [data-pane="1"]');
 assert.deepEqual(await atlas.locator('.grammarIndex a').allTextContents(),['北部 龙山语法','北部 保靖厦语法','南部 泸溪语法']);
 assert.equal(await atlas.locator('.grammarIndex small,.grammarIndex p').count(),0);
 await captureAtlas('grammar');
 for(const [i,dialect] of ['north','xiaren','south'].entries()){
  await atlas.locator('.grammarIndex a').nth(i).tap();await ready('grammar');
  assert.equal(await page.evaluate(()=>state.grammarDialect),dialect);
  await back('knowledge');
 }
 await tap('#atlas-legend [data-zone="0"]');await tap('#atlas-tabs [data-pane="0"]');
 const points=['他砂','拉西峒','小龙热'];
 assert.deepEqual(await atlas.locator('.tr[aria-pressed=true]:visible span:nth-child(2)').allTextContents(),points);
 await tap('#atlas-tabs [data-pane="2"]');
 assert.deepEqual(await atlas.locator('thead th.sel').allTextContents(),points);
 assert.equal(await atlas.locator('tbody td.sel').count(),12);
 await captureAtlas('tones');
 await tap('#language-atlas [data-section="2"]');
 assert(await atlas.locator('.titles dd').evaluateAll(items=>items.length&&items.every(dd=>dd.clientWidth>150)));
 assert.deepEqual(await atlas.locator('dt').evaluateAll(items=>items.map(dt=>dt.firstChild.textContent)),['龙山他砂','龙山拉西峒','古丈小龙热']);
 await tap('#atlas-legend [data-zone="1"]');await tap('#atlas-tabs [data-pane="1"]');
 assert.equal(await atlas.locator('.wanGrammar article>a[href^="#corpus"]').count(),2);
 await tap('#atlas-clear');await tap('#atlas-tabs [data-pane="0"]');
 if(process.env.QA_SCREENSHOTS){
  await page.setViewportSize({width:1320,height:870});
  await captureAtlas('wide');
  await page.selectOption('#ui-language','en');await ready('knowledge');
  await page.setViewportSize({width:320,height:740});
  await captureAtlas('en');
  await tap('#atlas-tabs [data-pane="2"]');
  await captureAtlas('en-sources');
  await tap('#language-atlas [data-section="0"]');
  await captureAtlas('en-tones');
  await tap('#atlas-tabs [data-pane="0"]');
  await page.selectOption('#ui-language','zh');await ready('knowledge');
  await page.setViewportSize({width:390,height:844});
 }
 await back('home');
 pass('Language reference, grammar links, grouped Husi readings and sources');
 if(process.env.QA_FOCUS==='knowledge'){
  assert.deepEqual(errors,[]);assert.deepEqual(badAssets,[]);return;
 }
 if(await page.locator('.academy-destinations').count()){
  for(const view of ['words','knowledge','corpus','mobile','keyboard']){
   await tap('.academy-destinations [data-view="'+view+'"]');await ready(view);
   await back('home');
  }
  pass('Home directory opens each reader and survives Back');
 }
 for(const view of ['words','knowledge','grammar','notation','history','corpus','home']){
  await nav(view);
  assert((await page.locator('#main').innerText()).length>40,view+' content');
 }
 await back('corpus');
 await page.goForward();await ready('home');
 pass('All mobile navigation targets, browser Back and Forward');

 const renderCounts=await page.evaluate(async()=>{
  await loadAllCorpusEvidence();
  const groups=[['sources',D.sources,sourceDetail],['corpus',D.corpus,corpusDetail],['comparisons',D.reconstructions,reconstructionDetail]],counts={};
  for(const [kind,records,renderDetail] of groups){
   for(const record of records){const html=renderDetail(record);if(!html||html.includes('data-save=')||html.includes('id="save-note"'))throw Error(kind+' detail failed: '+record.id);}
   counts[kind]=records.length;
  }
  return counts;
 });
 pass('All detail renderers: '+JSON.stringify(renderCounts));

 await nav('words');
 await page.locator('#query').fill('here');await tap('[data-search-language="en"]');
 await page.waitForSelector('.word-card');
 assert.equal(await page.evaluate(()=>state.searchLanguage),'en');
 const meanings=await page.locator('.word-card-meaning').allTextContents();
 assert(meanings.some(x=>/here/.test(x)));
 assert(meanings.every(x=>/\bhere\b/.test(x)),'every hit has a matching sense');
 assert(!meanings.some(x=>/English.*here/.test(x)),'editorial notes do not create false matches');
 assert.equal(await page.locator('.word-card-english').first().evaluate(el=>[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim()),'here','exact gloss ranks first');
 const searchURL=page.url();
 await nav('history');await back('knowledge');await back('words');
 assert.equal(await page.inputValue('#query'),'here');
 assert.equal(await page.evaluate(()=>state.searchLanguage),'en');
 assert.deepEqual(await page.locator('.word-card-meaning').allTextContents(),meanings);
 await page.reload();await ready('words');
 assert.equal(await page.inputValue('#query'),'here');
 assert.equal(page.url(),searchURL);
 pass('Search scope and results survive Back and reload; here excludes there');

 const wordId=await page.locator('.word-card-content').first().getAttribute('data-open');
 await tap('.word-card-content');await detailReady(wordId);
 const detailHeading=await page.locator('#detail-body h1').first().innerText();
 await page.goBack();await closed();await ready('words');
 assert.equal(await page.inputValue('#query'),'here');
 await page.goForward();await detailReady(wordId);
 assert.equal(await page.locator('#detail-body h1').first().innerText(),detailHeading);
 await close();
 pass('Back closes details before leaving the list; Forward restores details');

 await nav('words');await tap('#browse-all-words');
 await tap('.filter-disclosure>summary');
 await page.locator('[data-filter="dialect"]').selectOption({index:1});
 await tap('.pager button:last-child');
 await page.waitForFunction(()=>state.page===2);
 const filters=await page.evaluate(()=>({dialect:state.dialect,page:state.page}));
 const listIds=await page.locator('.word-card-content').evaluateAll(items=>items.map(el=>el.dataset.open));
 await page.evaluate(()=>window.scrollTo({top:Math.min(800,document.documentElement.scrollHeight-innerHeight),behavior:'instant'}));
 const savedY=await page.evaluate(()=>scrollY);
 // Dispatch the same navigation action without scrolling the static mobile menu into view.
 await page.locator('aside nav [data-view="corpus"]').dispatchEvent('click');await ready('corpus');await back('words');
 assert.deepEqual(await page.evaluate(()=>({dialect:state.dialect,page:state.page})),filters);
 assert.deepEqual(await page.locator('.word-card-content').evaluateAll(items=>items.map(el=>el.dataset.open)),listIds);
 await page.waitForFunction(y=>Math.abs(scrollY-y)<3,savedY);
 await page.reload();await ready('words');
 assert.deepEqual(await page.evaluate(()=>({dialect:state.dialect,page:state.page})),filters);
 pass('Dictionary filters, pagination, list contents and scroll restore');

 await nav('corpus');
 const collections=await page.locator('[data-corpus-collection]').evaluateAll(items=>items.map(el=>el.dataset.corpusCollection));
 assert(collections.includes('xu-tujia-annotated-texts'),'annotated book collection is available');
 assert(collections.length>=4,'existing corpus collections remain available');
 let delayedCorpusReads=0;
 const delayedCorpus=async route=>{delayedCorpusReads++;await new Promise(resolve=>setTimeout(resolve,250));await route.continue();};
 await page.route('**/prepared/corpus-entries/**',delayedCorpus);
 for(const collection of collections){
  await tap('[data-corpus-collection="'+collection+'"]');
  await page.waitForSelector('.corpus-card-content[data-open]');
  const collectionURL=page.url();
  await page.reload();await ready('corpus');
  assert.equal(await page.evaluate(()=>state.corpusCollection),collection);
  const corpusId=await page.locator('.corpus-card-content[data-open]').first().getAttribute('data-open');
  await tap('.corpus-card-content[data-open]');await detailReady(corpusId);
  await page.waitForFunction(()=>!document.querySelector('#detail-body [role="status"]'));
  assert((await page.locator('#detail-body').innerText()).length>50);
  assert.equal(await page.locator('#note,#save-note,.bookmark').count(),0);
  await page.goBack();await closed();
  assert.equal(page.url(),collectionURL);
  await tap('[data-corpus-collection=""]');
 }
 await page.unroute('**/prepared/corpus-entries/**',delayedCorpus);
 assert.equal(delayedCorpusReads,collections.length,'each reloaded collection hydrates its selected record after the delayed response');
 pass('All corpus collections, their readers, collection deep links and Back');

 await nav('history');
 const comparisonEntry='#history-lexicon .h-gloss-btn:visible';
 await page.locator(comparisonEntry).first().waitFor();
 const comparisonId=await page.locator(comparisonEntry).first().getAttribute('data-open');
 await tap(comparisonEntry);await detailReady(comparisonId);
 await page.locator('dialog[open] .history-flow-wrap').waitFor();await close();
 await nav('home');
 const homeButtons=page.locator('.academy-search-scope button');
 if(await homeButtons.count()){
  assert.equal(await homeButtons.count(),2);
  await tap('button[name=academy-scope][value=home]');
  assert(await page.locator('#query').evaluate(el=>el===document.activeElement));
  await page.locator('#query').fill('水');
  await tap('button[name=academy-scope][value=words] .tujia-ui');
  await ready('words');assert.equal(await page.inputValue('#query'),'水');await back('home');
  await page.locator('#query').fill('water');
  await page.locator('#query').press('Enter');
  await page.waitForSelector('[data-results="history"]');
  await back('home');
 }
 await page.locator('#query').fill('water');
 await tap(await homeButtons.count()?'button[name=academy-scope][value=home]':'#search-form button');
 await page.waitForSelector('[data-results="history"]');
 await tap('[data-results="history"]');await ready('history');
 assert.equal(await page.inputValue('#query'),'water');
 await back('home');assert.equal(await page.inputValue('#query'),'water');
 await nav('home');
 pass('Historical comparison and cross-page global search');

 await visit('#grammar/north/101/1','grammar');
 const ref=page.locator('.grammar-article .grammar-citation').first();
 const target=await ref.getAttribute('data-footnote-target'),grammarURL=page.url();
 await ref.tap();
 assert.equal(await page.locator('[id="'+target+'"]').isVisible(),true);
 assert.equal(page.url(),grammarURL);
 await page.reload();await ready('grammar');
 assert.equal(await page.evaluate(()=>state.grammarSection),'101.1');
 await tap('.chapter-pagination a[rel="next"]');
 assert.equal(await page.evaluate(()=>state.grammarSection),'101.2');
 await back('grammar');assert.equal(await page.evaluate(()=>state.grammarSection),'101.1');
 await tap('[data-grammar-dialect="south"]');
 assert.equal(await page.evaluate(()=>state.grammarDialect),'south');
 await back('grammar');assert.equal(await page.evaluate(()=>state.grammarDialect),'north');
 pass('Grammar chapter/dialect navigation, footnotes, reload and chapter history');

 const chapters=await page.evaluate(()=>Object.entries(DIALECT_GRAMMARS).flatMap(([dialect,list])=>list.map(ch=>({dialect,id:ch.id}))));
 for(const chapter of chapters){
  await page.evaluate(c=>{location.hash='grammar/'+c.dialect+'/'+c.id;},chapter);
  await page.waitForFunction(c=>state.view==='grammar'&&state.grammarDialect===c.dialect&&state.chapter===c.id,chapter);
  assert((await page.locator('.grammar-article').innerText()).length>30,chapter.dialect+'/'+chapter.id);
 }
 pass('All '+chapters.length+' north/south chapter deep links react to hash changes');

 await visit('#grammar/north/9','grammar');
 assert.equal(await page.locator('[data-grammar-query]').count(),0);
 await visit('#grammar/north/101/1','grammar');
 await page.goto(new URL('guides/verbs.html',base).href);await ready('grammar');
 assert.equal(await page.evaluate(()=>state.chapter),'104');
 await back('grammar');assert.equal(await page.evaluate(()=>state.chapter),'101');
 pass('Legacy continuous-reading guide redirects to current grammar and Back restores the reading page');

 for(const [hash,view] of [['#saved','home'],['#topics','home'],['#sources','home'],['#not-a-page','home'],['#grammar/north/999','grammar']]){
  await visit(hash,view);
  assert(!/999|undefined|NaN/.test(await page.locator('h1').first().innerText()));
 }
 pass('Removed routes, unknown routes and invalid chapters fall back safely');

 await nav('notation');
 const notationSources=await page.locator('#notation-source option').evaluateAll(items=>items.map(el=>el.value));
 for(const value of notationSources){
  await page.locator('#notation-source').selectOption(value);
  assert((await page.locator('#main').innerText()).length>100);
 }
 await tap('#main [data-open="brassett-2006"]');await detailReady('brassett-2006');await close();
 pass('All '+notationSources.length+' transcription source selectors and source detail');
 await notationHistoryChecks();

 for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  for(const lang of ['zh','en']){
   await page.selectOption('#ui-language',lang);
   for(const view of ['home','words','knowledge','grammar','notation','history','corpus']){
    await nav(view);
    if(view==='knowledge'){
     await tap('#atlas-tabs [data-pane="2"]');
     await tap('#language-atlas [data-section="0"]');
     assert(await atlas.locator('table.north').evaluate(el=>el.getBoundingClientRect().right<=innerWidth),lang+' tones at '+width);
     await tap('#atlas-tabs [data-pane="0"]');
    }
    if(view==='words'&&await page.locator('.filter-disclosure:not([open])').count())await tap('.filter-disclosure>summary');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,lang+' '+view+' overflows at '+width);
    const menu=page.locator('aside nav>.sections');
    const compact=width<=900&&await menu.count();
    if(view==='home'&&await menu.count()){
     const links=page.locator('.academy-destinations>:visible');
     assert.equal(await links.count(),6);
     if(compact){
      assert.equal(await menu.locator('summary').isVisible(),false);
      assert.equal(await page.locator('aside>.brand').isVisible(),false);
      assert.deepEqual(await page.locator('#main>:visible').evaluateAll(items=>items.map(el=>el.className)),['hero']);
      assert.equal(await page.locator('.hero>:visible:not(.hero-brand,.sub,form,.home-quote-slot,.academy-destinations),.site-footer:visible').count(),0);
      assert(await page.locator('.hero .hero-brand').isVisible());
      assert(await page.locator('.hero .sub').isVisible());
      assert(await page.locator('.hero #home-quote').isVisible());
      assert(await page.locator('.hero #query').isVisible());
      const labels=items=>items.map(el=>{
       const label=el.querySelector('span').cloneNode(true);
       const spelling=label.querySelector('[data-ui-tujia]');
       spelling.remove();
       return [label.textContent.trim(),spelling.textContent.trim()];
      });
      assert.deepEqual(await links.evaluateAll(labels),await page.locator('aside nav>button:not(:first-child),aside nav>a').evaluateAll(labels));
      assert.equal(await links.evaluateAll(items=>items.some(el=>el.scrollWidth>el.clientWidth+1)),false);
     }
    }
    if(compact&&view!=='home'){
     const visible=await page.locator('aside nav>button:visible,aside nav>a:visible').evaluateAll(items=>items.map(el=>el.dataset.view));
     assert.deepEqual(visible,['home',navItem(view)]);
     const overview=page.locator('aside nav>button[data-view=home]');
     assert.equal((await overview.locator('.ui-secondary').innerText()).trim(),lang==='zh'?'总览':'Overview');
     const left=await overview.boundingBox(),current=await page.locator('aside nav>.active').boundingBox();
     assert(current.x-left.x-left.width>=20,'space between overview and current tab at '+width);
     assert.equal(await menu.getAttribute('open'),null);
     await menu.locator('summary').tap();
     await menu.locator('button').first().waitFor();
     assert.equal(await menu.locator('button:visible,a:visible').count(),7);
     assert.equal(await menu.locator('.active').getAttribute('data-view'),navItem(view));
    }
    const navClipped=await page.locator('aside nav button, aside nav a.nav-repo-link').evaluateAll(items=>items.some(b=>b.scrollWidth>b.clientWidth+2));
    assert.equal(navClipped,false,lang+' navigation clips at '+width);
    if(compact&&view!=='home'){
     await page.keyboard.press('Escape');
     assert.equal(await menu.getAttribute('open'),null);
    }
    const hiddenFilterLabels=await page.locator('.filters select:visible').evaluateAll(items=>items.flatMap(el=>{
     const text=el.selectedOptions[0]?.label?.trim()||'',css=getComputedStyle(el),canvas=document.createElement('canvas'),context=canvas.getContext('2d');
     context.font=css.font;
     const room=el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight),required=Math.min(72,context.measureText(text).width);
     return !text||room+1<required?[{filter:el.dataset.filter,text,width:el.clientWidth,textRoom:room,required}]:[];
    }));
    assert.deepEqual(hiddenFilterLabels,[],lang+' '+view+' filter labels have visible text space at '+width+'px');
   }
  }
 }
 pass('84 page/language/viewport combinations (320–1280 px) without page overflow or arrow-only filter labels');
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  await page.evaluate(()=>{document.documentElement.style.fontSize='150%'});
  for(const lang of ['zh','en']){
   await page.selectOption('#ui-language',lang);
   for(const view of ['home','words','corpus']){
    await nav(view);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,lang+' '+view+' 1.5x overflows at '+width);
   }
  }
 }
 await page.evaluate(()=>{document.documentElement.style.fontSize=''});
 pass('Mobile 1.5x large-font check (320 & 390 px, zh/en, home/words/corpus) without overflow');
 for(const width of [320,390,1280]){
  // Isolate the keyboard iframe from the previous reader's history and memory.
  await page.close();
  page=await newPage();
  await page.setViewportSize({width,height:844});
  await visit('#keyboard','keyboard');
  await page.reload();await ready('keyboard');
  await page.selectOption('#ui-language','zh');
  assert.equal(await page.locator('aside .nav-repo-link + [data-view="keyboard"]').count(),1);
  const keyboardTitle=await page.locator('.keyboard-view .eyebrow [data-ui-tujia="keyboard"]').textContent();
  assert.match(keyboardTitle,/^(cīcī hǎ-niěxī|cixcix har-nierxix)$/u);
  const frame=page.frameLocator('.keyboard-frame');
  const voicePanel=frame.locator('#voicePanel');
  await frame.locator('#engineLoad').waitFor({state:'hidden'});
  await voicePanel.waitFor({state:'visible'});
  assert.equal(await frame.locator('#voiceMode').count(),0);
  assert.equal(await voicePanel.locator('#voiceRecord').isEnabled(),true);
  const note=frame.locator('#result');
  await note.evaluate(async el=>{
   const deadline=performance.now()+30000;
   while(!Object.getOwnPropertyDescriptor(el,'value')?.set){
    if(performance.now()>=deadline)throw Error('Keyboard note editor did not initialize');
    await new Promise(done=>setTimeout(done,25));
   }
   el.value='';el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await note.click();
  await frame.locator('#keys [data-letter="g"]').click();
  assert.equal(await frame.locator('.pending-text').textContent(),'g');
  const glyphFits=await frame.locator('#keyboardPanel').evaluate(async panel=>{
   const doc=panel.ownerDocument;
   await doc.fonts.ready;
   const key=panel.querySelector('[data-letter="g"]');
   const label=[...panel.querySelectorAll('#candidates .word strong')].find(el=>el.textContent==='g');
   const ctx=doc.createElement('canvas').getContext('2d');
   return [key,label].every(el=>{
    if(!el)return false;
    const style=doc.defaultView.getComputedStyle(el);
    ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ink=ctx.measureText('g');
    const height=parseFloat(style.lineHeight);
    return ink.actualBoundingBoxDescent>0&&height>=ink.actualBoundingBoxAscent+ink.actualBoundingBoxDescent+4&&el.scrollHeight<=el.clientHeight+1;
   });
  });
  assert.equal(glyphFits,true,'g fits its key and candidate label at '+width+'px');
  await frame.locator('#noteBackspace').click();
  assert.equal(await frame.locator('#draft').inputValue(),'');
  assert.equal(await frame.locator('#preeditPreview').isVisible(),false);
  await frame.locator('#keys [data-letter="a"]').click();
  await frame.locator('#toneKeys button').nth(1).click();
  assert.equal(await frame.locator('.pending-text').textContent(),'á');
  await frame.locator('#toneKeys button').nth(3).click();
  assert.equal(await frame.locator('.pending-text').textContent(),'à');
  await frame.locator('#draft').press('1');
  assert.match(await frame.locator('#result').textContent(),/à$/u);
  await frame.locator('#noteBackspace').click();
  assert.equal(await note.textContent(),'');
  await frame.locator('#ipaMode').click();
  assert.equal(await voicePanel.isVisible(),true);
  await frame.locator('#ipa-shortcuts').setChecked(false);
  const dictionaries=frame.locator('.ipa-toolbar select');
  assert.equal(await dictionaries.inputValue(),width===320?'3':'2');
  await dictionaries.selectOption('1');
  const grayKey=frame.locator('.initial-grid [data-symbol="f"].ipa-unattested');
  await grayKey.click();
  assert.equal(await frame.locator('.pending-text').textContent(),'f');
  await frame.locator('#noteBackspace').click();
  assert.equal(await frame.locator('#draft').inputValue(),'');
  assert.equal(await frame.locator('#preeditPreview').isVisible(),false);
  await dictionaries.selectOption('2');
  await frame.locator('.initial-grid [data-symbol="ħ"]:not(.ipa-unattested)').waitFor();
  await frame.locator('.initial-grid [data-symbol="ȵ"]:not(.ipa-unattested)').waitFor();
  await frame.locator('.initial-grid [data-symbol="ħ"]').click();
  assert((await frame.locator('#candidates .word strong').allTextContents()).some(form=>form.length>1&&form.startsWith('ħ')));
  await frame.locator('#noteBackspace').click();
  await frame.locator('.initial-grid [data-symbol="ʕ"]').click();
  const southernH=(await frame.locator('#candidates .word strong').allTextContents()).map(form=>form.normalize('NFD')).filter(form=>form!=='ʕ');
  assert(southernH.length&&southernH.every(form=>/^ħ[iyeɪʏøɨʉ]/u.test(form)));
  await frame.locator('#noteBackspace').click();
  assert.equal(await frame.locator('.initial-grid [data-symbol="ʕ"]').count(),1);
  assert.equal(await frame.locator('.vowel-plot [data-symbol="ʉ"]').count(),1);
  assert.deepEqual(await frame.locator('.vowel-plot .vowel-extra-key .ipa-glyph').allTextContents(),['ɿ','m̩','ŋ̍']);
  await frame.locator('.ipa-initials [data-symbol="k"]').click();
  await frame.locator('.initial-grid [data-symbol="ʰ"]').click();
  await frame.locator('.vowel-plot [data-symbol="a"]').click();
  await frame.locator('#ipa-nasal').click();
  await frame.locator('.ipa-tone-row [data-symbol="²¹"]').click();
  assert.equal(await frame.locator('.pending-text').textContent(),'kʰã²¹');
  await frame.locator('#draft').press('1');
  await frame.locator('#ipa-shortcuts').setChecked(true);
  await frame.locator('#draft').pressSequentially('kheo~:55');
  assert.equal(await frame.locator('.pending-text').textContent(),'kʰɤ̃⁵⁵');
  await frame.locator('.vowel-plot [data-symbol="ʉ"]').click();
  await frame.locator('#noteBackspace').click();
  assert.equal(await frame.locator('.pending-text').textContent(),'kʰɤ̃⁵⁵');
  const layout=await frame.locator('#play').evaluate(async panel=>{
   const doc=panel.ownerDocument;
   await doc.fonts.ready;
   const keys=[...panel.querySelectorAll('.ipa-chart button,.ipa-tones button')].map(el=>el.getBoundingClientRect());
   const overlap=keys.some((a,i)=>keys.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
   const toneKeys=[...panel.querySelectorAll('.ipa-tone-row .key')];
   const toneBoxes=toneKeys.map(el=>el.getBoundingClientRect());
   const toneRows={};
   toneBoxes.forEach((box,index)=>(toneRows[box.top]??=[]).push(toneKeys[index].dataset.symbol));
   const aspirate=panel.querySelector('.initial-grid [data-symbol="ʰ"]').getBoundingClientRect();
   const nasal=panel.querySelector('#ipa-nasal').getBoundingClientRect();
   const toneLayout=aspirate.right<=nasal.left&&toneBoxes.every(box=>box.width>=26&&box.height>=32);
   const editor=doc.querySelector('#result').getBoundingClientRect(),draft=doc.querySelector('#preeditPreview').getBoundingClientRect();
   const voice=panel.querySelector('#voicePanel').getBoundingClientRect(),dock=panel.querySelector('#inputDock').getBoundingClientRect();
   return {overlap,toneLayout,toneRows:Object.values(toneRows),voiceBelowKeyboard:voice.height>0&&voice.top>=dock.bottom,overflow:doc.documentElement.scrollWidth>doc.defaultView.innerWidth+1,aligned:editor.left===draft.left&&editor.top===draft.top&&editor.width===draft.width,font:doc.fonts.check('16px "Charis SIL"','kʰɤ̃⁵⁵')};
  });
  assert.deepEqual(layout,{overlap:false,toneLayout:true,toneRows:[['⁵⁵','²¹','⁵³','³⁵','³³','¹³']],voiceBelowKeyboard:true,overflow:false,aligned:true,font:true},'keyboard at '+width+'px');
  if(width===390){
   const mic=voicePanel.locator('#voiceRecord');
   const held=await mic.evaluate(async element=>{
    const win=element.ownerDocument.defaultView;
    Object.defineProperty(win.navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
    win.MediaRecorder=class {
     static isTypeSupported(type){return type==='audio/webm'}
     state='inactive';
     mimeType='audio/webm';
     start(){this.state='recording'}
     stop(){
      this.state='inactive';
      queueMicrotask(()=>{
       this.ondataavailable({data:new Blob(['test audio'],{type:this.mimeType})});
       this.onstop();
      });
     }
    };
    const fetch=win.fetch.bind(win);
    win.voiceTestRequests=0;
    win.fetch=(url,options)=>{
     if(!url.startsWith('https://tujianlp-tujia-asr-demo.ms.show/gradio_api/call/transcribe'))return fetch(url,options);
     if(options?.method==='POST'){
      win.voiceTestRequests++;
      return Promise.resolve(new Response('{"event_id":"recording-test"}'));
     }
     return Promise.resolve(new Response('event: complete\ndata: [{"ok":true,"text_sup":"a⁵⁵"}]\n\n'));
    };
    element.setPointerCapture=()=>{};
    element.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true,button:0}));
    await Promise.resolve();
    return {state:element.dataset.state,requests:win.voiceTestRequests,status:element.ownerDocument.querySelector('#voiceStatus').textContent};
   });
   assert.equal(held.state,'recording',JSON.stringify(held));
   assert.equal(held.requests,0);
   await page.waitForTimeout(350);
   await mic.evaluate(element=>element.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,pointerType:'touch',isPrimary:true,button:0})));
   await voicePanel.locator('#voiceRaw').waitFor({state:'attached'});
   await voicePanel.locator('#voiceRecord[data-state=idle]').waitFor();
   assert.equal(await voicePanel.locator('#voiceRaw').textContent(),'a⁵⁵');
   assert.equal(await mic.evaluate(element=>element.ownerDocument.defaultView.voiceTestRequests),1);
   assert.equal(await voicePanel.locator('#voiceRun').isVisible(),false);
  }
 }
 pass('Tujia keyboard tones, IPA, number selection, layout and press-to-record with automatic transcription on release');
 assert.deepEqual(errors,[],'Unhandled browser errors');
 assert.deepEqual(badAssets,[],'Required application assets must load');
 console.log(JSON.stringify({engine,checks:checks.length,browserErrors:errors,failedAssets:badAssets},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));});

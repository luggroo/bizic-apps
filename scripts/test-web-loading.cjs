// Prepared-site browser checks for selective loading, retries and navigation races.
const selectTab=require('./select-tab.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const preparedCore=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared/core.json.gz'))));
const wordCount=preparedCore.words.length;
const pages=fs.readFileSync(path.join(root,'index.html'),'utf8').includes('desktop/reader.js');
const batches=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared/home.json.gz'))))._wordBatches;
// A shared source records both forms, but the two articles own different examples.
const dryForms=['w687','han-tujia-181-e925cb6aaefec4'].map(id=>
 JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared/entries',id+'.json.gz')))));
assert.deepEqual(dryForms.map(w=>w.notations.ipa.map(r=>r.text)),[['ka²¹'],['a⁵³ka²¹','a⁵⁵ka²¹','a⁵³ka³³']]);
assert(dryForms[0].examples.some(e=>e.zh==='口干'));
assert(dryForms[1].examples.some(e=>e.zh==='干柴'));
assert(!dryForms[0].examples.some(e=>dryForms[1].examples.some(other=>other.zh===e.zh)));
let restGate;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html',file=path.resolve(root,name.endsWith('/')?name+'index.html':name);
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 try{
  let body=fs.readFileSync(file);const ext=path.extname(file);res.setHeader('Content-Type',types[ext]||'application/octet-stream');
  if(['.html','.js','.css','.json','.svg'].includes(ext)&&req.headers['accept-encoding']?.includes('gzip')){body=zlib.gzipSync(body);res.setHeader('Content-Encoding','gzip');}
  if(restGate&&name==='prepared/'+batches.rest.file+'.json.gz'){
   res.writeHead(200);const split=Math.floor(body.length/2);
   res.write(body.subarray(0,split));restGate.then(()=>res.end(body.subarray(split)));return;
  }
  res.writeHead(200);res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404).end()}
});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const executablePath=process.env.CHROMIUM_EXECUTABLE||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
 const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 const failures=[],textRequests=[];
 const page=async(options={})=>{const p=await browser.newPage({viewport:{width:390,height:844},...options});p.setDefaultTimeout(30000);p.on('pageerror',e=>failures.push(e.message));p.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/text/'))textRequests.push(r.url())});return p;};
 try{
  {
   const phone=await page({isMobile:true,hasTouch:true});
   await phone.goto(base+'#words');
   const cards=phone.locator('#word-results .word-card-content');
   await cards.first().waitFor();
   const ids=()=>cards.evaluateAll(rows=>rows.map(row=>row.dataset.open));
   const checkDiscovery=async()=>{
    assert.equal(new Set(await ids()).size,12);
    for(const kind of ['longshan','yangchao','wanmipo','south']){
     assert(await cards.locator('.variety-'+kind).count()>=2,'discovery quota for '+kind);
    }
   };
   await checkDiscovery();
   await phone.waitForFunction(n=>D.words.length===n,wordCount);
   // The same ranked result serves another page, but never new controls,
   // a replacement index or records whose details have just been hydrated.
   assert(await phone.evaluate(()=>{
    const saved=state,words=D.words,north=spellingDisplay,south=southernDisplay;
    try{
     state={...DEFAULT_STATE,view:'words',q:'水'};
     let last=orderedWordResults(desktopView());
     state.page=2;
     if(orderedWordResults(desktopView())!==last)return false;
     const changed=()=>{const next=orderedWordResults(desktopView()),ok=next!==last;last=next;return ok;};
     for(const [key,value] of [['searchLanguage','zh'],['q','ta'],['exact',true],['pos','noun'],['dialect','北部'],['category','其他'],['sourceFilter',D._wordSourceFilters[0]],['hideWholeLoans',true],['scheme','ipa']]){
      state[key]=value;if(!changed())return false;
     }
     spellingDisplay=north==='accent'?'ye':'accent';if(!changed())return false;
     southernDisplay=south==='accent'?'poj':'accent';if(!changed())return false;
     D.words=words.slice(0,3000);if(!changed())return false;
     invalidateWordResults();return changed();
    }finally{D.words=words;state=saved;spellingDisplay=north;southernDisplay=south;invalidateWordResults();}
   }),'ranked cache follows controls, spelling, replacement batches and hydration');
   const first=await ids();
   await phone.locator('#shuffle-words').click();
   await checkDiscovery();
   assert((await ids()).every(id=>!first.includes(id)));
   for(const [query,expected] of [['lò','w1421'],['ló','w1419'],['lǒ','w1420'],['lo','w1419']]){
    await phone.locator('#query').fill(query);await phone.locator('#query').press('Enter');
    await phone.waitForFunction(([q,id])=>state.q===q&&document.querySelector('.word-card-content')?.dataset.open===id,[query,expected]);
   }
   await phone.locator('#query').fill('水');await phone.locator('#query').press('Enter');
   const expected=await phone.evaluate(()=>rankedWords(D.words.filter(wordMatches)).map(w=>w.id));
   // The raw reader follows score order. Pages additionally groups tied hits by
   // locality. Verify both pages against the wide layout and the actual hit set.
   let order=expected;
   if(pages){
    const mobileFirst=await ids();
    await cards.first().tap();
    const toggle=phone.locator('dialog[open] [data-pages]');
    const pageLink=phone.locator('dialog[open] .example-page.on-demand a').first();
    await toggle.waitFor();
    assert(!await pageLink.isVisible());
    await toggle.tap();
    assert(await pageLink.isVisible());
    await toggle.tap();
    assert(!await pageLink.isVisible());
    await phone.locator('#close').tap();
    await phone.waitForSelector('dialog[open]',{state:'hidden'});
    await phone.setViewportSize({width:1280,height:844});
    const initial=await ids();
    await phone.locator('.pager button').last().click();
    const second=await ids();
    await phone.locator('.pager button').first().click();
    await phone.setViewportSize({width:390,height:844});
    order=initial.concat(second);
    assert.deepEqual(mobileFirst,initial);
    assert.equal(new Set(order).size,32);
    assert(order.every(id=>expected.includes(id)));
    assert.equal(order[0],'han-tujia-640-1157158f6b8876');
    assert(await phone.locator('.match-heading').first().isVisible());
    assert.equal(await phone.locator('aside>nav').evaluate(nav=>getComputedStyle(nav).scrollbarWidth),'none');
    assert.match(await phone.locator('body>aside').evaluate(el=>getComputedStyle(el).backgroundImage),/taitai\.webp/);
   }
   assert.deepEqual(await ids(),order.slice(0,16));
   assert.equal(await phone.locator('.pager span').innerText(),'1 / '+Math.ceil(expected.length/16));
   await cards.locator('.word-card-heading .word-class-abbr').first().waitFor();
   assert.equal(await cards.locator('.word-card-meaning .word-class-abbr').count(),0);
   const sizes=()=>cards.first().evaluate(row=>['.word-card-title','.word-ipa','.word-card-meaning','.variety-pill'].map(sel=>parseFloat(getComputedStyle(row.querySelector(sel)).fontSize)));
   const normal=await sizes();
   await phone.addStyleTag({content:'html{font-size:150%}'});
   assert((await sizes()).every((size,i)=>size>normal[i]));
   assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await phone.locator('.pager button').last().click();
   assert.deepEqual(await ids(),order.slice(16,32));
   if(pages){
    await selectTab(phone,'home','tap');
    await phone.locator('.academy-destinations a').tap();
    await phone.waitForURL(/translation\.html/);
    await phone.locator('.sections>summary').tap();
    await phone.locator('.sections .nav-entry.active').waitFor();
    assert.equal(await phone.locator('.sections a:visible').count(),7);
    assert.equal(await phone.locator('.sections a[href$="#knowledge"] .tujia-ui').textContent(),'bíxí mǒ áhxī');
    assert.equal(await phone.locator('.sections a[href$="#grammar"],.sections a[href$="#notation"],.sections a[href$="#history"]').count(),0);
    await phone.locator('.sections a').first().tap();
    await phone.locator('.academy-destinations').waitFor();
    assert.equal(new URL(phone.url()).origin,new URL(base).origin);
   }
   await phone.close();
  }
  // Pages finishing adds the responsive view. A raw, data-only test fixture
  // exercises the shared reader without that optional layer.
  if(pages){
   const desktop=await page();
   await desktop.setViewportSize({width:1366,height:844});
   const complete=()=>desktop.waitForFunction(n=>D?.words.length===n&&!SitePages.pending&&document.querySelector('#word-results .word-card'),wordCount);
   await desktop.goto(base);
   const dictionary=desktop.locator('button[name=academy-scope][value=words]');
   const global=desktop.locator('button[name=academy-scope][value=home]');
   await global.waitFor();
   assert.equal(await desktop.locator('#search-form button').count(),2);
   const left=await dictionary.boundingBox(),right=await global.boundingBox();
   assert(left.x+left.width<right.x&&left.y===right.y&&left.width===right.width);
   const colors=btn=>btn.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.color]});
   assert.notEqual((await colors(dictionary))[0],(await colors(global))[0],'global search is visually primary');
   assert.equal((await colors(global))[1],'rgb(255, 255, 255)');
   assert.notEqual((await colors(dictionary))[1],'rgb(255, 255, 255)');
   await desktop.locator('#query').fill('牛');
   await dictionary.click();
   await complete();
   assert.equal(await desktop.inputValue('#query'),'牛');
   await desktop.goBack();
   for(const action of ['click','Enter','example']){
    await global.waitFor();
    await desktop.locator('#query').fill('水');
    if(action==='click')await global.click();
    else if(action==='Enter')await desktop.locator('#query').press('Enter');
    else await desktop.locator('.hero [data-query="水"]').click();
    await desktop.locator('[data-results=words]').waitFor();
    assert.equal(await desktop.inputValue('#query'),'水');
    await desktop.goBack();
   }
   // Full-site search uses the same compact gloss as dictionary results.
   await desktop.goto(base);
   await global.waitFor();
   await desktop.locator('#query').fill('好');
   await desktop.locator('#query').press('Enter');
   await desktop.locator('#global-words .word-card-meaning').first().waitFor();
   // The progressive search can replace the first batch between locator calls.
   // Inspect all attached cards in a single layout pass after the final batch.
   await desktop.waitForFunction(n=>D.words.length===n&&!SitePages.pending,wordCount);
   const clamps=await desktop.evaluate(()=>Array.from(document.querySelectorAll('#global-words .word-card-meaning'), el=>getComputedStyle(el).webkitLineClamp));
   assert(clamps.length>0 && clamps.every(value=>value==='2'), 'two-line glosses: '+JSON.stringify(clamps));
   assert(await desktop.evaluate(()=>{
    const w=D.words.find(w=>chineseGlossItems(w.zh).length>6&&chineseGlossItems(w.zh).includes('好'));
    if(!w)return false;
    const preview=wordCardGloss(w);
    return preview.startsWith('好')&&preview.includes('…')&&preview.length<w.zh.length;
   }),'global results retain the matching meaning without listing every sense');
   await desktop.goto(base+'?id=w323#words?q=船');
   await complete();
   const tags=desktop.locator('#detail[open] .entry-heading .localities .variety-pill');
   await tags.first().waitFor();
   assert.deepEqual(await tags.allTextContents(),['北•龙山','保靖']);
   assert.equal(await desktop.locator('#detail .entry-heading .localities').getAttribute('title'),'龙山福石、保靖沙沙、保靖厦');
   const resultTags=await desktop.locator('#word-results .variety-pill').allTextContents();
   assert(resultTags.includes('南•泸溪潭溪')&&resultTags.includes('北•龙山福石'));
   assert(!resultTags.some(text=>/^[南北]部/.test(text)));
   assert.match(await tags.last().evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
   assert.deepEqual(await desktop.locator('[data-open=w323] .variety-pill').allTextContents(),['北•龙山','保靖']);
   assert.deepEqual(await desktop.evaluate(()=>{
    const root=document.createElement('div');
    root.innerHTML=desktopReader.badges(W['yubao-60756-v-0016']);
    return [...root.querySelectorAll('.variety-pill')].map(el=>el.textContent);
   }),['北•保靖沙沙','厦']);
   assert.deepEqual(await desktop.evaluate(()=>{
    const saved=D.wordAliases;
    const from=Object.keys(ENTRY_VARIETIES)[0];
    const label=id=>desktopReader.badges({id}).includes('class="localities"');
    try{
     D.wordAliases={[from]:'fixture-first'};
     const first=label('fixture-first');
     D.wordAliases={[from]:'fixture-next'};
     return [first,label('fixture-first'),label('fixture-next')];
    }finally{D.wordAliases=saved}
   }),[true,false,true],'localities follow a replacement alias table of the same size');
   assert.equal(await desktop.evaluate(()=>Object.entries(ENTRY_VARIETIES).every(([id,points])=>{
    const w=W[id];
    if(!w)return false;
    if(w.id!==id)return true;
    const root=document.createElement('div');
    root.innerHTML=desktopReader.badges(w);
    return root.querySelectorAll('.variety-pill').length===2&&
     root.querySelector('.localities').title.split('、').length===points.length;
   })),true);
   await desktop.locator('#close').click();
   await desktop.goto(base+'#words?q=水');
   await complete();
   const top=desktop.locator('#word-results .word-card-content').first();
   assert.equal(await top.getAttribute('data-open'),'han-tujia-640-1157158f6b8876');
   await top.click();
   const example=desktop.locator('#detail[open] .example-page.on-demand').first();
   await example.waitFor({state:'attached'});
   const opacity=()=>example.evaluate(el=>getComputedStyle(el).opacity);
   await desktop.mouse.move(5,5);
   assert.equal(await opacity(),'0');
   await example.locator('..').hover();
   assert.equal(await opacity(),'1');
   await desktop.locator('.reading-evidence>summary').click();
   await desktop.locator('[data-order="source"]').click();
   assert(await desktop.locator('[data-records="source"] .source-word-record').first().isVisible());
   await desktop.setViewportSize({width:390,height:844});
   await desktop.waitForSelector('#detail[open][data-presentation=modal] .reading-evidence[open]');
   assert(await desktop.locator('[data-records="source"] .source-word-record').first().isVisible());
   assert(await desktop.locator('#detail[open] .word-entry-examples').isVisible());
   await desktop.locator('#close').click();
   assert(await desktop.locator('.match-heading').first().isVisible());
   assert.equal(await desktop.inputValue('#query'),'水');
   await desktop.setViewportSize({width:320,height:740});
   // The long reading can use spare space beside a short gloss.
   await desktop.locator('#query').fill('狗尾草');
   await desktop.locator('#query').press('Enter');
   const longForm=desktop.locator('#word-results [data-open="w829"]');
   await longForm.waitFor();
   assert(await longForm.evaluate(row=>{
    const head=row.querySelector('.word-card-heading').getBoundingClientRect();
    const ipa=row.querySelector('.word-ipa').getBoundingClientRect();
    const meaning=row.querySelector('.word-card-meaning').getBoundingClientRect();
    return head.width>row.clientWidth*.4&&ipa.right<meaning.left&&row.scrollWidth<=row.clientWidth;
   }),'a long IPA may grow past 40% without obscuring the gloss');
   // Mixed queries must show both languages without losing entries across pages.
   await desktop.goto(base+'#words?q=Go');await complete();
   const sections=desktop.locator('#word-results .match-languages>section');
   const labels=sections.locator('h2>span');
   assert.deepEqual(await labels.allTextContents(),['土家语词形','英语释义']);
   const only=sections.locator('header a');
   assert.deepEqual(await only.allTextContents(),['只逻土话','只逻英语']);
   const checkScopeLink=async(link,lang)=>{
    const source=desktop.url(),q=await desktop.inputValue('#query');
    assert(await link.evaluate(a=>a.pathname===location.pathname&&a.search===location.search),'switch scope without reloading the dictionary');
    await link.click();
    await desktop.waitForFunction(lang=>state.view==='words'&&state.searchLanguage===lang&&!SitePages.pending,lang);
    assert.equal(await desktop.inputValue('#query'),q);
    assert.equal(await desktop.evaluate(()=>state.page),1);
    assert.equal(await sections.count(),0);
    await desktop.waitForSelector('#word-results .word-card-content');
    assert(await desktop.evaluate(lang=>[...document.querySelectorAll('#word-results .word-card-content')].every(row=>wordSearchScore(W[row.dataset.open],lang)>0),lang));
    await desktop.goBack();
    await desktop.waitForSelector('.match-languages header a');
    assert.equal(desktop.url(),source);
   };
   await checkScopeLink(only.first(),'tujia');
   await checkScopeLink(only.last(),'en');
   assert.deepEqual(await sections.evaluateAll(list=>list.map(s=>s.querySelectorAll('.word-card').length)),[8,8]);
   assert.match(await sections.last().locator('.word-card-meaning').first().innerText(),/\bgo\b/i);
   await sections.first().locator('button[data-jump-match]').click();
   assert(await sections.last().locator('h2').evaluate(h=>h===document.activeElement&&h.getBoundingClientRect().y>=0&&h.getBoundingClientRect().y<innerHeight));
   assert(await desktop.evaluate(()=>{
    const items=D.words.filter(wordMatches),page=desktopReader.groupResults(items);
    const ids=new Set(),root=document.createElement('div');
    for(let i=0;i<items.length;i+=16){
     root.innerHTML=page(i,16);
     const rows=root.querySelectorAll('.word-card-content');
     if(rows.length!==Math.min(16,items.length-i))return false;
     for(const row of rows)ids.add(row.dataset.open);
    }
    return ids.size===items.length&&items.every(w=>ids.has(w.id));
   }),'all matching records must be reachable exactly once');
   await desktop.locator('#ui-language').selectOption('en');
   await desktop.waitForSelector('html[lang=en]');
   assert.deepEqual(await labels.allTextContents(),['Tujia forms','English meanings']);
   assert.deepEqual(await only.allTextContents(),['Tujia only','English only']);
   assert(await desktop.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(await desktop.evaluate(()=>{
    const title=document.querySelector('aside .brand').getBoundingClientRect();
    const tools=document.querySelector('.shell>header').getBoundingClientRect();
    return title.right<=tools.left;
   }),'language tools must not obscure the English title');
   await desktop.setViewportSize({width:1280,height:844});
   const [forms,meanings]=await sections.evaluateAll(list=>list.map(s=>s.getBoundingClientRect().toJSON()));
   assert(forms.right<meanings.left&&forms.top===meanings.top);
   for(const lang of ['en','tujia']){
    await desktop.locator('[data-search-language='+lang+']').click();
    assert.equal(await sections.count(),0);
    assert(await desktop.evaluate(lang=>[...document.querySelectorAll('#word-results .word-card-content')].every(row=>wordSearchScore(W[row.dataset.open],lang)>0),lang));
   }
   await desktop.goto(base+'#home?q=go');
   await desktop.waitForSelector('#global-words .match-languages .word-card');
   assert.equal(await desktop.locator('#global-words .match-languages>section').count(),2);
   assert.equal(await desktop.locator('#global-words .word-card').count(),8);
   const previewLinks=desktop.locator('#global-words .match-languages header a');
   await checkScopeLink(previewLinks.last(),'en');
   await checkScopeLink(previewLinks.first(),'tujia');
   await desktop.close();
  }
  for(const width of [390,1280]){
   const p=await page();await p.setViewportSize({width,height:844});
   await p.goto(base+'#words?q='+encodeURIComponent('白'));
   const cards=p.locator('#word-results .word-card');
   await cards.first().waitFor();
   const white=cards.filter({hasText:'ǎsǐ'}).first();
   await white.waitFor();
   const property=white.locator('[data-pos-inline="property"]');
   assert.equal(await property.innerText(),'性质词');
   assert.equal(await p.locator('select[data-filter="pos"] option[value="property"]').textContent(),'性质词 / Property word');
   const [headBaseline,posBaseline]=await property.evaluate(label=>{
    const head=label.closest('.word-card-heading').querySelector('.word-card-title');
    return [head,label].map(node=>{
     const marker=document.createElement('span');
     marker.style.cssText='display:inline-block;width:0;height:0';
     node.append(marker);
     const baseline=marker.getBoundingClientRect().bottom;
     marker.remove();
     return baseline;
    });
   });
   assert.equal(headBaseline,posBaseline);
   assert.equal(await cards.locator('.word-card-heading').evaluateAll(rows=>rows.every(row=>row.querySelectorAll('.ipa-reading').length<=1)),true);
   const main=await white.locator('.ipa-reading').innerText();
   await white.locator('button').click();
   await p.waitForSelector('dialog[open] .entry-main-ipa');
   assert.equal(await p.locator('dialog[open] [data-pos-class="property"]').innerText(),'性质词（动／形待定）');
   assert.equal(await p.locator('.entry-main-ipa .ipa-reading').innerText(),main);
   assert(await p.locator('.entry-readings .ipa-reading').count()>1);
   await p.locator('#close').click();
   await p.goto(base+'?id=w2181#words?q='+encodeURIComponent('三'));
   await p.waitForSelector('dialog[open] .sense-link');
   await p.locator('dialog[open] .sense-link').first().click();
   await p.waitForSelector('.sense-overview');
   assert.deepEqual(await p.locator('.sense-block h3').allTextContents(),['龙山福石','保靖沙沙','保靖厦']);
   assert.equal(await p.locator('.sense-block .sense-current').count(),3);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await p.locator('.sense-row').count(),15);
   await p.reload();await p.waitForSelector('.sense-overview');
   await p.locator('.sense-row').filter({hasText:'峡谷'}).click();await p.waitForSelector('dialog[open] .entry-gloss');
   assert.match(await p.locator('.entry-gloss').innerText(),/峡谷/);
   await p.goBack();await p.waitForSelector('dialog[open]',{state:'hidden'});
   const northRegion=pages?'北':'北部';
   for(const q of ['so55','suo53','sō']){
    await p.locator('#query').fill(q);await p.locator('#query').press('Enter');
    await p.waitForSelector('#word-results .sense-link');
    assert.match(await p.locator('#word-results .sense-link small').first().innerText(),new RegExp('^'+northRegion+' ·'));
    await p.locator('#word-results .sense-link').first().click();await p.waitForSelector('.sense-block');
    assert.equal(await p.locator('.sense-row').count(),15);
   }
   await p.locator('#query').fill('三');await p.locator('#query').press('Enter');
   await p.waitForSelector('.word-card-content[data-open="w2181"]');
   assert.equal(await p.locator('.word-card-content[data-open="w2181"] .variety-pill').count(),pages?2:3);
   assert.equal(await p.locator('#word-results .sense-link').count(),0);
   await p.locator('#query').fill('Ga');await p.locator('#query').press('Enter');
   const links=p.locator('#word-results .sense-link');
   await links.first().waitFor();
   assert.equal(await links.count(),4);
   assert.equal(await links.filter({hasText:northRegion}).count(),3);
   const readings=(await links.allTextContents()).join(' ');
   for(const form of ['gā','gá','gǎ','gà','ga /ka³³/'])assert(readings.includes(form),form);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await p.locator('#query').fill('gá');await p.locator('#query').press('Enter');
   assert.equal(await links.count(),1);
   assert.match(await links.innerText(),/gá/);
   for(const [query,shared,excluded] of [['lie21','stedt-rn-289377','w51'],['liě','stedt-rn-289377','w51'],['liē','stedt-rn-289377','w52'],['qié','w1827','yubao-60757-v-1121'],['qiē','w1827','stedt-rn-288969'],['gǎ','w687','han-tujia-181-e925cb6aaefec4'],['àgǎ','han-tujia-181-e925cb6aaefec4','w687']]){
    await p.locator('#query').fill(query);await p.locator('#query').press('Enter');
    await links.filter({hasText:northRegion}).first().click();
    await p.waitForSelector('.sense-overview');
    const ids=await p.locator('.sense-row').evaluateAll(rows=>rows.map(el=>el.dataset.open));
    assert(ids.includes(shared)&&!ids.includes(excluded),query);
    if(query==='gǎ')assert(!/àgǎ|āgǎ/.test(await p.locator('.sense-overview').innerText()));
   }
   let family;
   for(const q of ['hxela','hxélá','hxélā','hxeflaf','hxeflax','hxieflav']){
    await p.locator('#query').fill(q);await p.locator('#query').press('Enter');
    const north=links.filter({hasText:northRegion}).filter({hasNotText:'hxēlā'});
    if(q==='hxela')assert.equal(await links.filter({hasText:'hxēlā'}).count(),1,'x-x remains separate');
    assert.equal(await north.count(),1,q);
    family??=await north.getAttribute('data-senses');
    assert.equal(await north.getAttribute('data-senses'),family,q);
   }
   await links.filter({hasText:northRegion}).click();await p.waitForSelector('.sense-overview');
   const merged=p.locator('.sense-block');
   assert.equal(await merged.count(),2);
   assert.equal(await merged.nth(0).locator('.sense-row').count(),2);
   assert.equal(await merged.nth(1).locator('.sense-row').count(),3);
   for(const form of ['hxélá','hxélā','hxiélà'])assert((await merged.first().innerText()).includes(form));
   // A high-frequency loan-only class follows non-loan classes, even at a
   // higher Mandarin frequency. Check partial and variant flags separately.
   for(const [token,scope] of [['n:han-tujia-47-a66b06cb4e9dce','whole'],['n:w528','component'],['n:w437','mixed'],['n:w684','whole']]){
    await p.goto(base+'#words?senses='+encodeURIComponent(token));
    await p.waitForFunction(t=>state.senses===t&&!!document.querySelector('.sense-block'),token);
    const blocks=p.locator('.sense-block');
    await p.locator('.sense-row [data-loan-scope="'+scope+'"]').first().waitFor();
    if(token==='n:han-tujia-47-a66b06cb4e9dce')assert.match(await blocks.first().locator('.sense-row').last().innerText(),/它.*新借/);
    if(token==='n:w684'){
     const verbs=blocks.nth(1).locator('.sense-row').filter({hasText:/^动词/});
     assert.match(await verbs.last().innerText(),/夹.*新借/);
     assert.equal(await verbs.first().locator('.loan-badge').count(),0);
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   }
   await p.close();
  }
  let p=await page(),requests=[],attempts=0;p.on('request',r=>requests.push(r.url()));
  await p.route('**/prepared/**',route=>route.abort());
  await p.goto(base);await p.waitForFunction(()=>window.fastReady);
  assert.equal(await p.evaluate(()=>D._counts.words),wordCount);
  assert.equal(await p.evaluate(()=>window.HOME_QUOTES_COUNT),100);
  assert((await p.locator('#home-quote .hq-b-tji').innerText()).trim().length>3);
  assert(!requests.some(url=>/\.json\.gz|editorial-notes|grammar-reviewed-data/.test(url)),'home does not request reader data or reader scripts');
  await p.locator('.display-settings > summary').click();
  await p.locator('#spelling-control [data-spelling-display="north"]').selectOption('ye');
  assert.equal(await p.locator('[data-ui-tujia="home"]').first().textContent(),'ger laix xief','home spelling preferences work without reader scripts');
  await p.locator('#spelling-control [data-spelling-display="north"]').selectOption('accent');
  await p.locator('#ui-language').selectOption('en');
  assert((await p.locator('.hero h1').textContent()).includes('Bizic Academy'));
  assert((await p.locator('.hero .sub').textContent()).includes('Tujia Dictionary'));
  if(pages)assert((await p.locator('.academy-destinations [data-view=words]').innerText()).includes('Dictionary'));
  await p.unroute('**/prepared/**');await p.route(/\/prepared\/(?:core|word-search[^/]*|words-\d+)\.json\.gz/,route=>route.abort());
  await selectTab(p,'grammar');await p.waitForSelector('.grammar-reading-title');
  assert.equal(await p.evaluate(()=>D.words.length),0,'grammar opens without the dictionary index');
  await p.close();

  p=await page();requests=[];p.on('request',r=>requests.push(r.url()));
  let releaseIndex;const indexGate=new Promise(resolve=>{releaseIndex=resolve});
  await p.route('**/prepared/word-search-first.*.json.gz*',async route=>{await indexGate;await route.continue()});
  await p.route(/\/(?:editorial-notes|lexical-reviews|word-merge|spelling-boundaries)\.js/,route=>route.abort());
  await p.route(/\/prepared\/(?:entries\/|words-\d+)/,route=>route.abort());
  await p.goto(base+'#words');await p.waitForSelector('#query');
  assert.equal(await p.locator('.word-card').count(),0,'search controls appear while the index is still unavailable');
  await p.locator('#query').fill('水');await p.locator('#query').press('Enter');
  releaseIndex();await p.waitForSelector('.word-card');
  assert.equal(await p.inputValue('#query'),'水');
  assert.equal(await p.evaluate(()=>state.q),'水','a query submitted during the download runs when the index is ready');
  const resultCount=Number((await p.locator('.result-summary > span').innerText()).match(/^[\d,]+/)?.[0].replaceAll(',',''));
  assert(resultCount>0&&resultCount<wordCount,'the queued query filters the dictionary');
  assert((await p.locator('.word-card-meaning').first().innerText()).includes('水'),'the leading result matches the queued query');
  assert.equal(await p.evaluate(()=>D.words.filter(w=>w.attestations).length),0,'search never loads full entries');
  assert(!requests.some(url=>/editorial-notes\.js|lexical-reviews\.js|word-merge\.js|spelling-boundaries\.js|\/prepared\/(?:entries\/|words-\d+)/.test(url)),'entry data and editorial scripts wait for a word to be opened');
  await p.unroute(/\/(?:editorial-notes|lexical-reviews|word-merge|spelling-boundaries)\.js/);
  await p.unroute(/\/prepared\/(?:entries\/|words-\d+)/);
  // The queued query above must work on the first batch. Pin the retry
  // fixture after ranking has incorporated the rest of the dictionary.
  await p.waitForFunction(n=>D.words.length===n&&!SitePages.pending,wordCount);
  assert(await p.evaluate(()=>HOMOPHONE_GROUPS.every(g=>g.every(([,forms])=>
   forms.every(row=>row.every(value=>!(/\p{Script=Han}/u.test(value))))))),'only phonetic keys may skip the Han homophone lookup');
  assert(!requests.some(url=>url.includes('/prepared/catalogue.')),'word cards and filters use source summaries');
  assert(await p.evaluate(()=>D._wordSourceFilters.every(id=>S[id]?.title)),'every source filter has its label');
  // Entry history may fetch the catalogue after the title is visible.
  // Delay its response to verify the entry itself does not depend on it.
  let releaseCatalogue;const catalogueGate=new Promise(resolve=>{releaseCatalogue=resolve});
  await p.route('**/prepared/catalogue.json.gz*',async route=>{await catalogueGate;await route.continue()});
  const opened=await p.locator('.word-card-content').first().getAttribute('data-open');
  const expected=await p.evaluate(id=>W[id]._entry,opened);attempts=0;
  await p.route('**/prepared/entries/'+expected+'.json.gz*',route=>++attempts===1?route.fulfill({status:503,body:'busy'}):route.continue());
  await p.locator('.word-card-content').first().click();await p.waitForSelector('dialog[open] h1.word');
  releaseCatalogue();
  assert.equal(attempts,2,'the selected entry retries a transient failure');
  assert.equal(await p.evaluate(()=>D.words.filter(w=>w.attestations).length),1,'only the selected entry is hydrated');
  assert(!requests.some(url=>/\/prepared\/words-\d+/.test(url)),'opening a word does not download a 200-word bundle');
  await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
  await p.locator('.word-card-content').first().click();await p.waitForSelector('dialog[open] h1.word');
  assert.equal(attempts,2,'reopening the selected word reuses its loaded entry');
  await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
  const second=await p.locator('.word-card-content').nth(1).getAttribute('data-open');
  const secondEntry=await p.evaluate(id=>W[id]._entry,second);let corruptCalls=0;
  await p.route('**/prepared/entries/'+secondEntry+'.json.gz*',route=>++corruptCalls===1?route.fulfill({status:200,contentType:'application/json',body:'{"id":"wrong-entry"}'}):route.continue());
  await p.locator('.word-card-content').nth(1).click();await p.waitForSelector('#detail-body [data-open="'+second+'"]');
  assert.equal(await p.evaluate(id=>W[id].id,second),second,'a mismatched entry never overwrites the selected word');
  await p.locator('#detail-body [data-open="'+second+'"]').click();await p.waitForSelector('dialog[open] h1.word');
  assert.equal(corruptCalls,2,'manual retry evicts a mismatched cached entry');
  assert.equal(await p.evaluate(()=>D.words.filter(w=>w.attestations).length),2);
  assert(!requests.some(url=>/\/(?:editorial-notes|lexical-reviews|word-merge|spelling-boundaries|ui-translations)\.js/.test(url)),'individual entries include their own notes without loading full review tables');
  const individualReads=requests.filter(url=>/\/prepared\/entries\//.test(url)).length;
  await p.evaluate(()=>loadAllWordEvidence());
  assert.equal(await p.evaluate(()=>D.words.filter(w=>w._chunk!==undefined||!w.attestations).length),0,'full export hydrates every original source record');
  assert.equal(requests.filter(url=>/\/prepared\/entries\//.test(url)).length,individualReads,'full export uses bulk files instead of thousands of individual requests');
  await p.close();

  p=await page();let releaseDraft;const draftGate=new Promise(resolve=>{releaseDraft=resolve});
  await p.route('**/prepared/word-search-first.*.json.gz*',async route=>{await draftGate;await route.continue()});
  await p.goto(base+'#words');await p.waitForSelector('#query');await p.locator('#query').fill('尚未提交的搜索');
  releaseDraft();await p.waitForSelector('.word-card');assert.equal(await p.inputValue('#query'),'尚未提交的搜索');await p.close();

  // Interrupt the background tier, then stream half of its retry. Bytes in
  // flight and parsed, searchable entries must remain distinct in the UI.
  p=await page();requests=[];p.on('request',r=>requests.push(r.url()));
  let attemptsRest=0,finishRest;restGate=new Promise(resolve=>{finishRest=resolve});
  await p.route('**/prepared/word-search-rest.*.json.gz*',route=>++attemptsRest===1?route.fulfill({status:404,body:'unavailable'}):route.continue());
  await p.goto(base+'?lang=en#words');await p.waitForSelector('[data-retry-words]:visible');
  assert.equal(await p.evaluate(()=>D.words.length),batches.first.count);
  assert.match(await p.locator('#word-load').innerText(),/Searchable entries/);
  await p.locator('#query').fill('我');await p.locator('[data-search-language=zh]').click();
  const common=await p.locator('.word-card-content').first().getAttribute('data-open');
  await p.locator('.word-card-content').first().click();await p.waitForSelector('dialog[open] h1.word');
  await p.evaluate(id=>window.priorityWord=W[id],common);
  await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
  // Find a real gloss present only in the second tier, including spelling variants.
  const readyIds=new Set(await p.evaluate(()=>D.words.map(w=>w.id)));
  const readySenses=new Set(preparedCore.words.filter(w=>readyIds.has(w.id)).flatMap(w=>w._search.chinese));
  const rare=preparedCore.words.find(w=>!readyIds.has(w.id)&&/^[\p{Script=Han}]{3,6}$/u.test(w.zh)&&!readySenses.has(w.zh));
  assert(rare);
  await p.locator('.filter-disclosure summary').click();await p.locator('#exact').check();
  await p.locator('#query').fill(rare.zh);await p.locator('[data-search-language=zh]').click();
  assert.match(await p.locator('.empty').innerText(),/entries loaded so far/);
  assert(await p.locator('#export-words').isDisabled());
  await p.locator('[data-retry-words]').click();await p.locator('#query').fill('unfinished input');
  await p.locator('#query').evaluate(input=>{window.originalQuery=input;input.setSelectionRange(2,7)});
  const percent=Math.floor(100*(batches.first.bytes+Math.floor(batches.rest.bytes/2))/(batches.first.bytes+batches.rest.bytes));
  await p.waitForFunction(percent=>document.querySelector('#word-load progress').value===percent,percent);
  assert.equal(await p.evaluate(()=>D.words.length),batches.first.count);
  const historyLength=await p.evaluate(()=>history.length);
  finishRest();restGate=null;
  await p.waitForSelector('.word-card-content[data-open="'+rare.id+'"]');
  await p.locator('#word-load').waitFor({state:'detached'});
  assert.deepEqual(await p.evaluate(()=>[originalQuery===document.querySelector('#query'),originalQuery===document.activeElement,
   originalQuery.value,originalQuery.selectionStart,originalQuery.selectionEnd,state.q,state.exact,state.searchLanguage,
   document.querySelector('.filter-disclosure').open,history.length]),[true,true,'unfinished input',2,7,rare.zh,true,'zh',true,historyLength]);
  assert.equal(await p.evaluate(id=>W[id]===priorityWord&&!!W[id].attestations,common),true);
  assert.deepEqual(await p.evaluate(()=>D.words.map(w=>w.id)),preparedCore.words.map(w=>w.id));
  assert(await p.locator('#export-words').isEnabled());
  assert.equal(attemptsRest,2);
  assert(!requests.some(url=>/word-search\.json/.test(url)),'the full legacy index is never fetched as a third download');
  assert.equal(requests.filter(url=>url.includes(batches.first.file)).length,1);
  await p.locator('[data-search-language=zh]').click();
  assert.equal(await p.locator('#word-load').count(),0,'searching again after completion keeps the progress indicator off');
  await p.close();

  // Reject a bad final alias after every row has been decoded. Neither
  // the first batch nor a later retry may see a partially published ID map.
  p=await page();
  const rest=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',batches.rest.file+'.json.gz'))));
  rest.wordAliases.invalid='not-a-real-word';
  const lastId=rest.columns[rest.keys.indexOf('id')].at(-1);
  await p.route('**/prepared/word-search-rest.*.json.gz*',route=>route.fulfill({body:zlib.gzipSync(JSON.stringify(rest))}),{times:1});
  await p.goto(base+'#words?q=水');await p.waitForSelector('[data-retry-words]:visible');
  assert.deepEqual(await p.evaluate(id=>[D.words.length,!!W[id],!!D.wordAliases.invalid],lastId),[batches.first.count,false,false]);
  await p.locator('[data-retry-words]').click();
  await p.waitForFunction(id=>W[id]?.id===id,lastId);
  assert.equal(await p.evaluate(()=>D.words.length),wordCount);
  await p.close();

  p=await page();let finishGlobal;const globalGate=new Promise(resolve=>{finishGlobal=resolve});
  await p.route('**/prepared/word-search-rest.*.json.gz*',async route=>{await globalGate;await route.continue()});
  const sourceRequests=[];
  p.on('request',request=>{if(request.url().includes('/prepared/source-'))sourceRequests.push(request.url())});
  await p.goto(base+'#home?q='+encodeURIComponent(rare.zh));
  await p.waitForSelector('#global-words .empty');
  assert.equal(await p.evaluate(()=>D.words.length),batches.first.count);
  assert.match(await p.locator('#global-summary').innerText(),/词汇 0\+/);
  assert(await p.locator('#word-load progress').isVisible());
  finishGlobal();await p.waitForSelector('#global-words .word-card');
  await p.locator('#word-load').waitFor({state:'detached'});
  assert(!((await p.locator('#global-summary').innerText()).includes('0+')));
  assert.deepEqual(sourceRequests,[]);
  assert.equal(await p.locator('#main .source-row,[data-results=sources]').count(),0);
  assert.doesNotMatch(await p.locator('#global-summary').innerText(),/文献|sources/i);
  await p.locator('#global-words [data-results=words]').click();
  await p.waitForSelector('#word-results .word-card');
  assert.equal(await p.locator('#word-load').count(),0,'returning to the fully loaded dictionary keeps the progress indicator off');
  await p.close();

  // Cold links using a pre-merge ID from the second tier resolve canonically.
  const old=Object.keys(preparedCore.wordAliases).find(id=>!readyIds.has(preparedCore.wordAliases[id]));
  p=await page();await p.goto(base+'?id='+encodeURIComponent(old)+'#words');
  await p.waitForSelector('dialog[open] h1.word');
  assert.equal(await p.evaluate(()=>currentDetail),preparedCore.wordAliases[old]);await p.close();

  p=await page();let invalidIndexCalls=0;
  await p.route('**/prepared/word-search-first.*.json.gz*',route=>++invalidIndexCalls===1?route.fulfill({status:200,contentType:'application/json',body:'{"format":2,"columns":[]}'}):route.continue());
  await p.goto(base+'#words');await p.waitForSelector('#retry-page');
  assert.equal(await p.evaluate(()=>D.words.length),0,'invalid data leaves the existing word registry intact');
  await p.locator('#retry-page').click();await p.waitForSelector('.word-card');assert.equal(invalidIndexCalls,2,'invalid index data is evicted before manual retry');await p.close();

  for(const [route,selector] of [['corpus','.corpus-card'],['history','#history-lexicon .h-gloss-btn:visible']]){
   p=await page();await p.goto(base+'#'+route);await p.waitForSelector(selector);
   assert.equal(await p.evaluate(()=>D.words.length),0,route+' does not load the dictionary index');await p.close();
  }
  p=await page();await p.goto(base+'?id=brassett-2006#sources');await p.waitForSelector('dialog[open] .grammar-summary');await p.close();

  const bookId='129i49OLgzuSONFwWnK20mUjMJ5vH86FF';
  p=await page();await p.goto(base+'?id='+bookId);
  const book=p.locator('dialog[open]');
  await book.getByRole('heading',{name:/汉土家语词典/}).waitFor();
  assert.match(await book.getByRole('link',{name:/打开原书/}).getAttribute('href'),/1GzYirwm4E_uQ1-SJ1w1ACDvHQ1ec56m8/);
  assert.match(await book.getByRole('link',{name:/打开校订词表/}).getAttribute('href'),new RegExp(bookId));
  await book.getByRole('button',{name:'检索本来源词条'}).click();
  await p.waitForSelector('.word-card');assert.equal(await p.locator('[data-filter="sourceFilter"]').inputValue(),bookId);
  await p.goto(base+'?id=han-tujia-1-147110326e87a8#words');
  await p.locator('dialog[open]').getByText(pages?'记音与出处':'出处与原记音',{exact:true}).click();
  if(pages)await p.locator('dialog[open] [data-order="source"]').click();
  const citation=p.locator('dialog[open] .entry-sources [data-source-id="'+bookId+'"]');
  await citation.locator('summary').click();
  assert.match(await citation.locator('.citation-title').innerText(),/汉土家语词典/);
  assert.equal(await p.locator('dialog[open] .entry-sources a').count(),0);
  await p.close();

  p=await page();requests=[];p.on('request',r=>requests.push(r.url()));
  await p.goto(base+'#corpus');await p.waitForSelector('.corpus-card');
  assert.equal(await p.evaluate(()=>D.corpus.filter(c=>c.text||c.blocks).length),0,'the corpus opens with a catalogue, without transcripts');
  assert(!requests.some(url=>/\/prepared\/corpus(?:-search)?\.json\.gz|\/corpus-entries\/|content-translations\.js|ui-translations\.js/.test(url)),'Chinese corpus browsing does not preload texts or English prose');
  await p.locator('[data-corpus-collection="tlp-longshan"]').click();
  await p.locator('.corpus-card-content[data-open]').first().click();await p.waitForSelector('dialog[open] .external-text-block');
  assert.equal(await p.evaluate(()=>D.corpus.filter(c=>!c._corpusEntry).length),1,'opening a text hydrates only that text');
  await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
  await selectTab(p,'corpus');await p.locator('#query').fill('哭嫁歌');await p.locator('#query').press('Enter');await p.waitForFunction(()=>!SitePages.pending);
  assert.equal(requests.filter(url=>/\/corpus-search\.json\.gz/.test(url)).length,1,'full-text search loads its small index when queried');
  assert.equal(await p.evaluate(()=>D.corpus.filter(c=>!c._corpusEntry).length),1,'search leaves other transcripts unloaded');await p.close();

  // Corpus search returns direct hits and finds text in both reader styles on mobile.
  p=await page();await p.goto(base+'#corpus');await p.waitForSelector('.corpus-card');
  await p.locator('#query').fill('双数');await p.locator('#query').press('Enter');
  await p.waitForSelector('.corpus-search-hit');
  assert(await p.locator('.corpus-card-content[data-open="tlp-longshan-euphemisms-01"]').count(),'matched Longshan text appears directly');
  await p.locator('.corpus-card-content[data-open="tlp-longshan-euphemisms-01"]').click();
  await p.waitForSelector('dialog[open] #corpus-text');
  assert(await p.locator('#detail-corpus-search #within').isVisible(),'finder is immediately accessible in the header');
  assert.equal(await p.locator('#within').evaluate(node=>!!node.closest('.dialog-head')),true,'finder stays in the sticky dialog toolbar');
  assert(await p.locator('#corpus-text mark[data-corpus-match]').count()>0,'incoming query highlights text');
  await p.locator('#within').fill('sUanx');await p.locator('#within').press('Enter');
  assert(await p.locator('#corpus-text mark[data-corpus-match]').count()>0,'case-insensitive romanization search');
  assert((await p.locator('#within-count').innerText()).includes('/'),'hit count is shown');
  await p.locator('#within').fill('not-present-anywhere');await p.locator('#within').press('Enter');
  assert.equal(await p.locator('#corpus-text mark[data-corpus-match]').count(),0);
  assert.equal(await p.locator('#within-next').isDisabled(),true);
  await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
  await p.evaluate(()=>openDetail('c1.1'));await p.waitForSelector('dialog[open] #source-text',{state:'attached'});
  assert(await p.locator('#detail-corpus-search #within').isVisible(),'Brassett finder is above the transcript');
  const lyricNeedle=await p.locator('.lyric-tujia').first().evaluate(node=>(node.textContent.match(/[a-z]{3,}/i)||[])[0]);
  assert(lyricNeedle,'a visible lyric has searchable romanization');
  await p.locator('#within').fill(lyricNeedle);await p.locator('#within-find').click();
  assert(await p.locator('#lyric-window mark[data-corpus-match]').count()>0,'search highlights the readable transcript');
  assert.equal(await p.locator('#source-text mark[data-corpus-match]').count(),0,'hidden source copy is not searched twice');
  await p.locator('#detail').evaluate(node=>node.scrollTop=650);
  assert(await p.locator('#detail-corpus-search #within').isVisible(),'finder remains accessible when scrolled down');
  await p.locator('#within').fill('1.1.1: 自我介绍');await p.locator('#within-find').click();
  assert(await p.locator('#source-text mark[data-corpus-match]').count()>0,'fallback searches original intro text');
  assert.equal(await p.locator('#source-text').evaluate(node=>node.closest('details').open),true,'fallback expands original text');
  await p.close();

  p=await page();requests=[];p.on('request',r=>requests.push(r.url()));
  await p.goto(base+'#history');
  {
   const tab=name=>p.locator(`[data-h-phon="${name}"]`).click();
   const sound=(col,value)=>p.locator(`[data-h-col="${col}"][data-h-pkey="${value}"]`);
   const ids=()=>p.locator('#history-lexicon .h-gloss-btn:visible').evaluateAll(nodes=>nodes.map(b=>b.dataset.open).sort());
   const count=()=>p.locator('.history-active-chips b').innerText();
   await p.locator('.phon-node').first().waitFor();
   const all=await count();
   const clear=p.locator('#history-reset-phon');
   assert.equal(await clear.count(),0);
   await sound('pbz','*oC').click();
   const closed=await ids();
   assert(closed.includes('pbz-all-134')&&!closed.includes('pbz-all-126'),'dragon has *oC, boat has *o');
   await sound('pbz','*oC').press('Space');
   assert.equal(await count(),all);
   await sound('pbz','*o').click();
   const open=await ids();
   assert(open.includes('pbz-all-126')&&!open.includes('pbz-all-134'));
   await sound('pbz','*oC').click();
   assert.deepEqual(await ids(),[...new Set([...open,...closed])].sort(),'one column unions without duplicates');
   await sound('south','u').first().click();
   assert.deepEqual(await sound('south','u').evaluateAll(nodes=>nodes.map(n=>n.ariaPressed)),['true','true']);
   assert(!(await ids()).includes('pbz-all-134'),'Southern u excludes dragon');
   await sound('pnt','*u').click();
   await tab('tone');
   await sound('pbz','*1L').click();
   await tab('init');
   await sound('pbz','*b').click();
   assert.deepEqual(await ids(),['pbz-all-126','pbz-all-259'],'boat and touch match all three charts');
   await tab('tone');
   await sound('pnt','*A2').click();
   assert.deepEqual(await ids(),['pbz-all-126'],'plain A is not assigned to A2');
   await sound('north','53').click();
   assert.deepEqual(await ids(),['pbz-all-126']);
   await tab('rhyme');
   assert.equal(await p.locator('.phon-pbz [aria-pressed="true"]').count(),2);
   await sound('pnt','*u').click();
   await sound('pnt','*ɔ').click();
   assert.deepEqual(await ids(),[],'a missing intersection keeps the filters active');
   await clear.click();
   assert.equal(await count(),all);
   assert.equal(await clear.count(),0);
   await p.locator('[data-h-tree="pbz"]').click();
   const branchCount=await count();
   await tab('init');
   await sound('pbz','*t').first().click();
   assert(!(await ids()).includes('pbz-new-18'),'plain t excludes aspirated affricates');
   await sound('pbz','*tsʰ').click();
   assert((await ids()).includes('pbz-new-18'));
   await clear.click();
   assert.equal(await count(),branchCount,'clearing chart selections keeps the tree filter');
   await sound('pnt','*dz').first().click();
   await p.locator('#history-reset-all').click();
   assert.equal(await count(),all);
   assert.equal(await clear.count(),0);
   // A fixed-width viewport cannot tell us Android WebView's text zoom.
   // Enlarge the measured font instead to emulate each side of the threshold.
   const zoom=percent=>p.evaluate(percent=>{
     document.querySelector('[data-history-text-probe]').style.fontSize=(16*percent/100)+'px';
     window.dispatchEvent(new Event('resize'));
   },percent);
   const signatures=()=>p.locator('.phon-node').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.dataset.hCol+':'+n.dataset.hPkey))].sort());
   for(const name of ['rhyme','tone','init']){
     await tab(name);
     const before=await signatures();
     await zoom(130);
     await p.locator('.history-phon-chart').waitFor();
     await zoom(150);
     await p.locator('.history-phon-list').waitFor();
     assert.equal(await p.locator('.phon-flow, .history-phylo svg').count(),0);
     assert.deepEqual(await signatures(),before,'every sound remains selectable in large text mode');
     const ids=await p.locator('.phon-node').evaluateAll(nodes=>nodes.map(n=>n.id));
     assert.equal(new Set(ids).size,ids.length,'repeated list sounds have unique focus targets');
     const first=p.locator('.phon-pbz .phon-node').first();
     const value=await first.getAttribute('data-h-pkey');
     await first.click();
     assert((await sound('pbz',value).evaluateAll(nodes=>nodes.map(n=>n.ariaPressed))).every(v=>v==='true'));
     await zoom(200);
     await p.locator('.history-phon-list').waitFor();
     await zoom(100);
     await p.locator('.history-phon-chart').waitFor();
     assert.equal(await sound('pbz',value).first().getAttribute('aria-pressed'),'true','selection survives returning to diagram');
     await clear.click();
     assert.equal(await count(),all);
   }
   await zoom(150);
   await p.locator('[data-h-tree="pbz"]').click();
   assert.equal(await p.locator('[data-h-tree="pbz"]').getAttribute('aria-pressed'),'true');
   await p.locator('#history-reset-all').click();
   await zoom(100);
   await p.locator('.history-phylo svg').waitFor();
  }
  const historyEntry=p.locator('#history-lexicon .h-gloss-btn:visible').first();
  await historyEntry.click();
  await p.locator('dialog[open] .history-flow-wrap').waitFor();
  assert.equal(await p.locator('dialog[open] [data-h-dmode="flow"]').getAttribute('aria-selected'),'true','history detail defaults to flow');
  await p.locator('dialog[open] [data-h-dmode="table"]').click();
  await p.locator('dialog[open] .history-dtable').waitFor();
  await p.locator('dialog[open] [data-h-copy-table]').waitFor();
  await p.locator('dialog[open] [data-h-dmode="flow"]').click();
  await p.locator('dialog[open] .history-flow-wrap').waitFor();
  const textZoom=percent=>p.evaluate(percent=>{
    document.querySelector('[data-history-text-probe]').style.fontSize=(16*percent/100)+'px';
    window.dispatchEvent(new Event('resize'));
  },percent);
  await textZoom(200);
  await p.locator('dialog[open] .history-dtable').waitFor();
  assert.equal(await p.locator('dialog[open] .history-flow-wrap, dialog[open] [data-h-dmode="flow"]').count(),0);
  await p.locator('dialog[open] [data-h-copy-table]').waitFor();
  await textZoom(100);
  await p.locator('dialog[open] .history-flow-wrap').waitFor();
  assert.equal(await p.evaluate(()=>D.words.length),0,'a comparison opens without the dictionary index');
  assert(!requests.some(url=>/word-search|brassett-grammar\.js|grammar-data\.js|grammar-dialects\.js|ui-translations\.js/.test(url)),'Chinese comparison browsing avoids dictionary and grammar payloads');
  assert.equal(await p.locator('[data-comparison-words]').count(),0,'no manual dictionary-links button is needed');
  const dialectLinks=p.locator('dialog[open] a.hf-node.is-link[href*="entry/?id="]');
  assert(await dialectLinks.count()>0,'precomputed entry links render immediately in flow mode');
  await dialectLinks.first().click();
  await p.waitForSelector('dialog[open] h1.word');
  assert(!requests.some(url=>/word-search|entry-aliases/.test(url)),'history links open canonical entries without loading search or alias indexes');
  await p.locator('dialog[open] .word-entry-history .history-flow-wrap').waitFor();
  await textZoom(200);
  await p.locator('dialog[open] .word-entry-history .history-dtable').waitFor();
  assert.equal(await p.locator('dialog[open] .word-entry-history [data-h-wmode="flow"]').count(),0);
  await textZoom(100);
  await p.locator('dialog[open] .word-entry-history .history-flow-wrap').waitFor();
  await p.close();

  p=await page({isMobile:true,hasTouch:true});
  await p.route('**/prepared/word-search*',route=>route.abort());
  await p.goto(base+'?id=pbz-all-55#history');
  const detail=p.locator('dialog[open] #detail-body');
  const xianren='yubao-60756-v-0062';
  const water=detail.locator('a.hf-node[href*="'+xianren+'"]');
  await water.waitFor();
  assert.equal(await detail.locator('h2').innerText(),'水');
  assert.equal(await water.locator('.history-ipa').textContent(),'ʦʰə⁵⁴');
  assert.match(await water.getAttribute('data-tip-zh'),/ʦʰə³³（“打水”中）/);
  assert(!/井|pu²¹|muŋ⁵⁵/.test(await detail.innerText()));
  await water.tap();
  await detail.locator('h1.word').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('id'),xianren);
  await p.goBack();
  await detail.locator('[data-h-dmode="table"]').tap();
  const reading=detail.locator('.history-dtable a[href*="'+xianren+'"]');
  assert.match(await reading.innerText(),/ʦʰə⁵⁴\s+ʦʰə³³（“打水”中）/);
  await p.evaluate(()=>TujiaUI.setLanguage('en'));
  assert.match(await reading.innerText(),/ʦʰə³³ \(in “to get water”\)/);
  await reading.tap();
  await detail.locator('h1.word').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('id'),xianren);
  assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');
  await p.goto(base+'?id=NT0941&lang=zh#history');
  for(const id of ['w417','yubao-60823-v-1325','yubao-60756-v-1325']){
   await detail.locator('a.hf-node[href*="id='+id+'"]').first().waitFor();
  }
  assert.equal(await p.evaluate(()=>R.NT0941.pf),'*tsʰɤᴮ-muᴬ');
  assert.equal(await p.evaluate(()=>R.NT0941.sal||R.NT1855.sal||''),'');
  assert.equal(await p.evaluate(()=>R.NT1855.pf),'*tsʰɤᴮ-muᴬ-tsʰɤᴮ');
  await p.goto(base+'?id=NT1855#history');
  await detail.locator('a.hf-node[href*="yubao-60756-v-1268"]').tap();
  await detail.locator('h1.word').waitFor();
  assert.match(await detail.innerText(),/tsʰaŋ³⁵tsʰə⁵³/);
  await p.close();

  p=await page();requests=[];p.on('request',r=>requests.push(r.url()));let proseAttempts=0;
  await p.route('**/grammar-reviewed-i18n.js*',route=>++proseAttempts===1?route.fulfill({status:503,body:'busy'}):route.continue());
  await p.goto(base+'#grammar');await p.waitForSelector('.grammar-reading-title');
  assert.equal(proseAttempts,0);assert(!requests.some(url=>/ui-translations\.js|content-translations\.js/.test(url)),'Chinese grammar does not preload English prose');
  await p.evaluate(()=>TujiaUI.setLanguage('en'));assert.equal(proseAttempts,2,'English prose loads with retry when English is selected');
  assert.equal(await p.locator('[data-reference-grammar]').getAttribute('data-ui-language'),'en');
  const searchEquivalent=await p.evaluate(()=>{
   for(const d of ['north','south'])for(const mode of ['accent',d==='north'?'ye':'poj']){
    if(d==='north')spellingDisplay=mode;else southernDisplay=mode;
    const cached=grammarSearchPages(d);
    for(const {page,text}of cached){const holder=document.createElement('div');holder.innerHTML=grammarPageHTML(page.ch,page.section?.id||'');if(text!==page.ch.title+' '+(page.section?.title||'')+' '+holder.textContent)return false;}
   }return true;
  });assert(searchEquivalent,'cached search preserves complete rendered text in both dialects and spelling modes');
  await p.evaluate(()=>TujiaUI.setLanguage('zh'));await p.evaluate(()=>TujiaUI.setLanguage('en'));assert.equal(proseAttempts,2,'language toggles reuse loaded prose');
  await p.locator('#query').fill('否定');await p.locator('#query').press('Enter');await p.waitForSelector('.grammar-page-results');
  assert.equal(await p.locator('.grammar-toc-toggle').getAttribute('aria-expanded'),'false','mobile search exposes its results by collapsing the chapter index');await p.close();

  p=await page();attempts=0;
  await p.route('**/grammar-reviewed-data.js*',route=>++attempts===1?route.fulfill({status:503,body:'busy'}):route.continue());
  await p.goto(base+'#grammar/north/101/1');await p.waitForSelector('.grammar-reading-title');assert.equal(attempts,2,'scripts retry a transient failure');await p.close();

  p=await page();attempts=0;
  await p.route('**/prepared/corpus-index.json.gz*',route=>++attempts<=3?route.fulfill({status:503,body:'busy'}):route.continue());
  await p.goto(base+'#corpus');await p.waitForSelector('#retry-page');assert.equal(attempts,3);
  await p.locator('#retry-page').click();await p.waitForSelector('.corpus-collection-card,.corpus-card');assert.equal(attempts,4,'manual retry clears failed dataset promises');await p.close();

  p=await page();await p.route('**/prepared/word-search-first.*.json.gz*',async route=>{await new Promise(done=>setTimeout(done,500));await route.continue();});
  await p.goto(base);await p.waitForFunction(()=>window.fastReady);
  await selectTab(p,'words');await selectTab(p,'grammar');await p.waitForSelector('.grammar-reading-title');
  await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>state.view),'grammar');assert.equal(await p.locator('.word-grid').count(),0,'an old load cannot replace the current page');await p.close();

  p=await page();await p.goto(base+'?id=w7231#words');await p.waitForSelector('dialog[open] h1.word');
  assert((await p.locator('dialog[open] .loan-badge').innerText()).includes('新借'));await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});assert.equal(await p.evaluate(()=>state.view),'words');
  await p.evaluate(()=>scrollTo(0,Math.min(400,document.documentElement.scrollHeight-innerHeight)));
  const savedY=await p.evaluate(()=>scrollY);
  await p.route('**/prepared/corpus-index.json.gz*',async route=>{await new Promise(done=>setTimeout(done,250));await route.continue();});
  await p.locator('aside [data-view="corpus"]').dispatchEvent('click');await p.waitForSelector('.corpus-card');
  await p.goBack();await p.waitForSelector('.word-card');await p.waitForFunction(y=>Math.abs(scrollY-y)<3,savedY);await p.close();

  p=await page();await p.addInitScript(()=>{window.DecompressionStream=undefined});await p.goto(base+'#words');await p.waitForSelector('.word-card');
  assert(await p.evaluate(()=>typeof pako==='object'),'older browsers load the inflater only when needed');await p.close();
  assert.deepEqual(failures,[],'no runtime exceptions across lazy reader routes');
  assert.deepEqual(textRequests,[],'ordinary browsing never fetches the separate text export');
  console.log('PASS: interactive home without datasets, independent grammar, script retries, dataset retry recovery, route races, shared links and lazy gzip fallback.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close());

// Verify crawlable language versions and the real dictionary flow from /en/.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const titles={zh:'土家语词典、语法与语料｜毕兹学堂',en:'Tujia Dictionary, Grammar & Texts | Bizic Academy 毕兹学堂'};
const mount='/bizic-dictionary/';
let server,base=process.env.BASE_URL;
(async()=>{
 if(!base){
  server=http.createServer((req,res)=>{
   const pathname=new URL(req.url,'http://localhost').pathname;
   if(!pathname.startsWith(mount)){res.writeHead(404).end();return;}
   let name=decodeURIComponent(pathname.slice(mount.length));
   if(!name||name.endsWith('/'))name+='index.html';
   const file=path.resolve(root,name);
   if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port+mount;
 }
 const executablePath=process.env.CHROMIUM_EXECUTABLE||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
 const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[],failures=[];
 const ready=p=>p.waitForFunction(()=>window.fastReady&&navigationReady&&!SitePages.pending&&!!document.querySelector('#main h1'),null,{timeout:60000});
 const screenshot=async(p,name)=>{if(process.env.QA_SCREENSHOTS){fs.mkdirSync(process.env.QA_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+'.png'),fullPage:true});}};
 try{
  const nojs=await browser.newContext({javaScriptEnabled:false});
  for(const lang of ['zh','en']){
   const p=await nojs.newPage();await p.goto(base+(lang==='en'?'en/':''));
   assert.equal(await p.title(),titles[lang]);
   assert.equal(await p.locator('#media-switch, .media-switch').count(),0);
   assert.equal(await p.locator('.brand-logo').evaluate(img=>new URL(img.src).pathname),new URL('yangque-logo.svg',base).pathname);
   assert((await p.locator('meta[name=description]').getAttribute('content')).startsWith(lang==='en'?'Search Northern and Southern Tujia vocabulary':'查询北部与南部土家语词汇'));
   assert.equal(await p.locator('html').getAttribute('lang'),lang==='en'?'en':'zh-CN');
   assert((await p.locator('.hero h1').innerText()).includes(lang==='en'?'Bizic Academy':'毕兹学堂'));
   assert(!(await p.locator('.hero h1').innerText()).includes('gě lāi xié'));
   assert((await p.locator('.hero .sub').innerText()).includes(lang==='en'?'Tujia Dictionary, Grammar and Texts':'土家语词典、语法和语料'));
   assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.tujia.biz/'+(lang==='en'?'en/':''));
   assert.equal(await p.locator('link[hreflang=en]').getAttribute('href'),'https://www.tujia.biz/en/');
   assert.equal(await p.locator('link[hreflang="zh-CN"]').getAttribute('href'),'https://www.tujia.biz/');
   assert.equal(await p.locator('link[hreflang="x-default"]').getAttribute('href'),'https://www.tujia.biz/');
   assert.equal(await p.locator('#main .metrics, #main .translation-callout, #main [data-grammar-dialect]').count(),0);
   assert.equal(await p.locator('#home-quote').getAttribute('aria-label'),lang==='en'?'Tujia example sentence':'土家语例句');
   assert.equal((await p.locator('#home-quote .hq-b-next').innerText()).trim(),lang==='en'?'Another':'换一句');
   assert((await p.locator('#home-quote .hq-b-gloss').innerText()).includes(lang==='en'?'moth eyebrow':'初三初四蛾眉夜'));
   assert((await p.locator('#home-quote .hq-b-src').innerText()).includes(lang==='en'?'Northern · Longshan · Proverb':'北部 · 龙山 · 俗语谚语'));
   assert.equal(await p.locator('nav .nav-repo-link').getAttribute('href'),'/translation.html');
   assert.equal(await p.locator('nav .nav-repo-link').getAttribute('target'),null);
   assert((await p.locator('nav .nav-repo-link').innerText()).includes(lang==='en'?'Translation skill':'翻译技能'));
   await p.locator('[data-ui-language-link="'+(lang==='en'?'zh':'en')+'"]').click();
   assert.equal(await p.title(),titles[lang==='en'?'zh':'en']);
   await p.close();
  }
  await nojs.close();console.log('PASS: no-JavaScript titles, descriptions, body, reciprocal hreflang/canonicals and language links');
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{
   const url=new URL(r.url());
   // Optional recordings are checked with HEAD and hidden when absent.
   const optionalMedia=r.status()===404&&r.request().method()==='HEAD'&&url.pathname.startsWith(new URL('media/',base).pathname);
   // The legacy history page references source-map thumbnails not included in
   // every prepared dictionary snapshot. Report them separately from reader loading.
   const sourceMap=r.status()===404&&url.pathname.startsWith(new URL('maps/',base).pathname)&&url.pathname.endsWith('.png');
   if(sourceMap)console.warn('Missing legacy source map thumbnail: '+url.pathname);
   if(r.status()>=400&&url.origin===new URL(base).origin&&!optionalMedia&&!sourceMap)failures.push(r.status()+' '+r.url());
  });
  const requests=[];p.on('request',r=>requests.push(new URL(r.url()).pathname));
  await p.goto(base);await ready(p);await p.evaluate(()=>localStorage.setItem('tujia-ui-language','zh'));
  await p.goto(base+'en/');await ready(p);
  assert.equal(await p.evaluate(()=>TujiaUI.language),'en','explicit English entry overrides a saved Chinese preference');
  assert.equal(await p.title(),titles.en);assert.equal(new URL(p.url()).pathname,new URL('en/',base).pathname);
  assert(!requests.some(url=>url.includes('/prepared/')),'both homepages remain independent of dictionary downloads');
  assert(!requests.some(url=>url.startsWith(new URL('en/',base).pathname)&&/\.(?:js|css|gz)$/.test(url)),'English entry reuses root assets');
  assert.equal(await p.evaluate(()=>window.HOME_QUOTES_COUNT),100);
  await screenshot(p,'home-en-desktop');
   for(const lang of ['zh','en']){
    await p.selectOption('#ui-language',lang);assert.equal(await p.title(),titles[lang]);
    const panel=p.locator('.display-panel');
    assert.equal(await panel.locator('[data-spelling-display]').count(),2);
    assert.doesNotMatch(await panel.textContent(),/图片与音频|Images and audio|null/);
    assert((await p.locator('.hero h1').innerText()).includes(lang==='en'?'Bizic Academy':'毕兹学堂'));
    assert.equal(await p.locator('#query').getAttribute('aria-label'),lang==='en'?'Search':'搜索');
    assert.equal((await p.locator('#home-quote .hq-b-next').innerText()).trim(),lang==='en'?'Another':'换一句');
    const beforeQuote=await p.locator('#home-quote .hq-b-tji').innerText();
    assert(beforeQuote.trim().length>3);
    await p.locator('#home-quote .hq-b-next').click();
    assert.notEqual(await p.locator('#home-quote .hq-b-tji').innerText(),beforeQuote);
    const chipTexts=(await p.locator('.hero .chips button').allInnerTexts()).map(t=>t.trim());
    assert.equal(chipTexts.length,8);
    assert.deepEqual(chipTexts.slice(0,4),lang==='en'?['Water','Negation','Tasha','Wedding laments']:['水','否定','他砂','哭嫁歌']);
    await p.setViewportSize({width:320,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(await p.locator('.academy-destinations').count()){
     const name=lang==='en'?'Example texts':'例句语料';
     const tile=p.locator('.academy-destinations [data-view=corpus]');
     assert(await tile.isVisible());
     assert.equal((await tile.innerText()).trim().split('\n').at(-1),name);
     const captions=p.locator('.academy-destinations > * > span, .academy-search-scope button > span');
     assert.equal(await captions.count(),8);
     assert(await captions.evaluateAll(items=>items.every(el=>el.firstChild.matches?.('.tujia-ui')&&el.firstChild.textContent.trim())));
     assert.equal(await p.locator('aside nav>.sections>summary').isVisible(),false);
    }
    await screenshot(p,'home-'+lang+'-mobile');await p.setViewportSize({width:1280,height:900});
   }
   console.log('PASS: locale preference, reversible pretranslated text/attributes, mobile layout and shared assets');
   await p.goto(base+'en/#words?q='+encodeURIComponent('吃'));await p.waitForSelector('.word-card');await ready(p);
   if(await p.locator('link[href*="desktop/theme.css"]').count()){
    assert.equal(await p.locator('aside a[href*="drive.google.com/drive/folders"]').count(),0);
    assert(await p.evaluate(()=>{
     const bar=document.querySelector('body>aside').getBoundingClientRect();
     const main=document.querySelector('.shell>main').getBoundingClientRect();
     const items=[...document.querySelectorAll('aside>nav>button,aside>nav>a')].map(el=>el.getBoundingClientRect());
     return bar.bottom<=main.top+2 && items.length===7 && items.every((r,i)=>r.width>0 && (!i||r.left>=items[i-1].right-2));
    }),'desktop navigation occupies its own horizontal top bar');
    assert.match(await p.locator('body>aside').evaluate(el=>getComputedStyle(el).backgroundImage),/taitai\.webp/);
   }
   assert.equal(await p.title(),'Tujia Dictionary | Bizic Academy 毕兹学堂');
   const dialects=p.locator('[data-filter=dialect] option');
   assert.deepEqual((await dialects.allTextContents()).slice(1,6).map(text=>text.trim()),['N (Bizi, Miji)','N · Longshan Husi','N · Baojing Sasa','N · Baojing Xia','S · Luxi Tanxi']);
   await p.locator('.word-card-content').first().click();await p.waitForSelector('dialog[open] #detail-body h2');await ready(p);
   const id=new URL(p.url()).searchParams.get('id');assert(id);
   const chinese=await p.locator('[data-ui-language-link=zh]').getAttribute('href');
   assert.equal(new URL(chinese,base).searchParams.get('id'),id);assert(new URL(chinese,base).hash.includes('q='));
   await p.goto(new URL(chinese,base).href);await p.waitForSelector('dialog[open] #detail-body h2');await ready(p);
   assert.equal(await p.evaluate(()=>TujiaUI.language),'zh');assert.equal(new URL(p.url()).searchParams.get('id'),id);
   assert.equal(await p.title(),'土家语词典｜毕兹学堂');
   await p.locator('#close').click();await p.waitForSelector('dialog[open]',{state:'hidden'});
   await p.locator('[data-ui-language-link=en]').click();await p.waitForSelector('.word-card');await ready(p);
   assert.equal(await p.evaluate(()=>state.q),'吃');assert.equal(await p.evaluate(()=>TujiaUI.language),'en');
   const knowledge=p.locator('aside>nav>[data-view=knowledge]'),submenu=p.locator('#knowledge-nav');
   const checkEqualNav=async()=>{
    assert(await p.evaluate(()=>{
     const items=[...document.querySelectorAll('aside>nav>button,aside>nav>a')];
     const widths=items.map(el=>el.getBoundingClientRect().width);
     const knowledge=items.find(el=>el.dataset.view==='knowledge');
     return widths.length===7 && widths.every(w=>w>0&&Math.abs(w-widths[0])<1)
      && ['none','normal'].includes(getComputedStyle(knowledge,'::after').content);
    }),'desktop navigation entries are equally wide without a dropdown arrow');
   };
   await checkEqualNav();
   await p.setViewportSize({width:1024,height:900});await checkEqualNav();
   await p.setViewportSize({width:1280,height:900});
   await knowledge.hover();await submenu.waitFor({state:'visible'});
   assert.deepEqual(await submenu.locator('.ui-secondary').allTextContents(),['Reference grammar','Transliteration guide','Historical comparison']);
   await knowledge.press('ArrowDown');assert.equal(await submenu.locator('a').first().evaluate(a=>a===document.activeElement),true);
   await p.keyboard.press('Escape');await submenu.waitFor({state:'hidden'});
   assert.equal(await knowledge.evaluate(a=>a===document.activeElement),true);
   for(const view of ['grammar','notation','history']){
    await p.mouse.move(10,400);await knowledge.hover();await submenu.waitFor({state:'visible'});
    await submenu.locator('[data-knowledge-view="'+view+'"]').click();await ready(p);
    assert.equal(await p.evaluate(()=>state.view),view);
    assert.equal(new URL(p.url()).pathname,new URL('en/',base).pathname);
    await submenu.waitFor({state:'hidden'});assert.equal(await knowledge.evaluate(el=>el.classList.contains('active')),true);
   }
   await p.selectOption('#ui-language','zh');await ready(p);await p.mouse.move(10,400);await knowledge.hover();await submenu.waitFor({state:'visible'});
   assert.deepEqual(await submenu.locator('.ui-secondary').allTextContents(),['参考语法','记音对应','历史比较']);
   await checkEqualNav();
   await p.setViewportSize({width:390,height:844});await submenu.waitFor({state:'hidden'});
   assert.equal(await knowledge.getAttribute('aria-expanded'),null);
   await p.setViewportSize({width:1280,height:900});await p.selectOption('#ui-language','en');await ready(p);
   console.log('PASS: Desktop reference dropdown, three direct reader routes, keyboard, bilingual labels and mobile breakpoint');
   await p.locator('aside [data-view=knowledge]').click();await p.locator('#atlas-tabs [data-reader=grammar]').click();await p.waitForSelector('.grammar-reading-title');await ready(p);
   assert.equal(new URL(p.url()).pathname,new URL('en/',base).pathname);
   const chapter=p.locator('.grammar-toc a[href^="#grammar/"]').first();
   if(await chapter.count()){await chapter.click();await ready(p);assert.equal(new URL(p.url()).pathname,new URL('en/',base).pathname);}
   await p.locator('aside button[data-view=home]').click();await p.waitForSelector('.hero');await ready(p);
   assert.equal(await p.title(),titles.en);
   assert((await p.locator('.hero h1').innerText()).includes('Bizic Academy'));
   assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
   console.log('PASS: English dictionary query, source detail, linked Chinese/English routes, grammar navigation and return home');
   await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server?.close());

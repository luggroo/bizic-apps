// Exercise the book's collection and migrated entry URLs in the published UI.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const selected=require('../research/baojing-example-selection.json');
const count=selected.subjectObjectRows.length+selected.otherSentenceRows.length+selected.aspectRows.length+selected.otherInflectedRows.length;
const source='1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
let server;
(async()=>{
 let base=process.env.BASE_URL;
 if(!base){
  server=http.createServer((req,res)=>{
   const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';
   const file=path.resolve(root,name);
   if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   try{res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port+'/';
 }
 const executablePath=process.env.CHROMIUM_EXECUTABLE||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
 const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1280,390]){
   const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(60000);
   await page.goto(base+'#corpus');
   const collection=page.locator(`[data-corpus-collection="${source}"]`);
   await collection.waitFor();assert((await collection.innerText()).includes(`${count} 条例句`));
   await collection.click();await page.locator('h1').filter({hasText:'《保靖县土家语实录》'}).waitFor();
   assert((await page.locator('.result-head').innerText()).includes(`${count} 条例句`));
   await page.locator('#query').fill('我认识你');await page.locator('#query').press('Enter');
   const card=page.locator('[data-open="baojing-shilu-2831"]');await card.waitFor();
   assert((await card.innerText()).includes('ŋa⁵⁵ȵi²¹zẽ³⁵tuai⁵⁵'));
   await card.click();await page.locator('dialog[open] #detail-body h2').filter({hasText:'我认识你'}).waitFor();
   const detail=page.locator('#detail-body'),body=await detail.innerText();
   assert(body.includes('我认识你')&&body.includes('原表标音')&&body.includes('第 126 页'));
   assert((await detail.locator('a').getAttribute('href')).endsWith('#page=141'));
   assert.equal(await page.locator('#detail-corpus-search input').count(),0,'a single sentence has no misleading document search');
   await page.goto(base+'?id=baojing-shilu-4002#words');
   await page.locator('dialog[open] #detail-body h2').filter({hasText:'我两都会讲土话'}).waitFor();
   assert((await detail.innerText()).includes('我两都会讲土话'));
   assert((await detail.innerText()).includes('原表标音待核'));
   assert.equal(await detail.locator('.survey-spelling').count(),0,'unverified IPA must not produce spelling');
   const citation=await page.evaluate(()=>corpusCitation(C['baojing-shilu-4002']));
   assert(citation.includes('原表标音待核')&&citation.includes('第 176 页')&&citation.includes('#page=191'));
   assert(!citation.includes('编号 4002'),'the spreadsheet row is not a printed source number');
   await page.goto(base+`#corpus?corpusCollection=${source}`);
   await page.locator('h1').filter({hasText:'《保靖县土家语实录》'}).waitFor();
   assert((await page.locator('.result-head').innerText()).includes(`${count} 条例句`));
   await page.selectOption('#ui-language','en');
   await page.waitForFunction(()=>TujiaUI.language==='en'&&!SitePages.pending);
   assert((await page.locator('.result-head').innerText()).includes(`${count} examples`));
   await page.goto(base+'?lang=en&id=baojing-shilu-4002#words');
   await page.locator('dialog[open] #detail-body h2').filter({hasText:'我两都会讲土话'}).waitFor();
   assert((await detail.innerText()).includes('The source transcription needs checking.'));
   assert((await detail.innerText()).includes('Baojing Tujia Records, page 176'));
   await page.selectOption('#ui-language','zh');
   await page.waitForFunction(()=>TujiaUI.language==='zh'&&!SitePages.pending);
   assert((await detail.innerText()).includes('原表标音待核。'));
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: Baojing examples, searches, source pages and migrated links on desktop and mobile');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server?.close());

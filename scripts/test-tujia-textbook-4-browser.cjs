// Verify the textbook collection and parallel-text reader in the publication build.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const source='tujia-textbook-4';
const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'data.json.gz'))));
const lessons=data.corpus.filter(c=>c.source===source);
assert.equal(lessons.length,24);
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
   const collection=page.locator('[data-corpus-collection="'+source+'"]');
   await collection.waitFor();
   assert((await collection.innerText()).includes('《土家语课本》第四册'));
   assert((await collection.innerText()).includes('24 篇'));
   await collection.click();
   await page.locator('h1').filter({hasText:'《土家语课本》第四册'}).waitFor();
   const cards=page.locator('[data-open^="'+source+'-"]');
   assert.equal(await cards.count(),24);
   assert.deepEqual(await cards.evaluateAll(elements=>elements.map(e=>e.dataset.open)),lessons.map(c=>c.id));
   const first=lessons[0];
   await page.locator('[data-open="'+first.id+'"]').click();
   const detail=page.locator('dialog[open] #detail-body');
   await detail.locator('h2').filter({hasText:first.title}).waitFor();
   assert.equal(await detail.locator('.song-verse').count(),first.blocks.length);
   const pair=first.blocks.find(b=>b.kind==='parallel');
   const body=await detail.innerText();
   assert(body.includes(pair.ye)&&body.includes(pair.zh)&&body.includes('原书拼写照录'));
   await page.keyboard.press('Escape');
   await detail.waitFor({state:'hidden'});
   await page.goto(base+'#corpus?corpusCollection='+source);
   await page.locator('h1').filter({hasText:'《土家语课本》第四册'}).waitFor();
   await page.locator('#query').fill('团馓');await page.locator('#query').press('Enter');
   await page.locator('[data-open="'+source+'-05"]').waitFor();
   await page.goto(base+'?id='+lessons.at(-1).id+'#corpus');
   await detail.locator('h2').filter({hasText:lessons.at(-1).title}).waitFor();
   assert.equal(await detail.locator('.song-verse').count(),lessons.at(-1).blocks.length);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: textbook collection, 24 cards, searchable sentences, parallel text and deep links on desktop and mobile');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server?.close());

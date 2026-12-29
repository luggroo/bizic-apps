// Compare two builds made from the same lock, without accessing the live site.
// Usage: CHROMIUM_EXECUTABLE=... node scripts/benchmark-dictionary-loading.cjs BASELINE OPTIMIZED [repeats=3]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const roots=Object.fromEntries(['before','after'].map((label,i)=>[label,path.resolve(process.argv[2+i])]));
const repeats=Number(process.argv[4]||3);
const {performance}=require('node:perf_hooks');
const profiles=[
 {name:'desktop-50Mbps',viewport:{width:1440,height:900},mbps:50,latency:20,cpu:1},
 {name:'mobile-10Mbps',viewport:{width:390,height:844},mbps:10,latency:40,cpu:4,mobile:true},
 {name:'mobile-1.6Mbps',viewport:{width:390,height:844},mbps:1.6,latency:150,cpu:4,mobile:true}
];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const cache=new Map();
const server=http.createServer((req,res)=>{
 const [,label,...parts]=decodeURIComponent(new URL(req.url,'http://localhost').pathname).split('/');
 const root=roots[label];if(!root){res.writeHead(404).end();return;}
 let file=path.resolve(root,parts.join('/')||'index.html');
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!cache.has(file)){
   let body=fs.readFileSync(file),ext=path.extname(file),headers={'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'public, max-age=3600'};
   if(mime[ext]&&ext!=='.woff2'){body=zlib.gzipSync(body);headers['Content-Encoding']='gzip';}
   cache.set(file,{body,headers});
  }
  const {body,headers}=cache.get(file);res.writeHead(200,headers);res.end(body);
 }catch{res.writeHead(404).end();}
});
const counts=Object.fromEntries(Object.entries(roots).map(([label,root])=>[label,JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared/home.json.gz'))))._counts.words]));
assert.equal(counts.before,counts.after,'use the same dictionary inputs for both builds');
const median=values=>{const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;};
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const result=[];
 async function trial(profile,label,rep){
  const context=await browser.newContext({viewport:profile.viewport,isMobile:!!profile.mobile,hasTouch:!!profile.mobile});
  try{
   const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],requests=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('request',request=>requests.push(new URL(request.url()).pathname.split('/').slice(2).join('/')));
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.mbps*1e6/8,uploadThroughput:profile.mbps*1e6/8});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
   const base='http://127.0.0.1:'+server.address().port+'/'+label+'/';
   page.setDefaultTimeout(90000);
   // Cold exact route, including the HTML, styles, index and critical scripts.
   await page.goto(base+'#words?q='+encodeURIComponent('水'),{waitUntil:'commit'});
   await page.locator('#query').waitFor();
   const controls=await page.evaluate(()=>performance.now());
   await page.locator('#word-results .word-card-content').first().waitFor();
   const first=await page.evaluate(()=>performance.now());
   if(label==='after')for(const name of ['homophone-groups.js','notation-profiles.js','prepared/catalogue.json.gz'])assert(!requests.includes(name),name+' should not block the word list');
   const transferred=()=>page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)+performance.getEntriesByType('navigation')[0].transferSize);
   const critical=await transferred();
   await page.waitForFunction(n=>D.words.length===n&&!document.getElementById('word-load'),counts[label]);
   const complete=await page.evaluate(()=>performance.now());
   const hits=await page.evaluate(()=>D.words.filter(wordMatches).map(w=>w.id));
   const searchBytes=await transferred();
   const card=page.locator('#word-results .word-card-content').first(),id=await card.getAttribute('data-open');
   // Isolate a subsequent query from any background detail/history requests.
   const query=async q=>{await page.locator('#query').fill(q);await page.locator('#query').press('Enter');await page.waitForFunction(q=>state.q===q&&!!document.querySelector('#word-results .word-card-content'),q);};
   const later=performance.now();await query('water');const subsequent=performance.now()-later;
   await query('水');await page.waitForFunction(id=>document.querySelector('#word-results .word-card-content')?.dataset.open===id,id);
   if(label==='after')for(const name of ['homophone-groups.js','notation-profiles.js','prepared/catalogue.json.gz'])assert(!requests.includes(name),name+' should not be needed for the complete search index');
   const begin=performance.now();await card.click();await page.locator('#detail[open] .entry-heading').waitFor();
   const detail=performance.now()-begin;
   if(label==='after')for(const name of ['homophone-groups.js','notation-profiles.js','prepared/catalogue.json.gz'])assert(requests.includes(name),name+' should load for entry detail');
   assert.deepEqual(errors,[]);
   const sample={profile:profile.name,label,rep,controls,first,complete,detail,subsequent,critical,searchBytes,hits,id};
   result.push(sample);console.log(JSON.stringify({...sample,hits:hits.length}));
  }finally{await context.close();}
 }
 try{
  for(const profile of profiles){
   for(let rep=0;rep<repeats;rep++)for(const label of rep%2?['after','before']:['before','after'])await trial(profile,label,rep);
   const samples=result.filter(r=>r.profile===profile.name);
   for(const r of samples){assert.deepEqual(r.hits,samples[0].hits,'same search hit IDs and order');assert.equal(r.id,samples[0].id,'same first visible result');}
  }
  const resultTable=profiles.flatMap(p=>['before','after'].map(label=>{
   const s=result.filter(r=>r.profile===p.name&&r.label===label);
   return Object.fromEntries([['profile',p.name],['label',label],...['controls','first','complete','detail','subsequent','critical','searchBytes'].map(k=>[k,Math.round(median(s.map(r=>r[k])))])]);
  }));
  console.table(resultTable);
  console.log('BENCHMARK_JSON '+JSON.stringify(resultTable));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

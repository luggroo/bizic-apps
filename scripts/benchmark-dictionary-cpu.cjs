// Compare two prepared sites made from the same dictionary lock.
// Usage: CHROMIUM_EXECUTABLE=... node scripts/benchmark-dictionary-cpu.cjs BASE CANDIDATE [repeats=3]
// Browser CPU throttling is synthetic, not a measurement on physical phones.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const roots=[path.resolve(process.argv[2]),path.resolve(process.argv[3])],repeats=Number(process.argv[4]||3);
const read=(root,name)=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',name+'.json.gz'))));
const homes=roots.map(root=>read(root,'home')),count=homes[0]._counts.words;
assert.equal(count,homes[1]._counts.words);
// The single index remains our common format. test-prepared-search.cjs
// separately verifies every decoded batch row against it.
const single=root=>fs.readFileSync(path.join(root,'prepared/word-search.json.gz'));
assert(single(roots[0]).equals(single(roots[1])),'byte-identical reference index');
assert.deepEqual(...roots.map((root,i)=>read(root,homes[i]._wordBatches.first.file).positions));
for(const {first,rest} of homes.map(home=>home._wordBatches))console.log('Index bytes',first.bytes,rest.bytes,first.bytes+rest.bytes);
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
const servers=roots.map(root=>{
 const cache=new Map();
 return http.createServer((req,res)=>{
  let file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html');
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{
   if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   if(!cache.has(file)){
    let body=fs.readFileSync(file),ext=path.extname(file),headers={'Content-Type':types[ext]||'application/octet-stream'};
    if(['.html','.js','.css','.json','.svg'].includes(ext)){body=zlib.gzipSync(body);headers['Content-Encoding']='gzip';}
    headers['Cache-Control']='public, max-age=3600';
    cache.set(file,{body,headers});
   }
   const {body,headers}=cache.get(file);res.writeHead(200,headers);res.end(body);
  }catch{res.writeHead(404).end();}
 });
});
const mobile={viewport:{width:390,height:844},mobile:true,cpu:4};
const profiles=[{name:'desktop',cpu:1,mbps:50,latency:20,viewport:{width:1440,height:900}},
 {...mobile,name:'mobile-4x',mbps:10,latency:40},
 {...mobile,name:'slow-4x',mbps:1.6,latency:150},
 {...mobile,name:'discovery-4x',mbps:10,latency:40,discovery:true}];
const median=values=>{const a=[...values].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
(async()=>{
 await Promise.all(servers.map(server=>new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const samples=[];
 async function trial(profile,i,rep){
  const context=await browser.newContext({viewport:profile.viewport,isMobile:!!profile.mobile,hasTouch:!!profile.mobile});
  try{
   const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    const timing=window.startupTiming={},tasks=window.startupTasks=[];
    new PerformanceObserver(list=>tasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask',buffered:true});
    // A second animation frame allows a paint between the insertion and
    // the timestamp. Do not count controls or a progress bar as results.
    function frame(key){
     if(key in timing)return;
     timing[key]=0;
     requestAnimationFrame(()=>requestAnimationFrame(()=>timing[key]=performance.now()));
    }
    const observer=new MutationObserver(()=>{
     if(document.querySelector('#main #search-form [data-search-all]'))frame('controls');
     if(!document.querySelector('#word-results .word-card-content'))return;
     frame('first');
     if(!document.getElementById('word-load')){frame('complete');observer.disconnect();}
    });
    observer.observe(document,{childList:true,subtree:true});
   });
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.mbps*1e6/8,uploadThroughput:profile.mbps*1e6/8});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
   const url='http://127.0.0.1:'+servers[i].address().port+'/#words'+(profile.discovery?'':'?q='+encodeURIComponent('水'));
   await page.goto(url,{waitUntil:'commit'});
   await page.waitForFunction(()=>window.startupTiming?.complete>0,null,{timeout:120000});
   const startup=await page.evaluate(()=>{
    const resources=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')];
    const bytes=resources.reduce((n,e)=>n+e.encodedBodySize,0);
    const batches=resources.filter(e=>e.name.includes('/prepared/word-search-'));
    return {...startupTiming,bytes,batches:batches.length,words:D.words.length,
     longTaskMs:startupTasks.reduce((n,ms)=>n+ms,0),maxTask:Math.max(0,...startupTasks)};
   });
   assert.equal(startup.words,count);
   assert.equal(startup.batches,2);
   assert(startup.first>0&&startup.controls>0);
   const queries=profile.discovery||profile.mbps<2?{}:await page.evaluate(()=>{
    const saved=state,results={};
    try{
     for(const [label,q,searchLanguage,exact] of [['english','water','en',false],['latin','ta','',false],['tone','tá','',false],['chinese','水','zh',false],['exact','水','zh',true],['none','notawordxyz','',false]]){
      state={...DEFAULT_STATE,view:'words',q,searchLanguage,exact};
      let start=performance.now(),html=wordResults(),ms=performance.now()-start;
      const first=html.match(/data-open="([^"]+)"/)?.[1]||'';
      state.page=2;start=performance.now();html=wordResults();const page2=performance.now()-start,second=html.match(/data-open="([^"]+)"/)?.[1]||'';
      results[label]={ms,page2,first,second};
     }
     state={...DEFAULT_STATE,view:'words',browseWords:true};let start=performance.now();wordResults();let ms=performance.now()-start;
     state.page=2;start=performance.now();wordResults();results.browse={ms,page2:performance.now()-start};
    }finally{state=saved;}
    return results;
   });
   assert.deepEqual(errors,[]);
   const sample={profile:profile.name,variant:i?'after':'before',rep,...startup,queries};
   samples.push(sample);console.log(JSON.stringify(sample));
  }finally{await context.close();}
 }
 try{
  for(const p of profiles)for(let r=0;r<repeats;r++)for(const i of r%2?[1,0]:[0,1])await trial(p,i,r);
  for(const p of profiles){
   const a=samples.filter(x=>x.profile===p.name);
   for(const row of a)for(const q of Object.keys(row.queries))for(const k of ['first','second'])assert.equal(row.queries[q][k],a[0].queries[q][k],p.name+' '+q+' '+k);
  }
  const summary=profiles.flatMap(p=>['before','after'].map(variant=>{
   const rows=samples.filter(x=>x.profile===p.name&&x.variant===variant),m=f=>Math.round(median(rows.map(f)));
   return {profile:p.name,variant,controls:m(x=>x.controls),first:m(x=>x.first),complete:m(x=>x.complete),bytes:m(x=>x.bytes),longTaskMs:m(x=>x.longTaskMs),maxTask:m(x=>x.maxTask),
    ...Object.fromEntries(Object.keys(rows[0].queries).flatMap(q=>[[q,m(x=>x.queries[q].ms)],[q+'Page2',m(x=>x.queries[q].page2)]]))};
  }));
  console.table(summary);console.log('BENCHMARK_JSON '+JSON.stringify(summary));
 }finally{await browser.close();servers.forEach(s=>s.close());}
})().catch(e=>{console.error(e);servers.forEach(s=>s.close());process.exitCode=1;});

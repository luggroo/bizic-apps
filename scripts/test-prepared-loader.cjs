const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const bytes=fs.readFileSync(path.join(root,'prepared/core.json.gz')),expected=JSON.parse(zlib.gunzipSync(bytes));
(async()=>{
 for(const native of [true,false]){
  const ctx=vm.createContext({Response,Blob,Uint8Array,DecompressionStream:native?DecompressionStream:undefined});
  vm.runInContext(fs.readFileSync(path.join(root,'vendor/pako_inflate.min.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(root,'hosted-data.js'),'utf8'),ctx);
  const actual=await ctx.preparedJSON(new Response(bytes));assert.equal(JSON.stringify(actual),JSON.stringify(expected));
  const plain=await ctx.preparedJSON(new Response(JSON.stringify({ready:true})));assert.equal(plain.ready,true);
  await assert.rejects(ctx.preparedJSON(new Response('missing',{status:404})));
  await assert.rejects(ctx.preparedJSON(new Response(bytes.subarray(0,100))));
  // Split the gzip magic bytes, including a zero-byte network read. A
  // transparent proxy may instead return UTF-8 JSON at the same URL.
  const text=JSON.stringify({word:'水',spelling:'tá'}),gzip=zlib.gzipSync(text);
  const response=bytes=>new Response(new ReadableStream({start(controller){
   for(const chunk of [bytes.subarray(0,1),bytes.subarray(1,1),bytes.subarray(1,4),bytes.subarray(4)])controller.enqueue(chunk);
   controller.close();
  }}));
  let progress=[];
  assert.equal(JSON.stringify(await ctx.preparedJSON(response(gzip),n=>progress.push(n))),text);
  assert.deepEqual(progress,[4,gzip.length]);
  assert.equal(JSON.stringify(await ctx.preparedJSON(response(Buffer.from(text)),()=>assert.fail('inflated progress'))),text);
  await assert.rejects(ctx.preparedJSON(response(gzip.subarray(0,10)),()=>{}));
  const interrupted=new ReadableStream({pull(controller){
   if(this.started)controller.error(new Error('offline'));
   else{this.started=true;controller.enqueue(gzip.subarray(0,4));}
  }});
  await assert.rejects(ctx.preparedJSON(new Response(interrupted),()=>{}),/offline/);
  if(native){
   ctx.DecompressionStream=class{constructor(){throw Error('unavailable');}};
   assert.equal(JSON.stringify(await ctx.preparedJSON(response(gzip),()=>{})),text);
   ctx.DecompressionStream=DecompressionStream;
  }
  ctx.document={documentElement:{dataset:{edition:'offline'}}};
  const decoded=new Response(JSON.stringify({local:true}),{headers:{'Content-Type':'application/json; charset=UTF-8'}});
  decoded.arrayBuffer=()=>{throw new Error('Native JSON must be parsed directly.');};
  assert.equal((await ctx.preparedJSON(decoded)).local,true);
  const raw=await ctx.preparedJSON(new Response(bytes,{headers:{'Content-Type':'application/gzip'}}));
  assert.equal(JSON.stringify(raw),JSON.stringify(expected));
 }
 console.log('PASS: progressive gzip, split headers, inflated JSON, interrupted downloads, native gzip and pako fallback, direct native-shell JSON, missing and truncated data.');
})().catch(e=>{console.error(e);process.exitCode=1});

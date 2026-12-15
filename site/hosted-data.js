// Decode same-origin prepared data; fall back for browsers without stream decompression.
async function preparedBytes(response,onProgress){
 if(!onProgress||!response.body?.getReader)return new Uint8Array(await response.arrayBuffer());
 const reader=response.body.getReader(),chunks=[];
 let length=0,magic=[];
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   chunks.push(value);length+=value.byteLength;
   // A proxy may already have inflated a .gz resource. In that case its
   // decoded bytes cannot be measured against the compressed file size.
   if(magic.length<2)magic.push(...value.subarray(0,2-magic.length));
   if(magic[0]===31&&magic[1]===139)onProgress(length);
  }
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return bytes;
}
async function preparedJSON(response,onProgress){
 if(!response.ok)throw new Error('Data unavailable: '+response.status);
 if(typeof document!=='undefined'&&document.documentElement.dataset.edition==='offline'&&
    /^application\/json(?:\s*;|$)/i.test(response.headers.get('Content-Type')||''))return response.json();
 const bytes=await preparedBytes(response,onProgress);
 if(bytes[0]!==31||bytes[1]!==139)return new Response(bytes).json();
 if(typeof DecompressionStream==='function'&&typeof Blob.prototype.stream==='function'){
  try{return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();}catch{}
 }
 if(typeof pako==='undefined'&&typeof SitePages!=='undefined')await SitePages.group('inflate');
 return new Response(pako.ungzip(bytes)).json();
}

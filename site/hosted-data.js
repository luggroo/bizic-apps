// Decode same-origin prepared data. Only the two progressive web indexes
// report compressed bytes. A proxy can return plain JSON even for a .gz URL.
async function preparedJSON(response,onProgress){
 if(!response.ok)throw new Error('Data unavailable: '+response.status);
 if(typeof document!=='undefined'&&document.documentElement.dataset.edition==='offline'&&
    /^application\/json(?:\s*;|$)/i.test(response.headers.get('Content-Type')||''))return response.json();
 if(onProgress&&response.body?.getReader)return progressiveJSON(response.body.getReader(),onProgress);
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes[0]!==31||bytes[1]!==139)return new Response(bytes).json();
 if(typeof DecompressionStream==='function'&&typeof Blob.prototype.stream==='function'){
  try{return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();}catch{}
 }
 return inflateJSON(bytes);
}
async function inflateJSON(bytes){
 if(typeof pako==='undefined'&&typeof SitePages!=='undefined')await SitePages.group('inflate');
 return new Response(pako.ungzip(bytes)).json();
}
async function progressiveJSON(reader,onProgress){
 // Keep the compressed chunks for a native inflater failure. The normal
 // path never concatenates them or waits for the whole download to inflate.
 const chunks=[],magic=[];
 let length=0,writer,parsed;
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   chunks.push(value);length+=value.byteLength;
   if(magic.length<2){
    magic.push(...value.subarray(0,2-magic.length));
    if(magic[0]===31&&magic[1]===139&&typeof DecompressionStream==='function'){
     try{
      const stream=new DecompressionStream('gzip');
      writer=stream.writable.getWriter();
      // Attach a rejection handler before the first write, including aborts.
      parsed=new Response(stream.readable).json().catch(()=>undefined);
      for(let i=0;i<chunks.length-1;i++)await writer.write(chunks[i]);
     }catch{writer=null;}
    }
   }
   if(magic[0]===31&&magic[1]===139)onProgress(length);
   if(writer)try{await writer.write(value);}catch{writer=null;}
  }
  if(writer){
   try{await writer.close();}catch{}
   const result=await parsed;
   if(result!==undefined)return result;
  }
 }catch(error){
  if(writer)await writer.abort(error).catch(()=>{});
  throw error;
 }finally{
  reader.releaseLock();
 }
 if(magic[0]!==31||magic[1]!==139)return new Response(new Blob(chunks)).json();
 const bytes=new Uint8Array(length);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return inflateJSON(bytes);
}

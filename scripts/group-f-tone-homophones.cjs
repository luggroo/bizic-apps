// Apply the Northern two-syllable f-f / f-x / f-v correspondence to the
// presentation index. Keep old links, source readings and lexical IDs intact.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const site=path.join(__dirname,'../site'),file=path.join(site,'homophone-groups.js');
const source=fs.readFileSync(file,'utf8'),ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(site,'word-merge.js'),'utf8'),ctx);
const groups=vm.runInContext(source+';HOMOPHONE_GROUPS',ctx);
const aliases=vm.runInContext("typeof HOMOPHONE_REDIRECTS==='undefined'?{}:HOMOPHONE_REDIRECTS",ctx);
function routes(list){
 const used=new Set();
 return new Map(list.map(g=>{
  const base=(g[0][0]===3?'s':'n')+':'+g[0][2][0][0][0];
  const token=used.has(base)?base+':'+g[0][1][0][0]:base;
  used.add(token);return [g,token];
 }));
}
const originals=routes(groups),buckets=new Map(),target=new Map();
for(const g of groups){
 if(g.some(([point])=>point===3))continue;
 const keys=new Set(),tones=new Set();
 for(const [,forms] of g)for(const [ipa,,ye] of forms){
  const s=ctx.northernLexicalForm(ye,[ipa]).syllables;
  if(s.length!==2||s[0].tone!=='f'||!['f','x','v'].includes(s[1].tone))continue;
  keys.add(s.map(v=>v.segment).join('.'));tones.add(s[1].tone);
 }
 // Do not turn a shared secondary reading into a transitive link.
 if(keys.size!==1)continue;
 const [key]=keys;
 if(!buckets.has(key))buckets.set(key,[]);
 buckets.get(key).push({g,tones});
}
for(const bucket of buckets.values()){
 if(bucket.length<2||!bucket.some(x=>x.tones.has('f'))||!bucket.some(x=>x.tones.has('x')||x.tones.has('v')))continue;
 const first=bucket[0].g;
 for(const {g} of bucket.slice(1)){
  target.set(g,first);
  for(const [point,forms,items] of g){
   let block=first.find(b=>b[0]===point);
   if(!block){block=[point,[],[]];first.push(block);}
   for(const row of forms)if(!block[1].some(r=>r.join()===row.join()))block[1].push(row);
   for(const item of items)if(!block[2].some(r=>r[0].join()===item[0].join()))block[2].push(item);
  }
 }
 first.sort((a,b)=>a[0]-b[0]);
}
const result=groups.filter(g=>!target.has(g)),current=routes(result),live=new Set(current.values());
for(const [g,old] of originals){
 const token=current.get(target.get(g)||g);
 if(old===token)continue;
 assert(!live.has(old),'Ambiguous old route '+old);
 aliases[old]=token;
}
for(const token of Object.values(aliases))assert(live.has(token),token);
const output=source.slice(0,source.indexOf('const HOMOPHONE_GROUPS='))+
 'const HOMOPHONE_GROUPS=[\n'+result.map(g=>JSON.stringify(g)+',\n').join('')+'];\n'+
 'const HOMOPHONE_REDIRECTS='+JSON.stringify(aliases)+';\n'+source.slice(source.indexOf('const ENTRY_VARIETIES='));
if(process.argv.includes('--write'))fs.writeFileSync(file,output);
else assert(output===source,'Regenerate with --write after reviewing the new groups');
console.log(target.size+' duplicate groups combined, '+result.length+' overviews');

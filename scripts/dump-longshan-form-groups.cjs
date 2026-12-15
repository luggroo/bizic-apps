// Exports Longshan candidate homophone/variant buckets (from the state right before
// LONGSHAN_SENSE_GROUPS) with full lexical context: Ye spellings, IPA, Chinese glosses,
// headword Pinyin, English glosses, POS, and example phrases/sentences.
// Usage: node scripts/dump-longshan-form-groups.cjs <out.json> [site]
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib');
const outFile=path.resolve(process.argv[2]||'form-groups.json');
const root=path.resolve(process.argv[3]||path.join(__dirname,'../site'));

function normYeKey(text){
 let s=String(text||'').normalize('NFC').toLowerCase().replace(/[\s\-◦｜|·'\u2019]/g,'');
 if(!s||/[^a-züê]/.test(s))return '';
 s=s.replace(/([aeiouüêywng])x/g,'$1v')
    .replace(/uo([frv])/g,'o$1')
    .replace(/eng([frv])/g,'en$1')
    .replace(/ing([frv])/g,'in$1')
    .replace(/ang([frv])/g,'an$1')
    .replace(/(^|[frv])wong([frv])/g,'$1ong$2')
    .replace(/([bpmdtnl])ie([frv])/g,'$1e$2');
 let prev;
 do{
  prev=s;
  s=s.replace(/f([bcdfghjklmnpqrstwxyz]*[aeiouüê]+(?:ng|n)?)f/g,'f$1v');
 }while(s!==prev);
 return s;
}

(async()=>{
 const ctx=vm.createContext({console,URL,URLSearchParams,Map,Set,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}},fetch:async name=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'))})});
 // Deliberately omit longshan-sense-groups.js so we dump clean pre-pass entries
 const files=['brassett-grammar.js','grammar-data.js','comparison-merge.js','research.js','grammar-dialects.js','south-zhou-phonology.js','notation-profiles.js','ipa-normalize.js','notation-ui.js','southern-notation.js','longshan-texts.js','corpus-player.js','corpus-search.js','grammar-integrated.js','grammar-evidence.js','grammar-notation.js','grammar-reviewed-data.js','grammar-xiaren-data.js','grammar-glosses.js','grammar-reviewed.js','yubao.js','semantic-categories.js','lexical-reviews.js','word-classes.js','word-merge-groups.js','han-tujia-cross-source-groups.js','lexical-variant-groups.js','semantic-gloss-reviews.js','lexical-form-reviews.js','word-merge.js','editorial-notes.js','spelling-boundaries.js','notation-pairs.js','ui-translations.js','content-translations.js','word-index.js'];
 for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf("window.addEventListener('popstate'")),ctx);
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'data.json.gz'))));Object.assign(data,JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'dictionary.json.gz')))));
 await ctx.loadYubao(data);await ctx.loadLongshanTexts(data);ctx.normalizeIPAData(data);
 ctx.data=data;vm.runInContext('D=data;removeExcludedSource(D);S=Object.fromEntries(D.sources.map(s=>[s.id,s]));',ctx);
 ctx.mergeDictionaryWords(data);
 vm.runInContext('WordClasses.initialize(D.words)',ctx);

 const ls=data.words.filter(w=>ctx.wordVarietyInfo(w).kind==='longshan');
 const byId=new Map(ls.map(w=>[w.id,w]));
 const buckets=new Map();
 const soundKey=s=>ctx.ipaIdentity(String(s||'')).replace(/[\s\-◦｜|·]/g,'');
 const ipaToKeys=new Map();

 for(const w of ls){
  const yeVals=ctx.notationValues(w,'ye').filter(v=>v.text&&!v.ambiguous);
  const keys=[...new Set(yeVals.map(v=>normYeKey(v.text)).filter(Boolean))];
  const ipas=[...new Set(ctx.wordIPA(w).map(soundKey).filter(Boolean))];
  if(keys.length){
   for(const k of keys){
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(w.id);
    for(const ip of ipas){
     if(!ipaToKeys.has(ip))ipaToKeys.set(ip,new Set());
     ipaToKeys.get(ip).add(k);
    }
   }
  }else if(ipas.length){
   w._ipaOnly=ipas;
  }
 }
 // Attach IPA-only Longshan words where unambiguous
 for(const w of ls){
  if(!w._ipaOnly)continue;
  const targetKeys=new Set(w._ipaOnly.flatMap(ip=>[...(ipaToKeys.get(ip)||[])]));
  if(targetKeys.size===1){
   const k=[...targetKeys][0];
   buckets.get(k).push(w.id);
  }else{
   const k='ipa:'+w._ipaOnly[0];
   if(!buckets.has(k))buckets.set(k,[]);
   buckets.get(k).push(w.id);
  }
 }

 // Deduplicate identical member-list buckets
 const seenSig=new Set();
 const groups=[];
 function describeWord(w){
  const ye=[...new Set(ctx.notationValues(w,'ye').filter(v=>v.text&&!v.ambiguous).map(v=>v.text))].slice(0,4).join('/');
  const ipa=ctx.wordIPA(w).slice(0,3).join(',');
  const srcPos=[...new Set((w.positions||[w.pos]).filter(Boolean))].slice(0,3).join('/');
  ctx.curW=w;
  const aiPos=srcPos?'':vm.runInContext('WordClasses.ids(curW)',ctx).filter(x=>x!=='unclassified').slice(0,2).join('/');
  const pos=srcPos||(aiPos?`[${aiPos}]`:'');
  const pinyins=[...new Set((w.attestations||[]).map(a=>a.dictionarySource?.pinyin).filter(Boolean))].slice(0,3).join('/');
  const en=(w.en||'').replace(/\s+/g,' ').trim().slice(0,60);
  const exList=[];
  for(const e of (w.examples||[]).slice(0,3)){
   const ez=(e.zh||'').replace(/\s+/g,'').trim();
   const ey=e.forms?.[0]?.ye||'';
   if(ez||ey)exList.push(ey?`${ez}<${ey}>`:ez);
  }
  if(!exList.length){
   for(const a of (w.attestations||[])){
    const ds=a.dictionarySource;if(!ds?.text)continue;
    // Extract part-of-speech / usage note after pinyin and before first sense or bracket
    const afterPy=ds.pinyin&&ds.text.startsWith(ds.pinyin)?ds.text.slice(ds.pinyin.length).trim():ds.text;
    const note=afterPy.match(/^([^\[①②③④⑤⑥⑦⑧*<]{1,24})/);
    if(note&&note[1].trim()&&!/^又\s*[a-z]/i.test(note[1].trim()))exList.push('注:'+note[1].trim());
    if(exList.length>=2)break;
   }
  }
  return {
   id:w.id,
   ye,
   ipa,
   keys:[...new Set(ctx.notationValues(w,'ye').filter(v=>v.text&&!v.ambiguous).map(v=>normYeKey(v.text)).filter(Boolean))],
   zh:w.zh||'',
   pinyin:pinyins,
   en,
   pos,
   ex:exList.slice(0,3).join('；')
  };
 }

 for(const [key,ids] of buckets){
  const uniq=[...new Set(ids)];
  if(uniq.length<2)continue;
  const sig=uniq.slice().sort().join(',');
  if(seenSig.has(sig))continue;
  seenSig.add(sig);
  groups.push({
   key,
   members:uniq.map(id=>describeWord(byId.get(id)))
  });
 }
 groups.sort((a,b)=>a.key.localeCompare(b.key));
 fs.writeFileSync(outFile,JSON.stringify(groups));
 console.log('Exported buckets:',groups.length,'total member rows:',groups.reduce((s,g)=>s+g.members.length,0),'unique words:',new Set(groups.flatMap(g=>g.members.map(m=>m.id))).size,'max size:',Math.max(...groups.map(g=>g.members.length)));
})();

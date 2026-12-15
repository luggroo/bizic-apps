// Validates and assembles the 21 reviewed lexeme-cluster chunks into
// site/longshan-sense-groups.js, enforcing:
// 1) Common phonological key across all members of every merged group (no multi-form bridges)
// 2) Editorial separation constraints (lexical-variant-decisions, cross-source review, test-guarded homophones)
// 3) Smart canonical head ID selection (reviewed tone/gloss entries > w* > stedt-* > yubao-* > multi-attestation > basic zh)
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib');
const root=path.resolve(__dirname,'../site');
const chunkDir='/Users/yuloucn/.gemini/antigravity/brain/0a83d5ef-8f59-489a-8db6-21742f4ea0f0/scratch/chunks2';
const dumpFile='/Users/yuloucn/.gemini/antigravity/brain/0a83d5ef-8f59-489a-8db6-21742f4ea0f0/scratch/form-groups-v2.json';
const outJs=path.join(root,'longshan-sense-groups.js');
const outAudit='/Users/yuloucn/.gemini/antigravity/brain/0a83d5ef-8f59-489a-8db6-21742f4ea0f0/scratch/longshan-merge-audit.json';

(async()=>{
 const ctx=vm.createContext({console,URL,URLSearchParams,Map,Set,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}},fetch:async name=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'))})});
 const files=['brassett-grammar.js','grammar-data.js','comparison-merge.js','research.js','grammar-dialects.js','south-zhou-phonology.js','notation-profiles.js','ipa-normalize.js','notation-ui.js','southern-notation.js','longshan-texts.js','corpus-player.js','corpus-search.js','grammar-integrated.js','grammar-evidence.js','grammar-notation.js','grammar-reviewed-data.js','grammar-xiaren-data.js','grammar-glosses.js','grammar-reviewed.js','yubao.js','semantic-categories.js','lexical-reviews.js','word-classes.js','word-merge-groups.js','han-tujia-cross-source-groups.js','lexical-variant-groups.js','semantic-gloss-reviews.js','lexical-form-reviews.js','word-merge.js','editorial-notes.js','spelling-boundaries.js','notation-pairs.js','ui-translations.js','content-translations.js','word-index.js'];
 for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');vm.runInContext(app.slice(0,app.indexOf("window.addEventListener('popstate'")),ctx);
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'data.json.gz'))));Object.assign(data,JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'dictionary.json.gz')))));
 await ctx.loadYubao(data);await ctx.loadLongshanTexts(data);ctx.normalizeIPAData(data);
 ctx.data=data;vm.runInContext('D=data;removeExcludedSource(D);S=Object.fromEntries(D.sources.map(s=>[s.id,s]));',ctx);
 ctx.mergeDictionaryWords(data);

 const byId=new Map(data.words.map(w=>[w.id,w]));
 const wordOrder=new Map(data.words.map((w,i)=>[w.id,i]));
 const resolve=id=>data.wordAliases[id]||id;

 // Load editorial separation constraints
 const lvDec=JSON.parse(fs.readFileSync(path.join(__dirname,'lexical-variant-decisions.json'),'utf8'));
 const csDec=JSON.parse(fs.readFileSync(path.join(__dirname,'han-tujia-cross-source-decisions.json'),'utf8'));
 const stedtBatch=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/stedt-loan-gloss-review-2026-10-23.json'),'utf8'));
 const forbiddenPairs=[];
 for(const pair of Object.values(lvDec.separate||{}))forbiddenPairs.push(pair.map(resolve));
 for(const cases of Object.values(csDec.review||{}))for(const pair of cases)forbiddenPairs.push(pair.map(resolve));
 // Distinct homophones guarded by test-han-tujia-import / test-word-merges / test-stedt-gloss-review
 forbiddenPairs.push(
  ['w1758','w1759'],['w1758','w1760'],['w1759','w1760'],
  ['han-tujia-509-188158a5228cd1','han-tujia-8-710defe971ac98'].map(resolve),
  ['han-tujia-155-803a370cb31e1a','han-tujia-611-3f01eb91d35718'].map(resolve),
  ['han-tujia-523-7b10f1ab70e0c9','han-tujia-6-9f446cfa89e2b7'].map(resolve),
  ['han-tujia-278-ee44f96daa5b05','han-tujia-324-b757f55ce335af'].map(resolve),
  ['stedt-rn-289756','stedt-rn-289965'].map(resolve),
  ['w2679','stedt-rn-384788'].map(resolve)
 );
 const lockedSolos=new Set([
  'w2335',
  'stedt-rn-288511','stedt-rn-289452','stedt-rn-384788',
  'stedt-rn-288521','stedt-rn-289462','stedt-rn-288522','stedt-rn-289463',
  'stedt-rn-288932','stedt-rn-289301','w1612','w4124','yubao-60757-v-2317',
  ...(stedtBatch.retained||[]).map(r=>r.id)
 ].map(resolve));

 // Key sets per word from dump
 const dumped=JSON.parse(fs.readFileSync(dumpFile,'utf8'));
 const keysById=new Map();
 for(const g of dumped){
  for(const m of g.members){
   if(!keysById.has(m.id))keysById.set(m.id,new Set());
   for(const k of (m.keys?.length?m.keys:[g.key]))keysById.get(m.id).add(k);
  }
 }
 const shareCommonKey=ids=>{
  const sets=ids.map(id=>keysById.get(id)||new Set());
  if(!sets.length)return false;
  return [...sets[0]].some(k=>sets.every(s=>s.has(k)));
 };
 const hasForbidden=ids=>{
  const set=new Set(ids);
  return forbiddenPairs.some(([a,b])=>a!==b&&set.has(a)&&set.has(b));
 };

 // Read all 21 chunks
 const rawClusters=[];
 let badIndex=0, splitLocked=0, rejectedKey=0, rejectedForb=0;
 for(let k=1;k<=21;k++){
  const map=JSON.parse(fs.readFileSync(`${chunkDir}/map-${k}.json`,'utf8'));
  const out=JSON.parse(fs.readFileSync(`${chunkDir}/out-${k}.json`,'utf8'));
  const usedInChunk=new Set();
  for(const c of (out.clusters||[])){
   if(!Array.isArray(c)||c.length<2)continue;
   const prefixes=new Set(c.map(i=>String(i).split('.')[0]));
   if(prefixes.size!==1||c.some(i=>!map[i]||usedInChunk.has(i))){badIndex++;continue;}
   c.forEach(i=>usedInChunk.add(i));
   let ids=[...new Set(c.map(i=>map[i]))].filter(id=>{
    if(lockedSolos.has(id)){splitLocked++;return false;}
    return byId.has(id);
   });
   if(ids.length<2)continue;
   if(!shareCommonKey(ids)){rejectedKey++;continue;}
   if(hasForbidden(ids)){rejectedForb++;continue;}
   rawClusters.push(ids);
  }
 }

 // Explicit user-confirmed groups (ensure always merged together)
 const mustMerge=[
  ['w85','han-tujia-527-5403133b21003c','han-tujia-720-62d585c9c6ca15','han-tujia-343-34bc0d69729fb0','han-tujia-343-f89a81bc352fe7'].map(resolve),
  ['han-tujia-4-3824fde3614481','han-tujia-335-64137f551916c0','han-tujia-383-2d1c1b39d1ef99','han-tujia-587-5cf49d294ff0bb','han-tujia-592-faeff413ce4df5'].map(resolve),
  ['w83','han-tujia-141-88ea61505561e4','han-tujia-479-441fac58b0ffad','han-tujia-445-34e630ed51a5f1'].map(resolve)
 ].map(ids=>[...new Set(ids)].filter(id=>byId.has(id)));
 rawClusters.push(...mustMerge);

 // Reconcile overlapping clusters (only merge two overlapping clusters if union shares a common key and has no forbidden pair!)
 const parent=[];
 const members=[];
 const idToCluster=new Map();
 const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};

 for(const ids of rawClusters){
  let cur=[...ids];
  const touched=[...new Set(cur.filter(id=>idToCluster.has(id)).map(id=>find(idToCluster.get(id))))];
  if(!touched.length){
   const idx=parent.length;
   parent.push(idx);
   members.push(new Set(cur));
   for(const id of cur)idToCluster.set(id,idx);
  }else{
   // Try merging with each touched cluster if valid; if invalid, drop overlapping IDs from cur
   let base=touched[0];
   let combined=new Set([...members[base],...cur]);
   for(const other of touched.slice(1)){
    const trial=[...combined,...members[other]];
    if(shareCommonKey(trial)&&!hasForbidden(trial)){
     for(const x of members[other])combined.add(x);
     parent[other]=base;
    }
   }
   const trialArr=[...combined];
   if(shareCommonKey(trialArr)&&!hasForbidden(trialArr)){
    members[base]=combined;
    for(const id of combined)idToCluster.set(id,base);
   }else{
    const fresh=cur.filter(id=>!idToCluster.has(id));
    if(fresh.length>=2&&shareCommonKey(fresh)&&!hasForbidden(fresh)){
     const idx=parent.length;
     parent.push(idx);
     members.push(new Set(fresh));
     for(const id of fresh)idToCluster.set(id,idx);
    }
   }
  }
 }

 // Priority for canonical head ID selection
 const reviewedSet=new Set([
  'han-tujia-324-b757f55ce335af',
  'han-tujia-116-db9592bfe661c9','han-tujia-313-7a0182959fa80c','han-tujia-135-7048bb6e3f7c20','han-tujia-645-46eb1dd0894d2f',
  ...Object.keys(vm.runInContext('typeof LEXICAL_TONE_VARIANTS!=="undefined"?LEXICAL_TONE_VARIANTS:{}',ctx)),
  ...Object.keys(vm.runInContext('typeof LONGSHAN_RECORDED_TONES!=="undefined"?LONGSHAN_RECORDED_TONES:{}',ctx)),
  ...Object.keys(vm.runInContext('typeof SEMANTIC_GLOSS_ORDERS!=="undefined"?SEMANTIC_GLOSS_ORDERS:{}',ctx)),
  ...Object.keys(vm.runInContext('typeof EDITORIAL_GLOSS_ADDITIONS!=="undefined"?EDITORIAL_GLOSS_ADDITIONS:{}',ctx))
 ]);
 function headRank(id){
  const w=byId.get(id);
  const allIds=[id,...(w?.mergedWordIds||[])];
  if(allIds.some(x=>reviewedSet.has(x)))return 0;
  if(/^w\d+$/.test(id))return 1;
  if(id.startsWith('stedt-'))return 2;
  if(id.startsWith('yubao-'))return 3;
  if((w?.mergedWordIds?.length||0)>1||(w?.attestations?.length||0)>1)return 4;
  return 5;
 }
 function sortGroup(ids){
  return ids.slice().sort((a,b)=>{
   const ra=headRank(a),rb=headRank(b);
   if(ra!==rb)return ra-rb;
   const wa=byId.get(a),wb=byId.get(b);
   if(ra===4){
    const diff=(wb?.attestations?.length||0)-(wa?.attestations?.length||0);
    if(diff)return diff;
   }
   return (wordOrder.get(a)??0)-(wordOrder.get(b)??0);
  });
 }

 const finalGroups=[];
 const seenRoot=new Set();
 for(let i=0;i<parent.length;i++){
  const r=find(i);
  if(seenRoot.has(r))continue;
  seenRoot.add(r);
  const arr=[...members[r]];
  if(arr.length>=2)finalGroups.push(sortGroup(arr));
 }
 finalGroups.sort((a,b)=>(wordOrder.get(a[0])??0)-(wordOrder.get(b[0])??0));

 fs.writeFileSync(outJs,'// Generated by scripts/assemble-longshan-sense-groups.cjs. Reviewed Longshan lexeme sense groups.\nconst LONGSHAN_SENSE_GROUPS = [\n'+finalGroups.map(g=>' '+JSON.stringify(g)).join(',\n')+'\n];\n');
 const absorbed=finalGroups.reduce((s,g)=>s+g.length-1,0);
 const summary={groups:finalGroups.length,absorbed,badIndex,splitLocked,rejectedKey,rejectedForb};
 fs.writeFileSync(outAudit,JSON.stringify({summary,sampleGroups:finalGroups.slice(0,50).map(ids=>({canonical:ids[0],forms:[...new Set(ids.flatMap(id=>ctx.notationValues(byId.get(id),'ye').map(v=>v.text)))],before:ids.map(id=>({id,zh:byId.get(id).zh})),afterZh:ctx.dictionaryGlosses(ids.map(id=>byId.get(id).zh),'zh').join('; ')}))},null,2));
 console.log('Assembled LONGSHAN_SENSE_GROUPS:',summary);
})();

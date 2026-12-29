/* Presentation index. Word data and source records stay attached to their original IDs. */
'use strict';
const Homophones=(()=>{
 const points=['龙山福石','保靖沙沙','保靖厦','泸溪潭溪'],english=['Longshan Husi','Baojing Sasa','Baojing Xia','Luxi Tanxi'];
 const kinds=['longshan','wanmipo','yangchao','south'];
 const dialect=['龙山','保靖碗米坡','保靖阳朝','南部'];
 const byId=new Map(),bySound=new Map();
 let nextSound=0;
 const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·/'’\-]/g,'');
 // Fold pitch marks only. Preserve vowel quality (ü, ɨ, etc.) and Ye finals.
 const untoned=s=>clean(s).normalize('NFD').replace(/[\u0300\u0301\u0302\u0304\u030c\u0331]/g,'').normalize('NFC');
 function add(map,key,g){
  if(!key)return;
  if(!map.has(key))map.set(key,new Set());
  map.get(key).add(g);
 }
 // Stored readings still identify old links and remain valid search keys.
 const readingIPA=(row,p)=>p===0?longshanDisplayIPA(row[0]):row[0];
 function searchKeys(row,p){
  const values=new Set([clean(row[1]),clean(row[2]),untoned(row[1])]);
  for(const ipa of new Set([row[0],readingIPA(row,p)])){
   const value=clean(ipa),tones=value.match(/\d+/g);
   values.add(value);
   if(tones?.length===1&&row[1])values.add(untoned(row[1])+tones[0]);
  }
  return values;
 }
 // Warm the map in order during the background download. A phonetic query
 // arriving between slices finishes the same map before reading it.
 function indexNextSound(){
  if(nextSound>=HOMOPHONE_GROUPS.length)return;
  const g=HOMOPHONE_GROUPS[nextSound];
  for(const [p,forms] of g)for(const row of forms){
   for(const value of searchKeys(row,p))add(bySound,value,g);
  }
  if(++nextSound===HOMOPHONE_GROUPS.length){
   for(const alias of ['suo53','suɔ53','suo55'])for(const group of byId.get('w2181')||[])if(group[0][0]!==3)add(bySound,alias,group);
  }
 }
 function prepareSearch(inSlices){return inSlices(HOMOPHONE_GROUPS.length-nextSound,indexNextSound);}
 const name=(row,p)=>(p===3?southernDisplay:spellingDisplay)==='ye'?row[2]:row[1];
 const label=(zh,en)=>`<span data-ui-english="${E(en)}">${E(zh)}</span>`;
 // A polyphonic entry can anchor more than one independent group.
 const keys=new Map(),routes=new Map();
 for(const g of HOMOPHONE_GROUPS){
  for(const [,,items] of g)for(const [ids] of items)for(const id of ids)add(byId,id,g);
  const base=(g[0][0]===3?'s':'n')+':'+g[0][2][0][0][0];
  const token=routes.has(base)?base+':'+g[0][1][0][0]:base;
  keys.set(g,token);routes.set(token,g);
 }
 for(const [old,token] of Object.entries(HOMOPHONE_REDIRECTS))routes.set(old,routes.get(token));
 const key=g=>keys.get(g);
 const size=g=>g.reduce((n,b)=>n+b[2].length,0);
 function link(g,id='',q=''){
  const south=g[0][0]===3,pt=g[0][0],first=g[0][1][0];
  const matches=new Map();
  if(q)for(const [p,forms] of g)for(const row of forms){
   if(!searchKeys(row,p).has(q))continue;
   const k=untoned(row[1])===q?clean(row[1]):q;
   if(!matches.has(k))matches.set(k,[row,p]);
  }
  const displayed=matches.size?[...matches.values()]:[[first,pt]];
  const reading=displayed.map(([row,p])=>E(name(row,p))+' /'+E(readingIPA(row,p))+'/').join(' · ');
  const total=size(g)-g.filter(b=>b[2].some(x=>x[0].includes(id))).length;
  if(id&&!total)return byId.get(id)?.size>1?link(g):'';
  const text=id?label('其他同音义项','Other senses'):label('同音总览','Homophones');
  return `<button class="sense-link" data-senses="${E(key(g))}" data-origin="${E(id)}">${text}<span class="sense-reading" data-ui-content>${reading}</span><small>${label(south?'南部':'北部',south?'S':'N')} · ${total}</small> →</button>`;
 }
 function search(){
  if(!state.q||['en','zh'].includes(state.searchLanguage)||state.page!==1)return '';
  const q=clean(state.q);
  if(/\p{Script=Han}/u.test(q))return '';
  while(nextSound<HOMOPHONE_GROUPS.length)indexNextSound();
  const hits=bySound.get(q);
  if(!hits)return '';
  return [...hits].filter(g=>!state.dialect||g.some(([p])=>state.dialect===dialect[p]||(state.dialect==='北部'&&p!==3))).map(g=>link(g,'',q)).join('');
 }
 function links(w){return [...(byId.get(w.id)||[])].map(g=>link(g,w.id)).join('')}
 function badges(w){
  const pts=ENTRY_VARIETIES[w.id];
  return pts?pts.map(p=>`<span class="pill variety-pill variety-${kinds[p]}" data-ui-english="${english[p]}">${points[p]}</span>`).join(''):wordVarietyPill(w);
 }
 // A block already follows class and gloss frequency. Stable partitions
 // preserve both tie orders and never move a sense outside its variety.
 function ranked(items){
  const classes=new Map();
  for(const [ids,pos,tentative] of items){
   const words=ids.map(id=>W[id]).filter(Boolean);if(!words.length)continue;
   const scopes=new Set(words.map(w=>wordLoanInfo(w).scope||''));
   const scope=scopes.size===1?[...scopes][0]:'mixed';
   if(!classes.has(pos))classes.set(pos,[[],[]]);
   classes.get(pos)[scope?1:0].push({ids,pos,tentative,words,scope});
  }
  const buckets=[...classes.values()];
  return buckets.filter(([plain])=>plain.length).concat(buckets.filter(([plain])=>!plain.length))
   .flatMap(([plain,loans])=>plain.concat(loans));
 }
 function overview(token,origin){
  const g=routes.get(token);
  if(!g)return '';
  const current=origin&&byId.get(origin)?.has(g)?origin:'';
  const blocks=g.map(([pt,forms,items])=>{
   const sounds=forms.map(row=>`<span class="sense-reading" data-ui-content>${E(name(row,pt))} <span data-script="ipa">/${E(readingIPA(row,pt))}/</span></span>`).join('');
   let last='';
   const body=ranked(items).map(({ids,pos,tentative,words,scope})=>{
    const badge=scope?wordLoanBadge({_loan:{scope}}):'';
    const w=words[0],gloss=[...new Set(words.flatMap(v=>v.zh?chineseGlossItems(v.zh):[v.en]).filter(Boolean))].slice(0,3).join(w.zh?'；':'; ');
    const selected=ids.includes(current),start=pos!==last;last=pos;
    const abbr=WordClasses.abbreviation(w)||'–';
    return `<button class="sense-row${start?' sense-start':''}${selected?' sense-current':''}" data-open="${E(selected?current:w.id)}"><span class="sense-class${tentative?' tentative':''}" data-ui-english="${E(abbr)}">${E(pos.replace('（动／形待定）',''))}</span><span class="sense-gloss"><span data-ui-content>${E(gloss)}</span>${badge}</span>${selected?label('当前词条','Current'):''}</button>`;
   }).join('');
   return `<section class="sense-block"><header><h3>${label(points[pt],english[pt])}</h3>${sounds}<small>${label(items.length+' 义',items.length+' senses')}</small></header>${body}</section>`;
  }).join('');
  const back=current?`<button data-open="${E(current)}">← ${label('返回词条','Back to entry')}</button>`:`<button data-sense-back="1">← ${label('返回查词','Back to search')}</button>`;
  return `<div class="sense-overview">${back}<h2>${label('同音总览','Homophones')} <small>${label(g[0][0]===3?'南部':'北部',g[0][0]===3?'S':'N')} · ${size(g)}</small></h2>${blocks}<p class="tiny">${label('点释义查看词条。虚线表示词性为推定。新借、半借分别表示整词或部分可能借自汉语。','Select a sense to view its entry. Dotted underlining marks a tentative word class. Loan and Pt. loan indicate possible whole or partial borrowing from Chinese.')}</p></div>`;
 }
 return {links,search,badges,overview,prepareSearch};
})();

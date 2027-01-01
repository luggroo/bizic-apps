'use strict';
let D, S, W, C, R;
const $=s=>document.querySelector(s), E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const searchNormalize=s=>searchNormalizeNormalized(normalize(s));
const searchNormalizeNormalized=s=>s.normalize('NFD').replace(/[\u0300\u0301\u0302\u0304\u030c\u0331]/g,'').replace(/a\u0308/g,'a').normalize('NFC').replace(/v/g,'ü').replace(/ı/g,'i').replace(/[ʔ‘’ʼʻʹ′]/g,"'");
const contains=(s,q)=>searchNormalize(s).includes(searchNormalize(q));
const DEFAULT_STATE={view:'home',keyboardTool:'typing',q:'',scheme:'',pos:'',topic:'',dialect:'',kind:'',status:'',genre:'',collection:'',category:'',sourceFilter:'',dataset:'',priority:'',batch:'',chapter:'1',grammarAnchor:'',grammarSection:'',grammarDialect:'north',grammarSourceScope:'',page:1,exact:false,hideWholeLoans:false,searchLanguage:'',browseWords:false,senses:'',senseOrigin:'',corpusCollection:''};
let state={...DEFAULT_STATE}, currentDetail=null,currentOverlay=null;
let wordExportPending=false;
const titles={knowledge:'语言知识',mobile:'手机应用',keyboard:'输入法',notation:'记音对应与补全',home:'总览',words:'词汇检索',topics:'语法与专题',corpus:'例句语料',sources:'全部文献',history:'历史比较',grammar:'参考语法'};
const descriptions={notation:'',words:'',topics:'按主题浏览研究文献。',corpus:'阅读故事、民歌与日常对话。',sources:'',history:'',grammar:''};
function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.display='none',2400)}
function pill(t,w=false){return `<span class="pill${w?' warn':''}">${E(t)}</span>`}
function opts(values,current,all){return `<option value="">${E(all)}</option>`+[...new Set(values)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'zh')).map(x=>`<option ${x===current?'selected':''} value="${E(x)}">${E(x)}</option>`).join('')}
function select(key,values,label){return `<select data-filter="${key}" aria-label="${E(label)}">${opts(values,state[key],label)}</select>`}
function commonSpellingSelector(){
 if(typeof spellingSelector==='function')return spellingSelector();
 const control=(region,label,key,options)=>{
  let value='accent';try{value=localStorage.getItem(key)||value}catch{}
  return `<label class="spelling-selector">${label}<select data-spelling-display="${region}" aria-label="${label}拼音显示">${options.map(([v,text])=>`<option value="${v}" ${v===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
 };
 return control('north','北部','tujia-north-spelling-v2',[['accent','调号拼音'],['ye','叶式拼音']])+control('south','南部','tujia-south-spelling-v1',[['accent','调号拼音'],['poj','白话字拼音']]);
}
function search(placeholder='搜索词形、中文、英语…'){
 const dictionary=state.view==='words';
 return `<form class="searchbar" id="search-form">${dictionary?'':'<span aria-hidden="true">⌕</span>'}<input id="query" aria-label="搜索" value="${E(state.q)}" placeholder="${placeholder}" autocomplete="off">${dictionary?`<button type="submit" class="search-all" data-search-all>${searchIcon()}<span class="search-language-label"><span>全部搜索</span><small class="tujia-ui" data-ui-tujia="search" lang="tji"></small></span></button>`:'<button type="submit">搜索</button>'}</form>`;
}
function pageHeader(view){return `<div class="eyebrow"><span class="tujia-ui" data-ui-tujia="${view==='topics'?'sources':view}" lang="tji"></span></div><h1>${titles[view]}</h1>${descriptions[view]?`<p class="sub">${descriptions[view]}</p>`:''}`}
function snippet(text,q,n=150){let idx=String(text).toLowerCase().indexOf(String(q).toLowerCase());if(idx<0)idx=0;const start=Math.max(0,idx-45);return (start?'…':'')+E(text.slice(start,start+n))+(start+n<text.length?'…':'')}
function sourceRows(items,limit=items.length){return items.slice(0,limit).map(s=>`<article class="source-row"><div class="filetype">${E(s.originalBook?'词典':s.title.split('.').pop().toUpperCase().slice(0,5))}</div><div class="grow"><h3><button class="card-title" data-open="${s.id}">${E(s.title)}</button></h3><div class="chips">${pill(s.dialect)}${s.topics.slice(0,3).map(t=>pill(t)).join('')}${pill(s.status,s.status.includes('待'))}</div><div class="tiny" style="margin-top:7px">${[s.path,s.locations.join(' / ')].filter(Boolean).map(E).join(' · ')}</div>${state.q&&contains(s.text,state.q)?`<p class="snippet">${s.recognition?.allowAutomaticExcerpts===false?'检索命中'+E(matchedPageLabel(s,state.q))+'；音标请参照原页。':'正文命中'+E(matchedPageLabel(s,state.q))+'：'+snippet(s.text,state.q)}</p>`:''}</div></article>`).join('')}
function topicCards(topics){return `<div class="grid">${topics.map((t,i)=>`<article class="card"><span class="num">${String(i+1).padStart(2,'0')} / RESEARCH TOPIC</span><button class="card-title" data-topic="${E(t.name)}">${E(t.name)} →</button><p style="margin-top:10px">${E(t.summary)}</p><div class="card-foot"><span>${t.sources.length} 份相关资料</span><button data-topic="${E(t.name)}">浏览文献 ↗</button></div></article>`).join('')}</div>`}
function corpusMetadataLabels(values){return values.filter(Boolean).map(value=>`<span>${E(value)}</span>`).join(' · ')}
function corpusCards(items){return `<div class="grid corpus-grid">${items.map(c=>`<article class="card corpus-card"><div class="row"><span class="num grow">${corpusMetadataLabels([...(c.locations||[]),c.genre])}</span></div><button class="corpus-card-content" data-open="${E(c.id)}" aria-label="阅读：${E(c.title)}"><span class="card-title"${c.bookSentence||isBaojingSong(c)||c.textbookLesson?' data-ui-content':''}>${E(c.title)}</span>${c.textbookLesson&&c.titleTu?`<span class="tiny" data-ui-content>${E(c.titleTu)}</span>`:''}${c.survey||c.bookSentence?`<span class="survey-ipa" data-ui-content>/${E(c.ipa||c.originalIPA)}/</span>`:''}${c.bookSentence&&c.annotation?'<span class="tiny">原表标音待核</span>':''}<span class="tiny">阅读 →</span></button>${state.q.trim()?corpusSearchSnippet(c,state.q):''}${S[c.audio]?.media?`<audio controls preload="none" hidden data-media-src="${E(S[c.audio].media)}" aria-label="${E(c.title)}录音"></audio>`:''}</article>`).join('')}</div>`}

const HERO_BIRD_SVG='<svg class="hero-logo" xmlns="http://www.w3.org/2000/svg" viewBox="16 14 219 150" aria-hidden="true" focusable="false"><path fill="#253C6B" d="M188 28l-8 8-22-22h16zm-12 12l-8 8-34-34h16zm-12 12l-8 8-46-46h16z"/><path fill="#B63146" d="M152 64l-20-20H16v57l44 63h127l20-20V81l11-11h11l6-6-6-6h-11l-30-30z"/><path fill="#305A9C" d="M16 44h116l44 44v61H49.524L16 101z"/><path fill="#72B4C7" d="M16 63h108.13L157 95.87V149H49.524L16 101z"/><path fill="#137E78" d="M16 81h100.674L139 103.326V149H49.524L16 101z"/><path fill="#702A65" d="M17.397 103h90.164L117 112.439V149H49.524z"/><path fill="#B63146" d="M48.127 147H204l-17 17H60z"/><path fill="#F9EBD8" d="M188 42l22 22-22 22-22-22z"/><path fill="#224E85" d="M188 53l11 11-11 11-11-11z"/></svg>';
function overview(){if(window.SITE_HOME_HTML)return window.SITE_HOME_HTML;return `<section class="hero"><div class="hero-brand"><div class="hero-brand-left">${HERO_BIRD_SVG}<div class="hero-brand-titles"><small class="tujia-ui" data-ui-tujia="brand" lang="tji">bízīsǎ áhxī</small><h1>毕兹学堂</h1></div></div><p class="sub">土家语词典、语法和语料</p></div>${search('词形、汉语、英语或研究主题…')}<div class="chips">${['水','否定','他砂','哭嫁歌'].map(x=>`<button type="button" data-query="${x}">${x}</button>`).join('')}</div><figure class="home-quote-slot" id="home-quote" aria-label="土家语例句"><div class="hq-b-top"><p class="hq-b-tji" lang="tji" data-script="transliteration" data-ui-content>Cū sā cū sí wǒ miǎo péi, yié huán gá liē sǔ sǔ jié.</p><button type="button" class="hq-b-next" id="home-quote-next">换一句</button></div><figcaption class="hq-b-zh"><span class="hq-b-gloss">初三初四蛾眉夜，夜饭吃了已挂月。</span><span class="hq-b-src">北部 · 龙山 · 俗语谚语</span></figcaption></figure></section>` }

function removeExcludedSource(data){
 const id='1a5k-8h7ZWLI2nZtJGIec5JWSznl4e9Tk';
 data.sources=data.sources.filter(s=>s.id!==id);
 data.sourceVariants=(data.sourceVariants||[]).filter(s=>s.id!==id);
 data.words=data.words.filter(w=>!w.attestations.every(a=>a.source===id));
 const remaining=new Set(data.words.map(w=>w.id));
 data.wordAliases=Object.fromEntries(Object.entries(data.wordAliases||{}).filter(([old,target])=>remaining.has(target)));
 NOTATION_CONFIG.profiles=NOTATION_CONFIG.profiles.filter(p=>p.id!==id&&p.source!==id);
}
function canonicalSource(id){return D.sourceAliases?.[id]||id}
const displayedAttestationsCache=new WeakMap();
function displayedAttestations(w){
 if(displayedAttestationsCache.has(w))return displayedAttestationsCache.get(w);
 const key=a=>JSON.stringify([canonicalSource(a.source),plainTones(a.term).normalize('NFKC').replace(/\s+/g,'').toLowerCase(),(a.en||'').trim()]);
 const stedt=new Set(w.attestations.filter(a=>a.collection==='STEDT').map(key));
 const rows=w.attestations.filter(a=>a.collection!=='Drive 词表'||!stedt.has(key(a)));
 displayedAttestationsCache.set(w,rows);return rows;
}
function wordSources(w){return [...new Set((w.sourceIds||[w.source]).map(canonicalSource))]}
function wordLoanInfo(w){return w._loan||modernChineseLoanInfo(w)}
function wordLoanBadge(w){
 if(typeof modernChineseLoanBadge==='function')return modernChineseLoanBadge(w);
 const {scope}=wordLoanInfo(w);return scope?`<span class="loan-badge" data-loan-scope="${scope}">${{whole:'新借',component:'半借',mixed:'含新借词形'}[scope]}</span>`:'';
}
function wordLoanAccessibleSuffix(w){
 if(typeof modernChineseLoanAccessibleSuffix==='function')return modernChineseLoanAccessibleSuffix(w);
 const {scope}=wordLoanInfo(w);return scope?'，'+{whole:'可能整词借自汉语',component:'部分音节可能借自汉语',mixed:'部分词形可能借自汉语'}[scope]:'';
}
function splitGlossOutsideParens(text,sep){
 const out=[];let cur='',depth=0;
 for(const ch of String(text||'')){
  if('（(['.includes(ch)){depth++;cur+=ch;continue;}
  if('）)]'.includes(ch)){depth=Math.max(0,depth-1);cur+=ch;continue;}
  if(!depth&&sep.test(ch)){if(cur.trim())out.push(cur.trim());cur='';continue;}
  cur+=ch;
 }
 if(cur.trim())out.push(cur.trim());
 return out;
}
function synonymGlossKeys(w){
 const zh=[],en=[],zhSeen=new Set(),enSeen=new Set();
 const addZh=raw=>{const k=normalize(raw);if(k&&!zhSeen.has(k)){zhSeen.add(k);zh.push(k);}};
 const addEn=raw=>{const k=normalize(raw).replace(/^to\s+(?:be\s+)?/,'').trim();if(k&&k!=='etc'&&k!=='etc.'&&k.length>=2&&!enSeen.has(k)){enSeen.add(k);en.push(k);}};
 if(w?.zh){
  for(const rawItem of chineseGlossItems(w.zh)){
   const cleaned=rawItem.replace(/（[^（）]*）|\([^()]*\)|\[[^\[\]]*\]/g,'').replace(/[。！？…]+$/u,'').trim();
   if(!cleaned)continue;
   const isModifierHead=/[、/／]/.test(cleaned)&&/(?:等的?|的)(?:量词|助词|词缀|后缀|前缀|动词|名词|形容词|副词|称呼|泛称|统称|总称|一类|一种|之一|地方|部位|人|物|动作)$/.test(cleaned);
   const isProse=/^(?:用在|用于|表示|形容|指示|泛指|指称|特指|比喻|借指)/.test(cleaned);
   if(isModifierHead||isProse){addZh(cleaned);continue;}
   for(const p of splitGlossOutsideParens(cleaned,/[、/／]/)){
    const pClean=p.replace(/[。！？…]+$/u,'').trim();
    if(!pClean)continue;
    if(/[，,]/.test(pClean)){
     const subs=splitGlossOutsideParens(pClean,/[，,]/).map(s=>s.replace(/[。！？…]+$/u,'').trim()).filter(Boolean);
     const isProverb=subs.length===2&&subs[0].length===4&&subs[1].length===4;
     const allShort=!isProverb&&subs.length>1&&subs.every(s=>s.length<=4&&!/[。：:]/.test(s)&&!/^(?:一种|表状态|形容|泛指|用于|用来|俗称|骂人|表示|用在)/.test(s));
     if(allShort){for(const s of subs)addZh(s);}
     else{
      if(!isProverb&&subs[0]&&subs[0].length<=4&&!/[。：:]/.test(subs[0])&&subs.length>=2&&subs[1].length>=4)addZh(subs[0]);
      addZh(pClean);
     }
    }else{
     const dotParts=pClean.split(/[。：:]/).map(s=>s.trim()).filter(Boolean);
     if(dotParts.length>1&&dotParts[0].length<=4)addZh(dotParts[0]);
     addZh(pClean);
    }
   }
  }
 }
 if(w?.en){
  const cleaned=String(w.en).replace(/\([^()]*\)/g,'').replace(/^\[|\]$/g,'').trim();
  for(const part of splitGlossOutsideParens(cleaned,/[;,/]/))addEn(part);
 }
 return {zh,en};
}
function synonymEntries(w,candidates){
 const excluded=new Set([w.id,...(w.homophoneIds||[]),...(w.lexicalRelatedIds||[])]);
 const keys=synonymGlossKeys(w);
 if(!keys.zh.length&&!keys.en.length)return [];
 const zhSet=new Set(keys.zh),enSet=new Set(keys.en);
 const zhPrimary=keys.zh[0]||'',enPrimary=keys.en[0]||'';
 const scored=[];
 for(let i=0;i<candidates.length;i++){
  const other=candidates[i];
  if(!other||excluded.has(other.id))continue;
  const ok=other._synKeys||(other._synKeys=synonymGlossKeys(other));
  let overlap=0,primary=0;
  for(const k of ok.zh){
   if(zhSet.has(k)){
    overlap++;
    if(k===zhPrimary)primary=Math.max(primary,ok.zh[0]===zhPrimary?2:1);
   }
  }
  for(const k of ok.en){
   if(enSet.has(k)){
    overlap++;
    if(k===enPrimary)primary=Math.max(primary,ok.en[0]===enPrimary?2:1);
   }
  }
  if(overlap>0)scored.push({other,primary,overlap,i});
 }
 scored.sort((a,b)=>b.primary-a.primary||b.overlap-a.overlap||a.i-b.i);
 return scored.slice(0,15).map(x=>x.other);
}
function wordForms(w){return [...(typeof reviewedSpelling==='function'?notationValues(w,'ye').flatMap(v=>[reviewedSpelling(w,v.text,'ye'),reviewedSpelling(w,accentForNotation(w,v),'accent')]):[]),...(isSouthernWord(w)?southernNotationValues(w).flatMap(v=>[v.accent,v.poj]):[]),...(w.forms||[w.term]),...Object.keys(NOTATION_LABELS).flatMap(k=>notationValues(w,k).map(x=>x.text)),...notationValues(w,'ye').map(v=>accentForNotation(w,v))]}
function wordSearchText(w){return [...wordForms(w),w.zh,...(w.glosses||[w.en]),w.alt].join(' ')}
function previousTranscriptionHTML(a){
 const source=a.dictionarySource,printed=source?.printedIPA;
 if(!printed&&(!a.originalTerm||!a.parserCorrection))return '';
 const label=a.correctionStatus==='unverif'
  ?'<span data-ui-english="Provisional correction">暂校，原读待核</span>'
  :'<span data-ui-english="Corrected">校订</span>';
 const page=(source?.previousYe||printed)&&source.page?` <span data-ui-english="(p. ${E(source.page)})">（第 ${E(source.page)} 页）</span>`:'';
 const reading=(ye,ipa)=>(ye?`<span data-ui-content data-script="transliteration">${E(ye)}</span> `:'')+
  `<span data-ui-content data-script="ipa">${ipaReadingHTML(ipa)}</span>`;
 const previous='<span data-ui-english="Previous transcription">原表</span>';
 if(!printed)return `${label} · ${previous}${page} ${reading(source?.previousYe,source?.previousIPA||a.originalTerm)}`;
 const same=source.printedYe===source.previousYe&&printed===source.previousIPA;
 const book=same?'<span data-ui-english="Printed edition and previous transcription">原书与原表</span>':'<span data-ui-english="Printed edition">原书</span>';
 const old=source.previousIPA&&!same?`<br>${previous} ${reading(source.previousYe,source.previousIPA)}`:'';
 return `${label} · ${book}${page} ${reading(source.printedYe,printed)}${old}`;
}
function wordSourceGroups(w){
 const groups=new Map();
 // Sheets supply fallback evidence per entry and canonical source. Filter
 // before grouping so their locators do not leak into a surviving record.
 const fromSheet=a=>/^Sheet\d+!/i.test(a.locator||'');
 const primary=new Set(w.attestations.filter(a=>!fromSheet(a)&&a.term?.trim()).map(a=>canonicalSource(a.source)));
 for(const a of w.attestations){
  const id=canonicalSource(a.source);
  if(fromSheet(a)&&primary.has(id))continue;
  if(!groups.has(id))groups.set(id,{id,records:new Map()});
  const ipa=a.scheme==='IPA'||a.scheme==='STEDT 原始记音';
  // Never pair an edited reading with an IPA form from a different witness.
  const originalIPA=a.dictionarySource&&a.scheme==='叶式拼音'?a.originalIPA||'':'';
  const key=JSON.stringify([ipa,originalIPA,plainTones(a.term).normalize('NFKC').replace(/\s+/g,'').toLowerCase(),(a.en||'').trim()]);
  const records=groups.get(id).records;
  if(!records.has(key))records.set(key,{term:a.term,ipa,originalIPA,en:a.en,translations:new Set(),locations:new Set(),notes:new Set()});
  const r=records.get(key);if(a.zh)r.translations.add(a.zh);if(a.locator)r.locations.add(a.locator);if(a.toneReview)r.notes.add(a.toneReview);
  if(a.dictionarySource?.previousIPA||a.dictionarySource?.printedIPA)(r.previous??=new Set()).add(previousTranscriptionHTML(a));
  else if(a.parserCorrection)r.notes.add(a.parserCorrection);
 }
 return [...groups.values()].map(g=>({...g,records:[...g.records.values()]}));
}
// The 1992 title uses the catalogue credit (CiNii BN11319054). Keep the STEDT
// identifiers intact, including the two unpublished Chen questionnaires.
const entryCitations={
 '1VDngCDDjw0JOIYIY2J0-024kzALIHJqf':['李启群等（2021）','Li et al. (2021)','《土家语汉语词典》'],
 'brassett-2004':['Brassett 等（2004）','Brassett & Brassett (2004)','Philip & Cecilia Brassett · Tujia Wordlist'],
 'brassett-2006':['Brassett 等（2006）','Brassett et al. (2006)','Philip Brassett, Cecilia Brassett & Lu Meiyan · The Tujia Language'],
 'stedt-cb523fc3dc':['田德生等（1986）','Tian et al. (1986)','《土家语简志》'],
 'stedt-610ab69a37':['黄布凡主编（1992）','Huang, ed. (1992)','《藏缅语族语言词汇》'],
 'stedt-7fd6565400':['孙宏开等（1991）','Sun et al. (1991)','《藏缅语语音和词汇》'],
 'stedt-24cc5bbb03':['陈康（1986a）','Chen (1986a)','Body Parts Questionnaire (Tujia A) · Chen 86 TuBQ'],
 'stedt-4fdbdbf516':['陈康（1986b）','Chen (1986b)','Body Parts Questionnaire (Tujia B) · Chen 86 TuMQ'],
 'stedt-7d44caef06':['Matisoff（1994）','Matisoff (1994)','James A. Matisoff · Personal communication'],
 '129i49OLgzuSONFwWnK20mUjMJ5vH86FF':['田禹顺、田辉（2021）· 坡脚','Tian & Tian (2021) · Pojiao','《汉土家语词典》'],
 '1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ':['向魁益等（2012）','Xiang et al. (2012)','《保靖县土家语实录》'],
 'yubao-60756':['中国语保（保靖阳朝）','Yubao (Baojing Yangchao)','中国语言资源保护工程 · 保靖阳朝'],
 'yubao-60757':['中国语保（龙山）','Yubao (Longshan)','中国语言资源保护工程 · 龙山'],
 'yubao-60823':['中国语保（保靖碗米坡）','Yubao (Baojing Wanmipo)','中国语言资源保护工程 · 保靖碗米坡'],
 'yubao-60824':['中国语保（泸溪潭溪）','Yubao (Luxi Tanxi)','中国语言资源保护工程 · 泸溪潭溪'],
 'luxi-li-2000':['李敬忠（2000）','Li Jingzhong (2000)','《泸溪土家语》'],
 'nanbu-xiang':['向亮','Xiang Liang','《南部土家语研究》'],
 'zhang-jun-2006':['张军（2006）','Zhang Jun (2006)','《土家语语音研究》']
};
// Older reader shells may lack the shared dictionary views.
function desktopView(){return typeof desktopReader==='undefined'?null:desktopReader}
function dictionaryProvenance(w,variants='',readingNotes=''){
 const groups=wordSourceGroups(w);
 if(!groups.length&&!readingNotes&&!desktopView())return '';
 const bySource=typeof exampleSources==='function'?exampleSources(w):new Map();
 const sources=groups.map(({id,records})=>{
  const examples=bySource.get(id)||[];
  const count=examples.length?`<small class="citation-example-count" data-ui-english="${examples.length} ${examples.length===1?'example':'examples'}">${examples.length} 条例句</small>`:'';
  const [zh,en,title]=entryCitations[id]||[S[id].title,S[id].title,''];
  const terms=[...new Map(records.map(r=>[JSON.stringify([r.ipa,r.originalIPA,phon(r.term)]),r])).values()];
  const long=terms.some(r=>r.term.length+(r.originalIPA?.length||0)>14)||terms.map(r=>r.term).join(' · ').length>24;
  const form=r=>{
   const text=phon(r.term);
   if(!r.originalIPA)return `<span class="word" data-script="${r.ipa?'ipa':'transliteration'}" data-ui-content>${r.ipa?ipaReadingHTML(text):E(text)}</span>`;
   const ye=text.split('、'),sounds=r.originalIPA.split('、');
   const pairs=ye.length===sounds.length?ye.map((y,i)=>[y,sounds[i]]):[[text,r.originalIPA]];
   return pairs.map(([y,sound])=>`<span class="citation-pair" data-ui-content><span class="word" data-script="transliteration">${E(y)}</span> <span class="citation-ipa" data-script="ipa">${ipaReadingHTML(sound)}</span></span>`).join('');
  };
  const lines=records.map(r=>{
   const meanings=[[...r.translations].join('；'),r.en].filter(Boolean);
   const locations=[...r.locations];
   const locator=locations.every(s=>/^第 *\d+ *页$/.test(s))&&locations.length>1
    ?'第 '+locations.map(s=>s.match(/\d+/)[0]).join('、')+' 页':locations.join(' · ');
   return `<div class="citation-record">${terms.length>1?form(r):''}
    <span data-ui-content>${meanings.map(E).join(' · ')}</span>
    ${locator?`<div class="citation-location" data-ui-content>${E(locator)}</div>`:''}
    ${[...r.previous||[]].map(old=>`<div class="citation-location">${old}</div>`).join('')}
    ${[...r.notes].map(n=>`<p class="notice warn">${E(n)}</p>`).join('')}</div>`;
  }).join('');
  return `<details class="source-word-record" data-source-id="${E(id)}">
   <summary><span class="citation-line${long?' citation-long':''}"><span class="citation-name" data-ui-english="${E(en)}">${E(zh)}</span><span class="citation-forms">${terms.map(form).join(long?'':' · ')}${count}</span></span></summary>
   <div class="citation-body">${title?`<div class="citation-title" data-ui-content>${E(title)}</div>`:''}${lines}${examples.length?citationExamplesHTML(examples):''}</div>
  </details>`;
 }).join('');
 if(desktopView())return desktopReader.evidence(w,variants,sources,groups.length,readingNotes);
 return `<details class="entry-sources"><summary><span>出处与原记音</span><span class="citation-count">${groups.length}</span></summary>${readingNotes}${sources}</details>`;
}

// Separate indices prevent short spelling queries from matching inside English words.
const wordSearchIndex=new WeakMap();
const wordToneIndex=new WeakMap();
// Keep vowel distinctions and the existing spelling aliases while retaining
// the tone marks that ordinary search deliberately ignores.
function toneSearchParts(value,quoted=false){
 const text=normalize(value).normalize('NFD').replace(/a\u0308/g,'a').replace(/\u0302/g,'')
  .replace(/v/g,'u\u0308').replace(/ı/g,'i').replace(/[ʔ‘’ʼʻʹ′]/g,"'");
 const parts=[];
 for(const c of text){
  if(/[\u0300\u0301\u0304\u030c\u0331]/.test(c)){if(parts.length)parts[parts.length-1].tone+=c;}
  else if(/\p{M}/u.test(c)){if(parts.length)parts[parts.length-1].base+=c;}
  else if(!(quoted?/[\s-]/:/[\s'-]/).test(c))parts.push({base:c,tone:''});
 }
 return parts;
}
function wordToneMatches(w,index,query,quoted){
 let cached=wordToneIndex.get(w);if(!cached){cached={};wordToneIndex.set(w,cached);}
 const key=quoted?'quoted':'unquoted';
 if(!cached[key]){
  // Old cached indexes have no toneForms; their displayed spellings still
  // allow correct ranking until the updated search index is loaded.
  const forms=index.toneForms||[w.term,...(w.forms||[]),...Object.values(w._display||{}).flatMap(values=>values.map(v=>v.text))].filter(Boolean);
  cached[key]=forms.map(form=>toneSearchParts(form,quoted));
 }
 return cached[key].some(form=>{
  for(let start=0;start+query.length<=form.length;start++){
   if(query.every((part,i)=>part.base===form[start+i].base&&(!part.tone||part.tone===form[start+i].tone)))return true;
  }
  return false;
 });
}
const englishTokens=s=>normalize(s).match(/[a-z]+(?:'[a-z]+)?/g)||[];
function searchableEnglish(value){
 const text=String(value),noteStart=/^\(\s*(?:note\s*:|the\s+source\s+word\s+['"‘“]|(?:(?:original(?:\s+stedt)?|source|the)\s+)?english\s+['"‘“])/i;
 if(!text.includes('('))return text;
 let output='';
 for(let i=0;i<text.length;){
  if(text[i]==='('&&noteStart.test(text.slice(i))){
   let depth=0;
   do{if(text[i]==='(')depth++;else if(text[i]===')')depth--;i++}while(i<text.length&&depth);
   output+=' ';
  }else output+=text[i++];
 }
 return output;
}
function indexedWord(w){
 if(w._search)return w._search;
 if(wordSearchIndex.has(w))return wordSearchIndex.get(w);
 const rawForms=wordForms(w).filter(Boolean);
 // Index the representative Longshan reading alongside the source transcriptions.
 if(w.notations&&wordVarietyInfo(w).kind==='longshan'){
  // Apply the same lexical reviews as the displayed readings before adding tone aliases.
  for(const text of wordIPA(w))rawForms.push(...longshanSearchForms(text));
  if(typeof ENTRY_PHONES!=='undefined'){
   const main=entryPronunciation(w,completeSpellings(w));
   if(main)rawForms.push(...longshanSearchForms(main));
  }
 }
 const forms=[...new Set(rawForms.map(searchNormalize))];
 const explicitSouthern=[];
 if(typeof southernSpelling==='function')for(const a of w.attestations||[]){
  if(a.dialect!=='南部')continue;
  const spelling=southernSpelling(a.correctedTerm||a.term,a.source,true);
  if(spelling)explicitSouthern.push(spelling.accent,spelling.poj);
 }
 const toneForms=[...new Set([...rawForms,...explicitSouthern].map(normalize).filter(f=>/[\u0300\u0301\u0304\u030c\u0331]/.test(f.normalize('NFD'))))];
 const chinese=[w.zh,...(w.zhVariants||[])].filter(Boolean).flatMap(s=>s.split(/[;；/／]/)).map(normalize);
 const english=[w.en,...(w.glosses||[])].filter(Boolean).flatMap(s=>searchableEnglish(s).split(/[;；/／]/)).map(normalize);
 const index={forms,toneForms,hasGlottal:rawForms.some(f=>f.includes('ʔ')),chinese,english,englishWords:null};wordSearchIndex.set(w,index);return index;
}
// Only retain the current query. Score each matching row once per language,
// including the scores that the grouped results and cards need later.
let wordQueryCache;
function wordQuery(){
 const raw=state.q.trim(),exact=state.exact;
 if(wordQueryCache?.raw===raw&&wordQueryCache.exact===exact)return wordQueryCache;
 const q=searchNormalize(raw),quoted=q.includes("'"),compact=t=>t.replace(quoted?/[\s\-]/g:/[\s'\-]/g,'');
 const toneParts=toneSearchParts(raw,quoted),hasTone=toneParts.some(part=>part.tone),normal=normalize(raw);
 return wordQueryCache={raw,q,normal,compact,compactQuery:compact(q),quoted,tokens:englishTokens(raw),
  toneParts,hasTone,exact,hasHan:/\p{Script=Han}/u.test(normal),scores:new WeakMap()};
}
function tujiaSearchScore(index,query){
 const {q,compact,compactQuery,quoted,exact}=query;
 // A bare apostrophe searches the recorded consonant, not spelling separators.
 if(q==="'")return !exact&&index.hasGlottal?80:0;
 const boundary=quoted?/[\s\-0-9]+/:/[\s'\-0-9]+/;
 let score=0;
 for(const f of index.forms){
  if(f===q||(compactQuery&&compact(f)===compactQuery))return 100;
  if(exact||score===80||!f.includes(q))continue;
  if(f.split(boundary).includes(q))score=80;
  else if(q.length>=2)score=Math.max(score,f.startsWith(q)?50:40);
 }
 return score;
}
function chineseSearchScore(w,index,query){
 if(w.zh==='肠硬阻'&&query.normal==='肠梗阻')return 100;
 if(index.chinese.includes(query.normal))return 100;
 return !query.exact&&query.hasHan&&index.chinese.some(f=>f.includes(query.normal))?60:0;
}
// Materialize tokens only when required. The native/offline and old prepared
// indexes already serialize them as an array.
function englishWordSet(index){
 if(index.englishWords===null||index.englishWords===undefined)index.englishWords=new Set(index.english.flatMap(englishTokens));
 else if(Array.isArray(index.englishWords))index.englishWords=new Set(index.englishWords);
 return index.englishWords;
}
function englishSearchScore(index,query){
 if(index.english.includes(query.normal))return 100;
 if(!query.exact&&query.tokens.length){
  // An ASCII gloss cannot contain a token without containing its letters.
  // For non-ASCII glosses retain the full Unicode normalization path.
  const token=query.tokens[0];
  if(index.englishWords==null&&!index.english.some(f=>f.includes(token)||/[^\x00-\x7f]/.test(f)))return 0;
  const words=englishWordSet(index);
  if(query.tokens.every(t=>words.has(t)))return 70;
 }
 return 0;
}
function wordSearchScore(w,language=state.searchLanguage){
 const query=wordQuery(),lang=language||'';if(!query.raw)return 1;
 const cached=query.scores.get(w);
 if(cached?.[lang]!==undefined)return cached[lang];
 const index=indexedWord(w);
 let tujia=cached?.tujia,zh=cached?.zh,en=cached?.en,score;
 if(!lang||lang==='tujia')tujia??=tujiaSearchScore(index,query);
 if(!lang||lang==='zh')zh??=query.q==="'"?0:chineseSearchScore(w,index,query);
 if(!lang||lang==='en')en??=query.q==="'"?0:englishSearchScore(index,query);
 score=lang==='tujia'?tujia:lang==='zh'?zh:lang==='en'?en:lang?0:Math.max(tujia,zh,en);
 // Nonmatches need no cache allocation: only hits are regrouped or displayed.
 if(score||cached)query.scores.set(w,{...cached,tujia,zh,en,[lang]:score});
 return score;
}
function searchIcon(){return '<svg class="search-language-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>'}
// The form's first submit button searches every language, including on Enter.
// These separate actions submit the current input within a single language.
function languageSearchButtons(){return `<div class="search-languages" role="group" aria-label="搜索语言">${[['tujia','只逻土话','searchTujia'],['zh','只逻客话','searchZh'],['en','只逻英语','searchEn']].map(([v,t,key])=>`<button type="submit" form="search-form" data-search-language="${v}">${searchIcon()}<span class="search-language-label"><span>${t}</span><small class="tujia-ui" data-ui-tujia="${key}" lang="tji"></small></span></button>`).join('')}</div>`}
function searchScopeLabel(){return {tujia:'搜索范围：土话',zh:'搜索范围：客话',en:'搜索范围：英语'}[state.searchLanguage]||'搜索范围：土话、客话、英语'}
function rankedWords(items,language=state.searchLanguage){
 const {hasTone,toneParts,quoted}=wordQuery(),preferTone=hasTone&&(!language||language==='tujia');
 return items.map(w=>{
  const score=wordSearchScore(w,language);
  return {w,score,tone:score>0&&preferTone&&wordToneMatches(w,indexedWord(w),toneParts,quoted)};
 }).filter(x=>x.score>0).sort((a,b)=>Number(b.tone)-Number(a.tone)||b.score-a.score).map(x=>x.w);
}

function wordMatches(w){return (!state.hideWholeLoans||wordLoanInfo(w).scope!=='whole')&&wordSearchScore(w)>0&&(!state.scheme||w.schemes.includes(state.scheme))&&(!state.pos||WordClasses.matches(w,state.pos))&&(dialectMatches(w)||!!desktopView()?.matchesPoint(w))&&(!state.category||wordSemanticCategories(w).includes(state.category))&&(!state.sourceFilter||wordSources(w).includes(canonicalSource(state.sourceFilter)))}
function sourceMatches(s){return (!state.grammarSourceScope||s.grammarScope===state.grammarSourceScope)&&(!state.batch||!!s.recognition)&&(!state.priority||(state.priority==='全部待解析'?!!s.parsePriority:s.parsePriority?.tier===state.priority))&&(!state.q||contains(s.title+' '+(s.variantSearch||'')+' '+s.path+' '+s.text,state.q))&&(!state.topic||s.topics.includes(state.topic))&&dialectMatches(s)&&(!state.kind||s.kind===state.kind)&&(!state.status||s.status===state.status)}
function pager(n,pageSize=40){const pages=Math.max(1,Math.ceil(n/pageSize));state.page=Math.min(state.page,pages);return `<div class="pager"><button data-page="${state.page-1}" ${state.page<=1?'disabled':''}>← 上一页</button><span>${state.page} / ${pages}</span><button data-page="${state.page+1}" ${state.page>=pages?'disabled':''}>下一页 →</button></div>`}
function chineseGlossItems(value){
 const text=(value||'').replaceAll('肠硬阻','肠梗阻').replaceAll('（原英文截断）','');
 // Match source sense markers as tokens so numbers in the definition stay intact.
 const tokens=text.match(/[（(](?:[1-9]|1[0-9]|20)[）)]|[\s\S]/gu)||[];
 const items=[];let part='',depth=0;
 const flush=()=>{const item=part.trim();if(item)items.push(item);part='';};
 for(const ch of tokens){
  const marker=/^(?:[（(][0-9]+[）)]|[①-⑳])$/u.test(ch);
  if(!depth&&(marker||'；;'.includes(ch))){
   if(marker&&(ch==='①'||/^[（(]1[）)]$/u.test(ch))&&/[。：:]$/u.test(part.trimEnd())){
    part=part.trimEnd().slice(0,-1)+'：';
   }else{
    part=part.trimEnd().replace(/[。，、]$/u,'');flush();
   }
   continue;
  }
  part+=ch;
  if('（(['.includes(ch))depth++;
  if('）)]'.includes(ch))depth=Math.max(0,depth-1);
 }
 flush();return items;
}
function wordCardGloss(w){
 const parts=chineseGlossItems(w.zh);
 if(desktopView())return desktopReader.cardGloss(w,parts);
 const hit=parts.find(z=>normalize(z)===normalize(state.q.trim()))||parts[0];
 const others=parts.filter(z=>z!==hit);
 return E([hit,...others.slice(0,2)].filter(Boolean).join('；')+(others.length>2?'…':''))+(w.en?`<span class="${w.zh?'tiny ':''}word-card-english" lang="en">${E(w.en)}</span>`:'');
}
function wordTable(items){return `<div class="word-grid">${items.map(w=>`<article class="word-card"><button class="word-card-content" data-open="${w.id}" aria-label="${E(w.zh?chineseGlossItems(w.zh).join('；'):w.en)}，查看词条${wordLoanAccessibleSuffix(w)}"><span class="word-card-heading">${wordCardNotation(w,WordClasses.inline(w))}</span><span class="word-card-definition"><span class="word-card-meaning" data-ui-content>${wordCardGloss(w)}</span><span class="word-card-dialect">${desktopView()?.badges(w)??(typeof Homophones==='undefined'?wordVarietyPill(w):Homophones.badges(w))}${wordLoanBadge(w)}${!wordIPA(w).length?'<span class="tiny">IPA 待校核</span>':''}</span></span></button></article>`).join('')}</div>`}


const WORD_PAGE_SIZE=16;
const DISCOVERY_SIZE=12;
function shuffleWords(words){
 for(let i=words.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [words[i],words[j]]=[words[j],words[i]];
 }
 return words;
}
let randomWordSelection={key:'',ids:[]};
function randomWordItems(items,refresh=false){
 const key=JSON.stringify([state.dialect,state.pos,state.category,state.sourceFilter,state.scheme,state.hideWholeLoans]);
 const byId=new Map(items.map(w=>[w.id,w]));
 if(!refresh&&randomWordSelection.key===key&&randomWordSelection.ids.length&&randomWordSelection.ids.every(id=>byId.has(id)))return randomWordSelection.ids.map(id=>byId.get(id));
 const previous=new Set(randomWordSelection.ids),seen=new Set();
 const eligible=items.filter(w=>{
  if(!String(w.zh||w.en||'').trim()||/^[-–]/.test(w.term)||WordClasses.matches(w,'affix'))return false;
  const k=normalize(notationHead(w))+'|'+normalize(w.zh||w.en)+'|'+w.dialect;
  if(seen.has(k))return false;seen.add(k);return true;
 });
 // Prefer new cards, reusing scarce varieties only when necessary.
 shuffleWords(eligible);
 const pool=refresh?eligible.filter(w=>!previous.has(w.id)).concat(eligible.filter(w=>previous.has(w.id))):eligible;
 const chosen=new Set();
 // Count each card once, even when it carries multiple variety badges.
 const remaining=new Map([['longshan',2],['yangchao',2],['wanmipo',2],['south',2]]);
 for(const w of pool){
  const kind=wordVarietyInfo(w).kind,needed=remaining.get(kind);
  if(!needed)continue;
  chosen.add(w);
  if(needed===1)remaining.delete(kind);else remaining.set(kind,needed-1);
  if(!remaining.size)break;
 }
 for(const w of pool){
  if(chosen.size===DISCOVERY_SIZE)break;
  chosen.add(w);
 }
 const cards=shuffleWords([...chosen]);
 randomWordSelection={key,ids:cards.map(w=>w.id)};
 return cards;
}
function wordView(){
 if(state.senses&&typeof Homophones!=='undefined'){
  const page=Homophones.overview(state.senses,state.senseOrigin);
  if(page)return pageHeader('words')+search()+page;
 }
 const activeFilters=[state.pos,state.dialect,state.category,state.sourceFilter,state.exact,state.hideWholeLoans].filter(Boolean).length;
 const filters=`<details class="filter-disclosure" ${activeFilters?'open':''}><summary>筛选 ${activeFilters?`<span class="filter-count">${activeFilters}</span>`:''}</summary><div class="filters">${WordClasses.selector(state.pos)}${dialectSelector()}${select('category',SEMANTIC_GROUP_ORDER,'全部语义分类')}<select data-filter="sourceFilter" aria-label="文献来源"><option value="">全部文献</option>${(D._wordSourceFilters||[...new Set(D.words.flatMap(wordSources))]).map(id=>`<option value="${id}" ${state.sourceFilter===id?'selected':''}>${E(S[id].title)}</option>`).join('')}</select><label><input type="checkbox" id="exact" ${state.exact?'checked':''}>完整词形／义项匹配</label><label class="loan-filter" title="保留半借及含其他词形的词条"><input type="checkbox" id="hide-whole-loans" ${state.hideWholeLoans?'checked':''}>隐藏整词新借</label><button id="reset">清除筛选</button></div><p class="loan-key">虚线词性为本站借助 AI 推测，可能有误；点按词条中的词性可查看依据。</p><p class="loan-key">新借：整词可能借自汉语；半借：部分可能借自汉语。</p></details>`;
 const progress=typeof wordBatches==='undefined'?'':wordBatches.status();
 return pageHeader('words')+search()+languageSearchButtons()+progress+filters+'<div id="word-results">'+wordResults()+'</div>';
}
function wordIndexPartial(){return typeof wordBatches!=='undefined'&&wordBatches.partial;}
function wordEmpty(){return wordIndexPartial()?'<div class="empty">已载入的词条中暂无匹配。</div>':empty();}
// Cache the ordered results, not the HTML: cards still render from the current
// records, spelling and interface settings on every page.
let wordResultCache;
function invalidateWordResults(){wordResultCache=wordQueryCache=undefined;}
function orderedWordResults(reader){
 const key=JSON.stringify([viewHash({...state,page:1}),
  typeof spellingDisplay==='undefined'?'':spellingDisplay,typeof southernDisplay==='undefined'?'':southernDisplay,
  location.pathname,location.search]);
 if(wordResultCache?.words===D.words&&wordResultCache.key===key&&wordResultCache.reader===reader)return wordResultCache;
 let items=D.words.filter(wordMatches);
 const grouped=state.q.trim()&&reader?.groupResults(items);
 if(state.q.trim()&&!grouped)items=rankedWords(items);
 if(state.browseWords&&!state.q.trim()){
  const collator=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
  items=items.map(w=>({w,key:notationHead(w)})).sort((a,b)=>collator.compare(a.key,b.key)).map(x=>x.w);
 }
 return wordResultCache={words:D.words,key,reader,items,grouped};
}
function wordResults(){
 const discovery=!state.q.trim()&&!state.browseWords;
 if(discovery){wordResultCache=undefined;const chosen=randomWordItems(D.words.filter(wordMatches));return `<div class="section-head"><h2>遇见几个土家语词</h2><button id="shuffle-words">换一组</button></div>`+(chosen.length?wordTable(chosen):wordEmpty())+`<div class="detail-actions"><button id="browse-all-words">浏览全部词汇 →</button></div>`}
 const {items,grouped}=orderedWordResults(desktopView());
 const pg=pager(items.length,WORD_PAGE_SIZE);
 const start=(state.page-1)*WORD_PAGE_SIZE;
 return (typeof Homophones==='undefined'?'':Homophones.search())+`<div class="result-head"><div class="result-summary"><span>${items.length.toLocaleString()} 个词条</span>${state.q.trim()?`<small class="search-scope" role="status">${searchScopeLabel()}</small>`:''}</div><button id="export-words"${wordExportPending?' disabled aria-busy="true"':wordIndexPartial()?' disabled':''}>${wordExportPending?'正在准备导出…':'导出当前检索 JSON'}</button></div>`+(items.length?(grouped?grouped(start,WORD_PAGE_SIZE):wordTable(items.slice(start,start+WORD_PAGE_SIZE))):wordEmpty())+pg+`<div class="detail-actions"><button id="discover-words">随机看词</button></div>`;
}
function refreshWordResults(){
 // Update only the results, so a draft, an IME composition, an open filter
 // and the reader's place in an open entry survive the background download.
 const results=document.getElementById('word-results');
 if(results&&state.view==='words'&&!window.SitePages?.pending){
  const focused=results.contains(document.activeElement)?document.activeElement:null;
  const selected=focused?.dataset.open,control=focused?.id;
  if(state.q.trim()||state.browseWords||!results.querySelector('.word-card')){
   results.innerHTML=wordResults();bindMain();
   const next=selected?[...results.querySelectorAll('[data-open]')].find(b=>b.dataset.open===selected):control?document.getElementById(control):null;
   next?.focus({preventScroll:true});
  }
 }
 const global=document.getElementById('global-words');
 if(global&&state.view==='home'&&state.q&&!window.SitePages?.pending){
  const words=rankedWords(D.words,'');
  global.innerHTML=globalWordResults(words);
  const summary=document.getElementById('global-summary');
  summary.textContent=globalSummary(words.length,summary.dataset.counts.split(','));
 }
 const relations=document.querySelector('#detail[open] [data-word-relations]');
 if(relations&&W[currentDetail])relations.innerHTML=wordRelations(W[currentDetail]);
 if(results||global||relations)window.TujiaUI?.refresh();
}
function empty(){return '<div class="empty">没有匹配的记录。<br><small>试试更短的词、其他拼写，或清除筛选条件。</small></div>'}
function sourcesView(){const items=D.sources.filter(sourceMatches);if(state.priority)items.sort((a,b)=>a.parsePriority.rank-b.parsePriority.rank);else items.sort((a,b)=>Number(!!b.originalBook)-Number(!!a.originalBook));const pg=pager(items.length);return pageHeader('sources')+(state.grammarSourceScope?`<div class="notice">当前仅检索${{north:'北部土家语',south:'南部土家语'}[state.grammarSourceScope]}资料。清除筛选可恢复全部文献。</div>`:'')+`<div class="detail-actions"><button data-recognition-batch="true">扫描文献全文</button></div>`+search('搜索题名、原目录与已提取正文…')+`<div class="filters">${select('topic',D.topics.map(t=>t.name).concat('综合资料'),'全部专题')}${select('kind',D.sources.map(s=>s.kind),'全部资料类型')}${dialectSelector(true)}${select('status',D.sources.map(s=>s.status),'全文收录情况')}<button id="reset">清除筛选</button></div><div class="result-head"><span>${items.length} 份资料</span><button id="export-sources">导出目录 JSON</button></div>`+(items.length?sourceRows(items.slice((state.page-1)*40,state.page*40)):empty())+pg}
function isBaojingSong(c){return c.externalText && c.source==='1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ' && c.genre==='山歌'}
function corpusCollectionKey(c){return isBaojingSong(c)?'baojing-songs':c.survey?'yubao':c.source}
function corpusCollectionTitle(key){return key==='baojing-songs'?'《保靖县土家语实录》· 土家语山歌':key==='tujia-textbook-4'?'《土家语课本》第四册':D.corpus.some(c=>c.source===key&&c.bookSentence)?(entryCitations[key]?.[2]||S[key]?.title||key):key==='yubao'?'中国语言资源保护工程':key==='tlp-longshan'?'《龙山土家语》':D.corpus.some(c=>c.source===key&&!c.survey&&!c.externalText)?'Liao–Brassett 土家语文库':S[key]?.title||key}
function corpusView(){
 const collection=state.corpusCollection||'';
 const matches=c=>(!state.q||contains([c.title,c._titleEnglish||UI_TRANSLATIONS[c.title]||'',c._searchText??c.text,...(c.locations||[]),...(c.people||[])].join(' '),state.q))&&(!state.genre||state.genre===c.genre)&&dialectMatches(c);
 const pool=D.corpus.filter(c=>!collection||corpusCollectionKey(c)===collection),items=pool.filter(matches);
 const controls=search('搜索中文、音标、地点或标题…')+`<div class="filters">${dialectSelector()}${select('genre',pool.map(c=>c.genre),'全部体裁')}<button id="reset">清除筛选</button></div>`;
 if(!collection&&state.q.trim()){
  state.page=Math.min(state.page,Math.max(1,Math.ceil(items.length/40)));
  return pageHeader('corpus')+controls+`<div class="result-head"><span>${items.length} 篇匹配语料</span></div>`+(items.length?corpusCards(items.slice((state.page-1)*40,state.page*40))+pager(items.length):empty());
 }
 if(!collection){
  const groups=new Map();for(const c of items){const key=corpusCollectionKey(c);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c)}
  return pageHeader('corpus')+controls+(groups.size?`<div class="grid corpus-grid">${[...groups].map(([key,entries])=>{const count=entries[0]?.bookSentence?`${entries.length} 条例句`:`${entries.length} 篇${state.q||state.genre||state.dialect?'匹配语料':''}`;return `<article class="card corpus-card"><button class="corpus-card-content" data-corpus-collection="${E(key)}"><span class="card-title">${E(corpusCollectionTitle(key))}</span><span>${corpusMetadataLabels([...new Set(entries.map(c=>c.genre))])}</span><span class="tiny">${count} · 查看篇目 →</span></button></article>`}).join('')}</div>`:empty());
 }
 state.page=Math.min(state.page,Math.max(1,Math.ceil(items.length/40)));
 const count=pool[0]?.bookSentence?`${items.length} 条例句`:`${items.length} 篇语料`;
 return `<button data-corpus-collection="">← 全部来源</button><h1>${E(corpusCollectionTitle(collection))}</h1>`+controls+`<div class="result-head"><span>${count}</span></div>`+(items.length?corpusCards(items.slice((state.page-1)*40,state.page*40))+pager(items.length):empty());
}

function topicsView(){return pageHeader('topics')+search('搜索专题名称或研究方向…')+topicCards(D.topics.filter(t=>!state.q||contains(t.name+' '+t.summary,state.q)))}
function globalSummary(count,others){
 const [corpus,chapters,recon]=others;
 return `“${state.q}” · 词汇 ${count}${wordIndexPartial()?'+':''} · 语料 ${corpus} · 语法章节 ${chapters} · 历史比较 ${recon}`;
}
function globalWordResults(words){
 const action=wordIndexPartial()?'检索词汇 →':`查看全部 ${words.length} 条 →`;
 return `<div class="section-head"><h2>词汇</h2><button data-results="words">${action}</button></div>`+(typeof Homophones==='undefined'?'':Homophones.search())+(words.length?(desktopView()?.groupResults(words,'')(0,8)??wordTable(words.slice(0,8))):wordEmpty());
}
function globalView(){const chapters=Object.values(DIALECT_GRAMMARS).flat().filter(g=>contains(g.title+' '+g.sections.map(s=>s.title+' '+s.query).join(' '),state.q));const recon=D.reconstructions.filter(r=>!r.componentOf&&reconstructionMatches(r));const words=rankedWords(D.words,'');const corpus=D.corpus.filter(c=>contains(c.title+' '+(c._titleEnglish||UI_TRANSLATIONS[c.title]||'')+' '+(c._searchText??c.text),state.q));const others=[corpus.length,chapters.length,recon.length];return `<div class="eyebrow"><span class="tujia-ui" data-ui-tujia="brand" lang="tji"></span> / <span class="tujia-ui" data-ui-tujia="search" lang="tji"></span></div><h1>检索整个知识库</h1>${search('词形、释义与语料…')}${typeof wordBatches==='undefined'?'':wordBatches.status()}<p class="sub" id="global-summary" data-counts="${others.join(',')}">${E(globalSummary(words.length,others))}</p>${chapters.length?`<div class="section-head"><h2>参考语法</h2></div><div class="chips">${chapters.map(g=>`<button data-chapter="${g.id}" data-grammar-dialect="${g.dialect}">${GRAMMAR_LABELS[g.dialect]} · §${g.id} ${E(g.title)}</button>`).join('')}</div>`:''}${recon.length?`<div class="section-head"><h2>历史比较</h2><button data-results="history">查看全部 ${recon.length} 条 →</button></div>${reconstructionTable(recon.slice(0,6))}`:''}<div id="global-words">${globalWordResults(words)}</div><div class="section-head"><h2>语料</h2><button data-results="corpus">查看全部 ${corpus.length} 段 →</button></div>${corpus.length?corpusCards(corpus.slice(0,3)):empty()}`}
// The URL records the selected page and its controls. History also keeps the
// scroll position and the single detail overlay, so Back works on phones.
const ROUTE_FIELDS={
 knowledge:[],
 home:['q'],
 words:['q','senses','senseOrigin','scheme','pos','dialect','category','sourceFilter','page','exact','hideWholeLoans','searchLanguage','browseWords'],
 sources:['q','topic','dialect','kind','status','priority','batch','grammarSourceScope','page'],
 corpus:['q','dialect','genre','corpusCollection','page'],
 history:['q','page'],
 grammar:['q','grammarAnchor'],
 notation:[],
 mobile:[],
 keyboard:['keyboardTool']
};
if(window.AcademyReader){ROUTE_FIELDS.settings=[];titles.settings='设置';}
let navigationReady=false,restoringNavigation=false,closingDetail=false,navigationSerial=0,lastNavigationToken='';
const navigationPositions=new Map();
function cleanViewState(value){
 const next={...DEFAULT_STATE};
 for(const key of Object.keys(next))if(Object.hasOwn(value||{},key))next[key]=value[key];
 if(next.view==='topics')next.view='sources';
 if(next.view==='sources'&&!window.AcademyReader)return {...DEFAULT_STATE};
 if(next.view==='saved'||!Object.hasOwn(ROUTE_FIELDS,next.view))next.view='home';
 for(const key of Object.keys(next))if(typeof DEFAULT_STATE[key]==='string')next[key]=String(next[key]??'').slice(0,2000);
 next.grammarDialect=['north','xiaren','south'].includes(next.grammarDialect)?next.grammarDialect:'north';
 next.chapter=typeof normalizeGrammarChapter==='function'?normalizeGrammarChapter(next.chapter,next.grammarDialect):next.chapter;
 if(typeof grammarResolvePage==='function')Object.assign(next,grammarResolvePage(next));
 if(typeof normalizeGrammarSection==='function')next.grammarSection=normalizeGrammarSection(next.chapter,next.grammarDialect,next.grammarSection,next.grammarAnchor);
 if(D&&next.pos&&typeof WordClasses!=='undefined')next.pos=WordClasses.filterId(next.pos);
 next.page=Number.isFinite(Number(next.page))?Math.max(1,Math.floor(Number(next.page)||1)):1;
 next.exact=next.exact===true||next.exact==='1';
 next.hideWholeLoans=next.hideWholeLoans===true||next.hideWholeLoans==='1';
 next.browseWords=next.browseWords===true||next.browseWords==='1';
 if(next.keyboardTool!=='converter')next.keyboardTool='typing';
 if(!['','tujia','zh','en'].includes(next.searchLanguage))next.searchLanguage='';
 if(!['','north','south'].includes(next.grammarSourceScope))next.grammarSourceScope='';
 if(next.corpusCollection&&D&&!D.corpus.some(c=>corpusCollectionKey(c)===next.corpusCollection))next.corpusCollection='';
 return next;
}
function viewHash(value=state){
 const params=new URLSearchParams();
 for(const key of ROUTE_FIELDS[value.view]||[]){
  const v=value[key];
  if(v!==DEFAULT_STATE[key]&&v!==''&&v!=null)params.set(key,typeof v==='boolean'?(v?'1':'0'):String(v));
 }
 const route=value.view==='grammar'?'grammar/'+value.grammarDialect+'/'+value.chapter+(value.grammarSection?'/'+value.grammarSection.split('.').at(-1):''):value.view;
 return '#'+route+(params.size?'?'+params:'');
}
function parseViewHash(hash){
 const [path,query='']=hash.replace(/^#/,'').split('?'),next={...DEFAULT_STATE};
 const grammar=path.match(/^grammar\/(north|xiaren|south)\/(\d+)(?:\/(\d+))?$/);
 const oldAnchor=path.match(/^(?:ref|section)-(north|south)-(\d+)[.-]/);
 if(grammar||oldAnchor){const match=grammar||oldAnchor;next.view='grammar';next.grammarDialect=match[1];next.chapter=match[2];if(grammar?.[3])next.grammarSection=next.chapter+'.'+grammar[3]}
 else next.view=path||'home';
 const params=new URLSearchParams(query);
 for(const key of ROUTE_FIELDS[next.view]||[])if(params.has(key))next[key]=params.get(key);
 if(oldAnchor&&typeof GRAMMAR_ANCHORS!=='undefined'){
  const target=path.startsWith('section-')?path.slice(8).replaceAll('.','-'):'fn-'+path;
  const where=GRAMMAR_ANCHORS[target];if(where){next.chapter=where.chapter;next.grammarAnchor=target;}
 }
 if(next.view==='grammar'&&next.grammarAnchor&&typeof GRAMMAR_ANCHORS!=='undefined'){
  const where=GRAMMAR_ANCHORS[next.grammarAnchor];
  if(where){next.chapter=where.chapter;next.grammarDialect=where.dialect;}
 }
 return {state:cleanViewState(next),anchor:next.grammarAnchor||(oldAnchor?path:'')};
}
function resolveDetailId(value){
 if(typeof value!=='string'||!value)return null;
 const id=Object.hasOwn(D.wordAliases||{},value)?D.wordAliases[value]:value;
 return [W,C,S,R].some(items=>Object.hasOwn(items||{},id))?id:null;
}
function navigationURL(detail=null,value=state){
 const url=new URL(location.href),id=resolveDetailId(detail);
 if(id)url.searchParams.set('id',id);else url.searchParams.delete('id');
 url.hash=viewHash(value);
 return url.pathname+url.search+url.hash;
}
function sharedDetailView(id){return W[id]?'words':C[id]?'corpus':R[id]?'history':window.AcademyReader?'sources':'home'}
function navigationEntry(){return history.state?.tujiaNavigation===1?history.state:null}
function navigationToken(){return location.href+'|'+(navigationEntry()?.key||'')}
function mainOpenDetails(){return [...document.querySelectorAll('#main details')].flatMap((el,i)=>el.open?[i]:[])}
function notationNavigationState(){
 if(state.view!=='notation'||typeof notationState==='undefined')return null;
 const input=document.querySelector('#notation-input')?.value??notationState.input;
 return {source:notationState.source,input,converted:input===notationState.input&&!!notationState.result};
}
function restoreNotationState(snapshot){
 if(!snapshot||typeof NOTATION_CONFIG==='undefined'||!NOTATION_CONFIG.profiles.some(p=>p.id===snapshot.source))return;
 notationState={source:snapshot.source,input:String(snapshot.input??''),result:null};
 if(snapshot.converted)notationState.result=convertNotation(notationState.input,notationState.source);
}
function saveNavigationPosition(){
 const entry=navigationEntry();
 if(!navigationReady||restoringNavigation||window.SitePages?.pending||!entry||viewHash(entry.viewState)!==location.hash)return;
 navigationPositions.set(entry.key,window.scrollY);
 const openDetails=mainOpenDetails();
 const input=entry.notation?document.querySelector('#notation-input')?.value:undefined;
 const notation=input===undefined?entry.notation:{...entry.notation,input,converted:input===entry.notation.input&&entry.notation.converted};
 if(entry.scrollY===window.scrollY&&JSON.stringify(entry.openDetails)===JSON.stringify(openDetails)&&JSON.stringify(entry.notation)===JSON.stringify(notation))return;
 history.replaceState({...entry,scrollY:window.scrollY,openDetails,notation},'',location.href);
}
function newNavigationEntry(detail=null){return {tujiaNavigation:1,key:Date.now()+'-'+(++navigationSerial),viewState:{...state},detail,notation:notationNavigationState(),scrollY:window.scrollY,openDetails:mainOpenDetails()}}
function closeDetailSilently(){
 if(typeof evidenceRequest!=='undefined')evidenceRequest++;
 const dialog=$('#detail');
 dialog.querySelectorAll('audio').forEach(a=>a.pause());
 if(dialog.open)dialog.close();
 document.body.classList.remove('word-detail-open');
 document.querySelectorAll('.word-card-content[aria-pressed=true]').forEach(el=>el.setAttribute('aria-pressed','false'));
 currentDetail=null;currentOverlay=null;
}
function commitDetailNavigation(detail,wasOpen){
 currentOverlay=detail;
 if(!navigationReady||restoringNavigation)return;
 const entry=wasOpen?{...(navigationEntry()||newNavigationEntry()),detail}:newNavigationEntry(detail);
 history[wasOpen?'replaceState':'pushState'](entry,'',navigationURL(detail));
 lastNavigationToken=navigationToken();
}
function restoreDetailNavigation(detail){
 if(typeof detail==='string')openDetail(detail);
 else if(detail?.type==='notation-pair')npShowEvidence(detail.source,detail.kind,detail.key);
}
function finishNavigation(previous){
 if(!navigationReady||restoringNavigation)return;
 const hash=viewHash(),changed=location.hash!==hash,dialog=$('#detail');
 // On first use the grammar module resolves old chapter numbers after loading.
 // Both numbers describe the same page and share one Back entry.
 const prior=previous?.viewState;
 const normalizedChapter=changed&&state.view==='grammar'&&prior?.view==='grammar'&&viewHash(cleanViewState(prior))===hash;
 const newRoute=changed&&!normalizedChapter;
 const entry=newRoute?newNavigationEntry():{...(previous||newNavigationEntry()),viewState:{...state},detail:dialog.open?currentOverlay:null,notation:notationNavigationState(),scrollY:window.scrollY,openDetails:mainOpenDetails()};
 if(window.AcademyReader&&newRoute&&previous)entry.academyParent=true;
 // A link out of a detail replaces the overlay entry; Back returns to its list.
 history[newRoute&&!previous?.detail?'pushState':'replaceState'](entry,'',navigationURL(entry.detail));
 lastNavigationToken=navigationToken();
}
function revealPageAnchor(id){
 const target=document.getElementById(id);
 if(!target)return false;
 for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 return true;
}
function restoreNavigation(fromReader){
 if(!navigationReady||navigationToken()===lastNavigationToken)return;
 const parsed=parseViewHash(location.hash),saved=navigationEntry();
 // A plain fragment link creates a browser entry before the router writes its
 // state. Remember its local parent while the requested page data is loading.
 const hasAppParent=window.AcademyReader&&!saved&&(fromReader===true||!!lastNavigationToken);
 const requestedId=new URLSearchParams(location.search).get('id');
 if(window.SitePages){
  if(!SitePages.isReady(parsed.state,requestedId)){state=parsed.state;closeDetailSilently();}
  if(SitePages.defer(parsed.state,requestedId,()=>{lastNavigationToken='';restoreNavigation(hasAppParent);}))return;
 }
 const sharedId=resolveDetailId(requestedId);
 if(!location.hash&&sharedId)parsed.state.view=sharedDetailView(sharedId);
 const entry=saved&&viewHash(saved.viewState)===location.hash&&resolveDetailId(saved.detail)===sharedId?saved:null;
 restoringNavigation=true;closingDetail=false;
 closeDetailSilently();
 state=cleanViewState(entry?.viewState||parsed.state);
 restoreNotationState(entry?.notation);
 render();
 if(entry?.openDetails){const open=new Set(entry.openDetails);document.querySelectorAll('#main details').forEach((el,i)=>el.open=open.has(i))}
 if(sharedId||entry?.detail)restoreDetailNavigation(sharedId||entry.detail);
 const restored={...(entry||newNavigationEntry()),viewState:{...state},detail:$('#detail').open?currentOverlay:null,notation:notationNavigationState(),scrollY:entry?(navigationPositions.get(entry.key)??entry.scrollY??0):0,openDetails:mainOpenDetails()};
 if(hasAppParent)restored.academyParent=true;
 history.replaceState(restored,'',navigationURL(restored.detail));
 lastNavigationToken=navigationToken();
 const token=lastNavigationToken;
 // New mobile chapter selections should open at the reading title. Back/Forward
 // still restores their own saved scroll position; explicit anchors take priority.
 const jumpToChapter=!entry&&!parsed.anchor&&state.view==='grammar'&&typeof grammarShouldJumpToReadingTitle==='function'&&grammarShouldJumpToReadingTitle();
 requestAnimationFrame(()=>{if(token===navigationToken()){window.scrollTo({top:restored.scrollY,behavior:'instant'});if(parsed.anchor)revealPageAnchor(parsed.anchor);else if(jumpToChapter&&grammarJumpToReadingTitle())grammarQueueReadingTitleScroll();}});
 restoringNavigation=false;
 if(requestedId&&!sharedId)toast('未找到该条目。');
}
function initializeNavigation(){
 navigationReady=true;
 history.scrollRestoration='manual';
 const requestedId=new URLSearchParams(location.search).get('id');
 if(window.SitePages){
  const requestedState=parseViewHash(location.hash).state;
  if(!SitePages.isReady(requestedState,requestedId))state=requestedState;
  if(SitePages.defer(requestedState,requestedId,initializeNavigation))return;
 }
 const sharedId=resolveDetailId(requestedId);
 // A fresh shared link gets a list entry underneath, so Close and Back stay on site.
 if(sharedId&&!navigationEntry()?.detail){
  state=parseViewHash(location.hash).state;
  if(!location.hash)state.view=sharedDetailView(sharedId);
  history.replaceState(newNavigationEntry(),'',navigationURL());
  history.pushState(newNavigationEntry(sharedId),'',navigationURL(sharedId));
 }
 restoreNavigation();
}
window.addEventListener('popstate',restoreNavigation);
window.addEventListener('hashchange',restoreNavigation);
let scrollSaveTimer;
window.addEventListener('scroll',()=>{
 const entry=navigationEntry();
 if(navigationReady&&!restoringNavigation&&!window.SitePages?.pending&&entry)navigationPositions.set(entry.key,window.scrollY);
 clearTimeout(scrollSaveTimer);
 // Safari rate-limits History API writes; a swipe must not write every frame.
 scrollSaveTimer=setTimeout(saveNavigationPosition,200);
},{passive:true});
window.addEventListener('pagehide',saveNavigationPosition);
window.addEventListener('message',event=>{const frame=document.querySelector('.keyboard-frame');if(event.origin===location.origin && event.source===frame?.contentWindow && event.data?.type==='keyboard-height')frame.style.height=Math.max(360,Math.min(2600,Number(event.data.height)||0))+'px';});
let keyboardConverterRoot, localizeKeyboardTools;
function mobileAppView(){
 const version='0.5.0';
 const tag='v'+version;
 const editions=[['academy','毕兹词谱及输入法','适合想边查边学的人。内置词典、例句和参考语法，也包含土家语键盘。'],['keyboard','土家语输入法（无词典）','适合只想打字的人。安装并在系统中启用键盘后，就能在聊天或记事时输入土家语。']];
 const inputs=[['typing','打字'],['handwriting','打字加手写']];
 const cards=editions.map(([edition,releaseName,description])=>{
  const title=edition==='academy'?'毕兹词谱（词典+输入法）':releaseName;
  const rows=inputs.map(([kind,label])=>{
   const apk='bizic-cipu-'+version+'-'+edition+'-'+kind+'-online.apk';
   const mirror=encodeURIComponent(releaseName+'-'+version+'-'+label+'.apk');
   // Typing editions are already publicly verified. Handwriting editions
   // can be downloaded from the current release listing as they finish mirroring.
   const mirrorHref=kind==='typing'
    ? 'https://gitee.com/luggroo/bizic-dictionary/releases/download/'+tag+'/'+mirror
    : 'https://gitee.com/luggroo/bizic-dictionary/releases/tag/'+tag;
   return `<p><strong>${label}</strong> · <a href="${mirrorHref}">中国内地下载（Gitee）</a> <span>v${version}</span> · <a href="https://github.com/luggroo/bizic-apps/releases/download/${tag}/${apk}">全球下载（GitHub）</a></p>`;
  }).join('');
  return `<section class="card"><h2>${title}</h2><p>${description}</p>${rows}</section>`;
 }).join('');
 return `${pageHeader('mobile')}<p class="sub">毕兹词谱及输入法是一款供土家语学习者和使用者查词、阅读和打字的安卓应用。你可以用土家语拼音输入，也可以输入汉语拼音，从候选词中选出对应的土家语。</p>
  <p><strong>最新联网版</strong> · Android APK · v${version} · <span>更新日期</span> <time datetime="2027-01-01">2027-01-01</time></p>
  <p>每款都有两种安装包。“打字加手写”还可以手写汉字来查找土家语候选词。选好一款后，从 Gitee 或 GitHub 任一地址下载即可。Gitee 下载页中若为 ZIP 文件，请先解压，再安装其中的 APK。若暂未列出所需版本，镜像仍在同步。</p><div class="grid">${cards}</div>
  <h2>安装提示</h2><p>本应用尚未在中国内地备案。打开下载的 APK 后，部分手机会提示未查到备案信息，或提示应用未经该品牌应用市场审核。点按“授权本次安装”或“允许本次安装”继续。这个入口有时是提示正文里的蓝色文字，名称和位置因手机品牌、系统版本而异。</p>
  <div class="install-examples">
   <figure><a style="display:block" class="install-crop filing-example" href="mobile-app/filing.webp"><img loading="lazy" src="mobile-app/filing.webp" alt="安装器提示未查询到备案信息"><i aria-hidden="true"></i></a><figcaption>备案提示：点按提示正文末尾的“授权本次安装”。</figcaption></figure>
   <figure><a style="display:block" class="install-crop honor-example" href="mobile-app/honor.webp"><img loading="lazy" src="mobile-app/honor.webp" alt="荣耀安装器显示安全模式提醒"><i aria-hidden="true"></i></a><figcaption>荣耀安全模式：点按提醒文字中的“允许本次安装”，蓝字可能分成两行。</figcaption></figure>
  </div>
  <h2>隐私声明</h2><p>输入内容、个人词库和诊断记录都保存在本机，应用不会上传这些信息。联网版会检查更新，并自动下载官方词库及配套资料更新包。</p>`;
}
function keyboardView(){
 return `<section class="keyboard-view">${pageHeader('keyboard')}
  <div class="keyboard-tools" role="group">
   <button type="button" data-keyboard-tool="typing" aria-controls="keyboard-typing">在线输入</button>
   <button type="button" data-keyboard-tool="converter" aria-controls="keyboard-converter">拼音互转</button>
  </div>
  <div id="keyboard-typing"></div><div id="keyboard-converter"></div>
 </section>`;
}
function bindKeyboardTools(){
 const controls=document.querySelector('.keyboard-tools');
 const typing=$('#keyboard-typing'), converter=$('#keyboard-converter');
 const english=()=>window.TujiaUI?.language==='en';
 if(!keyboardConverterRoot){
  keyboardConverterRoot=document.createElement('div');
  keyboardConverterRoot.dataset.uiContent='';
  keyboardConverterRoot.localize=window.BizicConverter.mount(keyboardConverterRoot,()=>english()?'en':'zh');
 }
 converter.append(keyboardConverterRoot);
 const buttons=controls.querySelectorAll('button');
 controls.dataset.uiContent='';
 localizeKeyboardTools=()=>{
  controls.setAttribute('aria-label',english()?'Keyboard tools':'输入法工具');
  buttons[0].textContent=english()?'Type online':'在线输入';
  buttons[1].textContent=english()?'Spelling converter':'拼音互转';
  keyboardConverterRoot.localize();
 };
 function showTool(tool){
  typing.hidden=tool!=='typing';
  converter.hidden=tool!=='converter';
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.keyboardTool===tool)));
  if(tool==='typing'&&!typing.firstElementChild){
   typing.innerHTML='<iframe class="keyboard-frame" title="输入法" src="keyboard/index.html?v=compact-prefix-1"></iframe>';
  }
 }
 buttons.forEach(button=>button.onclick=()=>{
  const tool=button.dataset.keyboardTool;
  if(tool===state.keyboardTool)return;
  saveNavigationPosition();
  const previous=navigationEntry();
  state.keyboardTool=tool;
  showTool(tool);
  finishNavigation(previous);
 });
 localizeKeyboardTools();
 showTool(state.keyboardTool);
}
function render(){
 if(window.SitePages){
  saveNavigationPosition();
  state=cleanViewState(state);
  if(!SitePages.isReady(state))closeDetailSilently();
  const previous=navigationEntry();
  if(SitePages.defer(state,null,render)){finishNavigation(previous);return;}
 }
 if(typeof ensureSourceSearch==='function'&&ensureSourceSearch())return;
 const previous=navigationEntry();
 if(!window.SitePages)saveNavigationPosition();
 state=cleanViewState(state);
 if(navigationReady&&!restoringNavigation&&location.hash!==viewHash())closeDetailSilently();
 if($('#spelling-control'))$('#spelling-control').innerHTML=commonSpellingSelector();
 const navView=!window.AcademyReader&&['grammar','history','notation'].includes(state.view)?'knowledge':state.view;
 document.querySelectorAll('aside>nav button').forEach(b=>{const active=b.dataset.view===navView;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const nav=$('aside>nav'),active=nav.querySelector('.active');
 if(active&&nav.scrollWidth>nav.clientWidth){
  const box=nav.getBoundingClientRect(),button=active.getBoundingClientRect();
  if(button.left<box.left)nav.scrollLeft-=box.left-button.left;
  else if(button.right>box.right)nav.scrollLeft+=button.right-box.right;
 }
 $('#crumb').textContent=titles[state.view]||'知识检索';
 const views={knowledge:()=>'<h1 class="visually-hidden">语言知识</h1><div id="language-atlas"></div>',mobile:mobileAppView,keyboard:keyboardView,home:()=>state.q?globalView():overview(),words:wordView,sources:sourcesView,corpus:corpusView,history:()=>historyView(),grammar:()=>grammarView(),notation:()=>notationView()};
 if(window.AcademyReader){views.settings=()=>AcademyReader.settingsTitle;views.knowledge=()=>AcademyReader.knowledgePage;}
 if(window.LanguageAtlas)LanguageAtlas.unmount();
 $('#main').innerHTML=views[state.view]();
 if(state.view==='knowledge'&&!window.AcademyReader)LanguageAtlas.mount($('#language-atlas'));
 if(state.view==='keyboard')bindKeyboardTools();
 bindMain();if(typeof bindNotationView==='function')bindNotationView();if(window.tasteRefresh)tasteRefresh();if(window.TujiaUI)TujiaUI.refresh();
 finishNavigation(previous);
 if((state.view==='words'||(state.view==='home'&&state.q))&&wordIndexPartial()&&!wordBatches.failed)SitePages.completeWords().catch(()=>{});
}
function setView(v,keep=false,patch={}){
 if(v==='sources'&&!window.AcademyReader)v='home';
 if(typeof evidenceRequest!=='undefined')evidenceRequest++;
 state={...DEFAULT_STATE,view:v,q:keep?state.q:'',grammarDialect:v==='grammar'?'north':state.grammarDialect||'north',...patch};
 if($('#detail').open&&viewHash(cleanViewState(state))===location.hash){
  const changedNotation=state.view==='notation'&&JSON.stringify(notationNavigationState())!==JSON.stringify(navigationEntry()?.notation);
  if(!changedNotation){closeDetail();return}
  closeDetailSilently();
 }
 // The mobile chapter picker was collapsed by the capturing click handler.
 const jumpToChapter=v==='grammar'&&typeof grammarShouldJumpToReadingTitle==='function'&&grammarShouldJumpToReadingTitle();
 render();
 if(jumpToChapter&&grammarJumpToReadingTitle())grammarQueueReadingTitleScroll();
 else window.scrollTo({top:0,behavior:'instant'});
}
function bindMain(){
 document.querySelectorAll('[data-corpus-collection]').forEach(b=>b.onclick=()=>{state.corpusCollection=b.dataset.corpusCollection;state.page=1;state.genre="";render();window.scrollTo({top:0,behavior:"smooth"})});if($('#shuffle-words'))$('#shuffle-words').onclick=()=>{randomWordItems(D.words.filter(wordMatches),true);render()};if($('#browse-all-words'))$('#browse-all-words').onclick=()=>{state.browseWords=true;state.page=1;render()};if($('#discover-words'))$('#discover-words').onclick=()=>{state.browseWords=false;state.q='';state.page=1;render()};const form=$('#search-form:not(.academy-search)');if(form){const search=language=>{state.senses=state.senseOrigin='';state.q=$('#query').value.trim();state.searchLanguage=state.view==='words'?language:'';state.page=1;if(state.view==='grammar'&&state.q&&typeof grammarTocMobileViewport==='function'&&grammarTocMobileViewport())grammarSetMobileTocExpanded(false);render()};form.onsubmit=e=>{e.preventDefault();search(e.submitter?.dataset.searchLanguage||'')};form.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='query'&&!e.isComposing){e.preventDefault();search('')}};document.querySelectorAll('#search-form button,[data-search-language]').forEach(button=>button.onclick=e=>{e.preventDefault();search(button.dataset.searchLanguage||'')})};document.querySelectorAll('[data-filter]').forEach(el=>el.onchange=()=>{state[el.dataset.filter]=el.value;state.page=1;render()});if($('#hide-whole-loans'))$('#hide-whole-loans').onchange=e=>{state.hideWholeLoans=e.target.checked;state.page=1;render()};if($('#exact'))$('#exact').onchange=e=>{state.exact=e.target.checked;state.page=1;render()};if($('#reset'))$('#reset').onclick=()=>{if(state.view==='corpus'){state.q='';state.genre='';state.dialect='';state.page=1;render()}else setView(state.view)};if($('#export-words'))$('#export-words').onclick=e=>exportWords(e.currentTarget);if($('#export-sources'))$('#export-sources').onclick=()=>download('tujia-catalogue.json',D.sources.filter(sourceMatches).map(({text,...s})=>s));if($('#export-reconstructions'))$('#export-reconstructions').onclick=()=>download('proto-bizic-comparison.json',D.reconstructions.filter(reconstructionMatches));}
function updateWordExportButton(button){
 for(const control of new Set([button,$('#export-words')]))if(control){
  control.disabled=wordExportPending||wordIndexPartial();control.setAttribute('aria-busy',String(wordExportPending));
  control.textContent=wordExportPending?'正在准备导出…':'导出当前检索 JSON';
 }
 window.TujiaUI?.refresh();
}
async function exportWords(button){
 if(wordExportPending||wordIndexPartial())return;
 const words=D.words.filter(wordMatches);wordExportPending=true;updateWordExportButton(button);
 try{
  await loadWordEvidenceForExport(words);
  download('tujia-words.json',words.map(w=>({...Object.fromEntries(Object.entries(w).filter(([key])=>!key.startsWith('_'))),
   canonicalPos:WordClasses.ids(w),posProvenance:WordClasses.provenance(w),sitePosAnalysis:WordClasses.review(w),
   modernChineseLoanScope:wordLoanInfo(w).scope,
   editorialNotes:typeof editorialNotesFor==='function'?editorialNotesFor(w):(w._entryNotes||w.editorialNotes||[]),
   source_title:S[w.source].title,source_url:S[w.source].url})));
 }catch{toast('导出未能完成，请重试。');}
 finally{wordExportPending=false;updateWordExportButton(button);}
}
function download(name,obj){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function sourceLink(id,label){
 const source=S[id],url=source?.originalBook||source?.url;
 if(!url||(!label&&!source.originalBook))return '';
 return `<a href="${E(url)}" target="_blank" rel="noopener">${label||(source.originalBook?'打开原书 ↗':'打开来源原件 ↗')}</a>`;
}
function wordRelations(w){
 if(wordIndexPartial())return '';
 const homophones=typeof Homophones!=='undefined'&&Homophones.links(w)?[]:(w.homophoneIds||[]).map(id=>W[id]).filter(Boolean);
 const lexicalRelations=(w.lexicalRelatedIds||[]).map(id=>W[id]).filter(Boolean);
 const related=synonymEntries(w,D.words);
 const nearSynonyms=[...lexicalRelations,...related];
 const entryLinks=items=>`<div class="stack">${items.map(x=>`<button data-open="${x.id}">${notationHeadHTML(x)} · <span class="rel-variety">${E(wordVarietyInfo(x).label)}</span> · ${E(x.zh?chineseGlossItems(x.zh).join('；'):x.en)}</button>`).join('')}</div>`;
 return `${homophones.length?`<details class="word-relations-group" data-relation-kind="homophones"><summary><span data-ui-english="Homophones">同音词</span> <small>${homophones.length}</small></summary>${entryLinks(homophones)}</details>`:''}${nearSynonyms.length?`<details class="word-relations-group" data-relation-kind="near-synonyms"><summary><span data-ui-english="Similar entries">近义词条</span> <small>${nearSynonyms.length}</small></summary>${entryLinks(nearSynonyms)}</details>`:''}`;
}
function wordSharePath(id){return 'entry/?id='+encodeURIComponent(id)}
function historySharePath(id){return '?id='+encodeURIComponent(id)+'#history'}
function wordHeaderActions(w){
 if(!w)return '';
 const icon=paths=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
 const copy=icon('<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>');
 const share=icon('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>');
 const button=`<button type="button" data-copy="${E(w.id)}">${copy}<span data-ui-english="Copy entry">复制词条</span></button>`;
 return document.documentElement?.dataset?.edition==='offline'?button:button+`<a href="${wordSharePath(w.id)}" data-share-entry>${share}<span data-ui-english="Share entry">分享词条</span></a>`;
}
function historyHeaderActions(r){
 if(!r||document.documentElement?.dataset?.edition==='offline')return '';
 const share='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>';
 return `<a href="${historySharePath(r.id)}" data-share-entry>${share}<span data-ui-english="Share link">分享链接</span></a>`;
}
function wordDetail(w){
 const reader=desktopView();
 const metadata=WordClasses.badges(w)+wordLoanBadge(w);
 const glosses=w.zh?chineseGlossItems(w.zh):[w.en];
 const shown=glosses.length>6?4:glosses.length,more=glosses.length-shown;
 const roles=typeof wordEntryVariants==='function'?wordEntryVariants(w):new Map();
 const readings=typeof entryReadingGroups==='function'?entryReadingGroups(w,completeSpellings(w),isSouthernWord(w)?southernDisplay:spellingDisplay):null;
 const headText=notationHead(w);
 const role=roles.get(headText.normalize('NFC'));
 const variants=typeof wordEntryReadingsHTML==='function'?wordEntryReadingsHTML(w,roles,readings):notationCells(w);
 const analysis=role==='underlying'?'底层词形':role==='surface'?'表层变体':'';
 const links=typeof Homophones==='undefined'?'':Homophones.links(w);
 const historyNotes=typeof wordEntryHistoryNotesHTML==='function'?wordEntryHistoryNotesHTML(w):'';
 const readingNotes=typeof wordEntryReadingNotesHTML==='function'?wordEntryReadingNotesHTML(w):'';
 const historySection=typeof HistoryPage!=='undefined'&&(Object.hasOwn(w,'_history')||D?.reconstructions?.length)?HistoryPage.renderWordHistory(w):'';
 const historyBlock=historySection||(historyNotes?`<section class="word-entry-history is-notes-only" data-word-history-notes="${E(w.id)}"><div class="weh-head"><div class="weh-title"><h3 data-ui-english="Historical comparison">历史比较</h3></div></div>${historyNotes}</section>`:'');
 const provenance=dictionaryProvenance(w,variants,readingNotes);
 const definition=reader?reader.definition(w,glosses,metadata):`
   <div class="entry-gloss"><h2 data-ui-content>${E(glosses.slice(0,shown).join('；'))}</h2>${metadata?`<div class="word-metadata">${metadata}</div>`:''}</div>
   ${w.zh&&w.en&&w.en!==w.zh?`<p class="sub word-detail-english" lang="en" data-ui-content>${E(w.en)}</p>`:''}
   ${more?`<details class="extended"><summary data-ui-english="${more} more meanings">其余 ${more} 项释义</summary><p data-ui-content>${E(glosses.slice(shown).join('；'))}</p></details>`:''}`;
 const examples=reader?reader.examples(w):typeof wordEntryExamplesHTML==='function'?wordEntryExamplesHTML(w):'';
 const extra=links+examples+historyBlock+provenance;
 const witness=w.attestations?.length===1?w.attestations[0]:null;
 const reviewed=witness?.dictionarySource?.printedIPA||(witness?.originalTerm&&witness.parserCorrection);
 const correctionBadge=reviewed?(witness.correctionStatus==='unverif'?
  '<span class="pill" data-ui-english="Provisional correction">暂校，原读待核</span>':
  '<span class="pill" data-ui-english="Corrected">校订</span>'):'';
 return `<div class="word-entry-summary">
 <div class="word-entry-form">
  <div class="entry-heading"><h1 class="word${headText.length>=10?' is-long-word':''}">${notationHeadHTML(w)}</h1>${readings?entryHeadIPA(w,readings):''}${analysis?`<span class="tiny">${analysis}</span>`:''}${reader?reader.badges(w):wordVarietyPill(w)}${correctionBadge}</div>
  <div class="word-entry-definition">${definition}
   ${w.zhReviewEvidence?`<details class="gloss-evidence"><summary>释义说明</summary><p>${E(w.zhReviewEvidence)}</p></details>`:''}
  </div>
  ${reader?extra:variants}
 </div>
 </div>${reader?'':extra}<div data-word-relations>${wordRelations(w)}</div>`
}

function sourceVariantPanel(s){if(s.canonicalSource)return `<div class="notice">本文件属于 <button data-open="${s.canonicalSource}">${E(S[s.canonicalSource].title)}</button>。</div>`;if(!s.variantIds)return '';return `<h3>原著与文件版本</h3><p>${E(s.originalTitle)}</p>${s.variantIds.map(id=>{const v=S[id];return `<article class="card"><button data-open="${id}">${E(v.title)}</button>${sourceLink(id)}</article>`}).join('')}`}
function sourceDetail(s){return `<div class="eyebrow"><span class="tujia-ui" data-ui-tujia="sources" lang="tji"></span></div><div class="row"><h2 class="grow">${E(s.title)}</h2></div><div class="chips">${pill(s.kind)}${s.topics.map(t=>pill(t)).join('')}${pill(s.status,s.status.includes('待'))}</div><dl>${s.path?`<dt>原始目录</dt><dd>${E(s.path)}</dd>`:''}<dt>方言标签</dt><dd>${E(s.dialect)}</dd><dt>地点线索</dt><dd>${E(s.locations.join(' / ')||'题名未说明')}</dd><dt>文件大小</dt><dd>${s.size?(Number(s.size)/1024/1024).toFixed(2)+' MB':'不适用／未提供'}</dd></dl>${sourceVariantPanel(s)}${s.id==='brassett-2006'?brassettSourcePanel():''}${s.recognition?recognitionPanel(s):''}${s.description?`<p class="sub">${E(s.description)}</p>`:''}<div class="detail-actions">${sourceLink(s.id)}${s.originalBook&&s.url?`<a href="${E(s.url)}" target="_blank" rel="noopener">打开校订词表 ↗</a>`:''}<button data-copy="${s.id}">复制来源引用</button>${((D._sourceWordCounts?.[s.id]||0)>0||D.words.some(w=>wordSources(w).includes(s.id)))?`<button data-source-words="${s.id}">检索本来源词条</button>`:''}</div>${s.image?`<figure style="margin:15px 0"><a href="${E(s.image)}" target="_blank"><img class="research-map" hidden data-media-src="${E(s.image)}" alt="原始地图 ${E(s.title)}"></a><figcaption class="tiny">原图 ${E(s.title)} · 点击放大。历史版本地图请结合论文勘误阅读。</figcaption></figure>`:''}${s.media?`<audio controls preload="metadata" hidden data-media-src="${E(s.media)}"></audio>`:''}${s.members?`<h3>压缩包内容</h3>${s.members.map(m=>`<p>${E(m.name)} · ${(m.size/1024).toFixed(0)} KB</p>${m.media?`<audio controls preload="none" hidden data-media-src="${E(m.media)}"></audio>`:''}`).join('')}`:''}${s.text.length>500?`<div class="notice warn">${E(s.textNotice)}</div><h3>提取文本</h3><div class="compact-search"><input id="within" value="${E(state.q)}" placeholder="在正文中查找关键词" aria-label="文内定位"><button id="within-find">定位</button></div><div class="text-view" id="source-text">${s.recognition?recognizedHTML(s):E(s.text)}</div>`:`<div class="notice">${s._textUnavailable?'文献全文尚未载入。':s.media?'暂无逐句转写，可查看原始资料。':(s.originalBook||s.status.includes('词表'))?'可通过“检索本来源词条”查看词汇。':'暂无全文。'}</div>`}`}
function baojingSongDetail(c){
 const pages=c.printedPage===c.lastPrintedPage?String(c.printedPage):c.printedPage+'–'+c.lastPrintedPage;
 const verses=c.blocks.map(b=>{
  const link=bookSentenceURL({source:c.source,page:b.pdfPage});
  const role=b.role?'<strong data-ui-content>'+E(b.role)+'</strong> · ':'';
  const original=b.originalIPA?`<details><summary>校订前标音</summary><p data-ui-content data-script="ipa">/${E(b.originalIPA)}/</p></details>`:'';
  return `<section class="external-text-block song-verse">
   <div class="tiny">${role}<span data-ui-english="Line ${b.number}">第 ${b.number} 行</span> · <a href="${E(link)}" target="_blank" rel="noopener noreferrer" data-ui-english="p. ${b.page} ↗">第 ${b.page} 页 ↗</a>
   ${b.uncertain?'<span class="pill">原表标音待核</span>':''}${b.originalIPA?'<span class="pill">校订标音</span>':''}</div>
   <p class="external-ipa" data-ui-content data-script="ipa">/${E(b.ipa)}/</p>
   <p data-ui-content>${E(b.hanzi)}</p><p class="muted" data-ui-content>${E(b.zh)}</p>${original}</section>`;
 }).join('');
 return `<div class="eyebrow" data-ui-english="Baojing · Mountain songs">保靖 · 土家语山歌</div>
  <h2 data-ui-content>${E(c.title)}</h2>
  <p class="tiny" data-ui-english="Baojing Tujia Records, chapter 11, pp. ${pages} · ${c.blocks.length} lines">《保靖县土家语实录》第十一章，第 ${pages} 页 · ${c.blocks.length} 行</p>
  <div class="detail-actions"><a href="${E(bookSentenceURL(c))}" target="_blank" rel="noopener noreferrer">查看原书 ↗</a><button data-copy="${E(c.id)}">复制引用</button></div>
  <div id="corpus-text">${verses}</div>`;
}
function bookTranscription(c){
 const previous=c.previousIPA||c.sourceRecord?.correctedIPA&&c.originalIPA;
 const label=previous?'校订标音':'原表标音';
 const earlier=previous?`<details><summary>校订前标音</summary><p data-ui-content>/${E(previous)}/</p></details>`:'';
 const original=c.originalIPA!==c.ipa&&c.originalIPA!==previous?`<details><summary>原书记法</summary><p data-ui-content>/${E(c.originalIPA)}/</p></details>`:'';
 const caution=c.correctionStatus==='unverif'?'<p class="tiny">据勘误表暂校，原书读音待核。</p>':'';
 return `<p class="tiny">${label}</p><p data-ui-content>/${E(c.ipa||c.originalIPA)}/</p>${caution}${earlier}${original}`;
}
function bookSentenceDetail(c){
 const south=c.dialect==='南部';
 const spelling=(c.spellings||[]).map(s=>south?s[southernDisplay==='poj'?'poj':'accent']:s[spellingDisplay==='ye'?'ye':'accent']).filter(Boolean).join(' ~ ');
 const sourceURL=bookSentenceURL(c);
 const title=entryCitations[c.source]?.[2]||S[c.source]?.title||'';
 const englishBook={'1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ':'Baojing Tujia Records','luxi-li-2000':'Luxi Tujia','nanbu-xiang':'A Study of Southern Tujia','zhang-jun-2006':'A Phonological Study of the Tujia Language'}[c.source]||'Tujia–Chinese Dictionary';
 const note=['luxi-li-2000','nanbu-xiang','zhang-jun-2006'].includes(c.source)&&typeof c.annotation==='string'&&c.annotation?`<p class="tiny" data-ui-content>${E(c.annotation)}</p>`:c.annotation?'<p class="notice warn">原表标音待核。</p>':'';
 return `<div class="row"><h2 class="grow" data-ui-content>${E(c.title)}</h2></div><div class="chips">${pill(wordVarietyInfo(c).label)}${pill('例句')}</div><div id="corpus-text">${spelling?`<p class="survey-spelling" data-ui-content>${E(spelling)}</p>`:''}${bookTranscription(c)}${c.hanzi?`<p class="tiny">原表记音汉字</p><p data-ui-content>${E(c.hanzi)}</p>`:''}${note}</div><p class="tiny" data-ui-english="${E(englishBook)}, page ${E(c.printedPage)}">${E(title)}，第 ${E(c.printedPage)} 页</p><div class="detail-actions"><a href="${E(sourceURL)}" target="_blank" rel="noopener noreferrer">查看原书 ↗</a><button data-copy="${E(c.id)}">复制引用</button></div>`;
}
function textbookLessonDetail(c){
 const pages=c.printedPage===c.lastPrintedPage?String(c.printedPage):c.printedPage+'–'+c.lastPrintedPage;
 const lines=(c.blocks||[]).map(b=>{
  const meta=`<div class="tiny"><span data-ui-english="Line ${b.number}">第 ${b.number} 行</span> · <span data-ui-english="p. ${b.page}">第 ${b.page} 页</span></div>`;
  if(b.kind==='stage_direction')return `<section class="external-text-block song-verse">${meta}<p class="muted" data-ui-content>${E(b.zh)}</p></section>`;
  return `<section class="external-text-block song-verse">${meta}${b.ye?`<p class="external-ipa" data-ui-content>${E(b.ye)}</p>`:''}${b.zh?`<p class="muted" data-ui-content>${E(b.zh)}</p>`:''}</section>`;
 }).join('');
 const exercises=(c.exercises||[]).length?`<section class="external-text-block"><h3>习题</h3>${c.exercises.map(ex=>`<p data-ui-content>${E(ex.text)}</p>`).join('')}</section>`:'';
 return `<div class="eyebrow" data-ui-english="Textbook · Northern Tujia">北部土家语 · 课本课文</div>
  <h2 data-ui-content>${E(c.title)}</h2>
  ${c.titleTu?`<p class="survey-spelling" data-ui-content>${E(c.titleTu)}</p>`:''}
  <p class="tiny" data-ui-english="Tujia Textbook Vol. 4, pp. ${pages} · ${(c.blocks||[]).length} lines">《土家语课本》第四册，第 ${pages} 页 · ${(c.blocks||[]).length} 行（原书拼写照录）</p>
  <div class="detail-actions"><button data-copy="${E(c.id)}">复制引用</button></div>
  <div id="corpus-text">${lines}${exercises}</div>`;
}
function corpusDetail(c){if(isBaojingSong(c))return baojingSongDetail(c);if(c.textbookLesson)return textbookLessonDetail(c);if(c.bookSentence)return bookSentenceDetail(c);if(c.externalText)return longshanTextDetail(c);if(c.survey)return surveySentenceDetail(c);return `<div class="eyebrow"><span class="tujia-ui" data-ui-tujia="corpus" lang="tji"></span></div><div class="row"><h2 class="grow">${E(c.title)}</h2></div><div class="chips">${pill(c.genre)}${pill(c.code)}</div>${corpusPlayer(c)}<dl><dt>方言判定依据</dt><dd>${E(S[c.source].dialectBasis||'范围尚未核定')}</dd><dt>地点线索</dt><dd>${E(c.locations.join(' / ')||'待核')}</dd><dt>人物原文</dt><dd>${c.people.length?c.people.map(E).join('<br>'):'待核'}</dd><dt>文本来源</dt><dd>土家语文库 网站原版（拼音版）${c.page?' · PDF 第 '+c.page+' 页起':''}</dd></dl><div class="detail-actions">${sourceLink(c.audio,'打开原始录音 ↗')}${sourceLink(c.source,'打开 PDF 原件 ↗')}<button data-copy="${c.id}">复制语料引用</button></div>${c.text?`<details><summary>查看原始全文与分行</summary><div class="text-view" id="source-text">${E(c.text)}</div></details>`:'<div class="notice warn">暂无文本。</div>'}`}
function showDetailDialog(id){
 const dialog=$('#detail');
 const docked=!!W[id]&&state.view==='words'&&innerWidth>=1180;
 dialog.classList.toggle('word-detail',docked);
 document.body.classList.toggle('word-detail-open',docked);
 if(dialog.open&&(dialog.dataset.presentation==='modal')===docked)dialog.close();
 if(!dialog.open){dialog.dataset.presentation=docked?'docked':'modal';if(docked)dialog.show();else{dialog.showModal();$('#close')?.focus({preventScroll:true});}}
 document.querySelectorAll('.word-card-content').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.open===id)));
}
function hydrateWordHistory(id){
 if(!window.SitePages||!W?.[id])return;
 SitePages.prepare({...DEFAULT_STATE,view:'history'}).then(()=>{
  if(currentDetail!==id||!W?.[id]||typeof HistoryPage==='undefined'||!D?.reconstructions?.length)return;
  const body=document.getElementById('detail-body');
  if(!body||body.querySelector('[data-word-history-section]'))return;
  const html=HistoryPage.renderWordHistory(W[id]);
  if(!html)return;
  const notesOnly=body.querySelector('[data-word-history-notes]');
  if(notesOnly){notesOnly.outerHTML=html;}
  else{
   const anchor=body.querySelector('.word-entry-form .reading-evidence, .word-entry-form .entry-sources')||body.querySelector(':scope > .entry-sources, :scope > .reading-evidence')||body.querySelector('.word-entry-form')||body;
   if(anchor.matches?.('.entry-sources,.reading-evidence'))anchor.insertAdjacentHTML('beforebegin',html);
   else anchor.insertAdjacentHTML('beforeend',html);
  }
  window.TujiaUI?.refresh();
 }).catch(()=>{});
}
function openDetail(id){
 if(window.SitePages&&!SitePages.isReady(state,id)){openPreparedDetail(id);return;}
 if(W[id]?._chunk!==undefined||C[id]?._corpusEntry||(S[id]?._textChunk&&!S[id]._skipTextOnce)){openPreparedDetail(id);return;}
 if(S[id])delete S[id]._skipTextOnce;
 id=resolveDetailId(id);
 if(!id)return;
 const dialog=$('#detail'),wasOpen=dialog.open,prevDetail=currentDetail;
 saveNavigationPosition();
 const html=R[id]?reconstructionDetail(R[id]):W[id]?wordDetail(W[id]):C[id]?corpusDetail(C[id]):sourceDetail(S[id]);
 currentDetail=id;
 $('#detail-spelling-control').innerHTML=(W[id]||C[id])&&typeof spellingSelector==='function'?spellingSelector(W[id]||C[id]):'';
 $('#detail-entry-actions').innerHTML=W[id]?wordHeaderActions(W[id]):R[id]?historyHeaderActions(R[id]):'';
 $('#detail-label').textContent=W[id]?'词汇条目':C[id]?'语料详情':R[id]?'历史比较':'文献详情';
 $('#detail-corpus-search').innerHTML=C[id]&&!C[id].bookSentence?corpusWithinControls():'';
 $('#detail-body').innerHTML=html;
 showDetailDialog(id);
 if(W[id]&&!(typeof HistoryPage!=='undefined'&&D?.reconstructions?.length))hydrateWordHistory(id);
 if(C[id]&&!C[id].survey&&!C[id].externalText&&!C[id].bookSentence){try{bindCorpusPlayer(C[id])}catch(error){console.error('Corpus player unavailable',error)}}
 dialog.scrollTop=0;
 commitDetailNavigation(id,wasOpen&&!(R[id]&&W[prevDetail]));
 if($('#jump-doc-page'))$('#jump-doc-page').onclick=()=>{
  const n=Number($('#doc-page-number').value);
  if(!Number.isInteger(n)||n<1||n>S[id]?.recognition?.pageCount){toast('请输入有效的文件页码');return}
  if(S[id]?.recognition?.pageImages)$('#source-text').innerHTML=recognizedHTML(S[id],'',n);
  const target=$('#doc-page-'+n);
  if(target)target.scrollIntoView({block:'start',behavior:'smooth'});else toast('请输入有效的文件页码');
 };
 if(C[id]&&!C[id].bookSentence&&typeof bindCorpusTextSearch==='function')bindCorpusTextSearch(C[id]);
 else if($('#within-find'))$('#within-find').onclick=()=>{
  document.querySelector('#source-text')?.closest('details')?.setAttribute('open','');
  const q=$('#within').value.trim(),text=W[id]?'':C[id]?C[id].text:S[id].text,box=$('#source-text');
  if(S[id]?.recognition){box.innerHTML=recognizedHTML(S[id],q);const first=box.querySelector('mark');if(first)first.scrollIntoView({block:'center',behavior:'smooth'});else if(q)toast('没有找到关键词');return}
  if(!q){box.innerHTML=E(text);return}
  const at=normalize(text).indexOf(normalize(q));
  if(at<0){toast('没有找到关键词');return}
  const escaped=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  box.innerHTML=text.split(new RegExp('('+escaped+')','gi')).map((p,i)=>i%2?'<mark>'+E(p)+'</mark>':E(p)).join('');
  const first=box.querySelector('mark');if(first)first.scrollIntoView({block:'center',behavior:'smooth'});
 };
}
function closeDetail(){
 if(closingDetail)return;
 if(navigationReady&&navigationEntry()?.detail){closingDetail=true;history.back()}
 else closeDetailSilently();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 // Route grammar section links through the same navigation path as chapter
 // buttons. Native #hash scrolling competes with the reading-title scroll.
 if(b.matches('a[href^="#grammar/"]')&&b.closest('.grammar-toc,.grammar-page-navigation,.grammar-page-results')){
  const destination=parseViewHash(b.getAttribute('href')).state;
  if(destination.view==='grammar'){
   e.preventDefault();
   if(b.closest('.grammar-toc')&&typeof grammarTocMobileViewport==='function'&&grammarTocMobileViewport())grammarSetMobileTocExpanded(false);
   setView('grammar',false,{
    grammarDialect:destination.grammarDialect,
    chapter:destination.chapter,
    grammarSection:destination.grammarSection,
    grammarAnchor:destination.grammarAnchor
   });
   return;
  }
 }
 if(b.tagName==='A'&&b.getAttribute('href')?.startsWith('#')&&!b.dataset.view){
  let id;try{id=decodeURIComponent(b.getAttribute('href').slice(1))}catch{return}
  if(document.getElementById(id)){e.preventDefault();revealPageAnchor(id);return}
 }
 if(b.dataset.readerPage&&S[currentDetail]?.recognition?.pageImages){
  const n=Number(b.dataset.readerPage);$('#source-text').innerHTML=recognizedHTML(S[currentDetail],'',n);$('#doc-page-number').value=readingPages[currentDetail];$('#source-text').scrollIntoView({block:'start'});return;
 }
 if(b.dataset.recognitionBatch){setView('sources',false,{batch:'first-five'});return}
 if(b.dataset.priorityQueue){setView('sources',false,{priority:'全部待解析'});return}
 if(b.dataset.grammarDialect||b.dataset.chapter){
  // A chapter selection must close its index before rendering or measuring
  // the reading title; a global capture listener alone can miss this transition.
  if(b.dataset.chapter&&b.closest('.grammar-toc')&&typeof grammarTocMobileViewport==='function'&&grammarTocMobileViewport())grammarSetMobileTocExpanded(false);
  setView('grammar',false,{grammarDialect:b.dataset.grammarDialect||state.grammarDialect||'north',chapter:b.dataset.chapter||'1'});return;
 }
 if(b.dataset.grammarQuery){setView('sources',false,{q:b.dataset.grammarQuery,grammarSourceScope:b.dataset.queryScope||state.grammarDialect||'north'});return}
 if(b.dataset.view){
  e.preventDefault();
  if(!D){location.hash=b.dataset.view;return}
  setView(b.dataset.view);return;
 }
 if(b.dataset.results){setView(b.dataset.results,true);return}
 if(b.dataset.query){state.q=b.dataset.query;state.page=1;render();return}
 if(b.dataset.topic){setView('sources',false,{topic:b.dataset.topic});return}
 if(b.dataset.senses&&sharedEntryPage){
  location.assign(new URL('./'+viewHash({...DEFAULT_STATE,view:'words',senses:b.dataset.senses,senseOrigin:b.dataset.origin||''}),document.baseURI));return;
 }
 if(b.dataset.senses){setView('words',true,{senses:b.dataset.senses,senseOrigin:b.dataset.origin||''});return}
 if(b.dataset.senseBack){setView('words',true);return}
 if(b.dataset.open&&sharedEntryPage){
  if(b.tagName==='A'&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;
  e.preventDefault();
  const target=/^(?:NT\d+|pbz-)/.test(b.dataset.open)?'./'+historySharePath(b.dataset.open):wordSharePath(b.dataset.open);
  location.assign(new URL(target,document.baseURI));return;
 }
 if(b.dataset.open){
  if(b.tagName==='A'){
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
  }
  openDetail(b.dataset.open);return;
 }
 if(b.dataset.page){state.page=Number(b.dataset.page);render();window.scrollTo({top:200,behavior:'instant'});return}
 if(b.dataset.sourceWords){setView('words',false,{sourceFilter:b.dataset.sourceWords});return}
 if(b.hasAttribute('data-share-entry')){
  e.preventDefault();
  const url=b.href;
  try{
   if(navigator.share)await navigator.share({url});
   else {await navigator.clipboard.writeText(url);toast(R?.[currentDetail]?'链接已复制':'词条链接已复制');}
  }catch(error){if(error.name!=='AbortError')location.assign(b.href);}
  return;
 }
 if(b.dataset.copy){
  const id=b.dataset.copy,w=W[id],c=C[id],s=S[id];
  const str=w?wordEntryCopy(w):c?corpusCitation(c):[s.title,s.url].filter(Boolean).join('. ');
  try{await navigator.clipboard.writeText(str);toast(w?'词条已复制':'引用已复制')}catch{toast(w?'复制失败，请手动复制':'复制不可用，请从原件链接获取出处')}
 }
});
const sharedEntryPage=document.body.hasAttribute('data-entry-page');
$('#close').onclick=sharedEntryPage?()=>location.assign($('#entry-return').href):closeDetail;
$('#detail').addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
$('#detail').addEventListener('close',()=>{$('#detail').querySelectorAll('audio').forEach(a=>a.pause())});
document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO')document.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()})},true);
if(!sharedEntryPage)initializePreparedData();

document.addEventListener('change',e=>{
 if(!e.target.dataset.spellingDisplay)return;
 const query=$('#query'),savedQuery=window.SitePages?.captureQuery?.()||(query?{value:query.value,focused:document.activeElement===query,start:query.selectionStart,end:query.selectionEnd}:null);
 if(typeof spellingDisplay==='undefined'){
  const south=e.target.dataset.spellingDisplay==='south',mode=south?(e.target.value==='poj'?'poj':'accent'):(e.target.value==='ye'?'ye':'accent');
  try{localStorage.setItem(south?'tujia-south-spelling-v1':'tujia-north-spelling-v2',mode)}catch{}
  if(!south)window.TujiaUI?.setHeadingSpelling(mode);
 }else if(e.target.dataset.spellingDisplay==='south'){
  southernDisplay=e.target.value==='poj'?'poj':'accent';
  try{localStorage.setItem('tujia-south-spelling-v1',southernDisplay)}catch{}
 }else{
  spellingDisplay=e.target.value==='ye'?'ye':'accent';
  try{localStorage.setItem('tujia-north-spelling-v2',spellingDisplay)}catch{}
 }
 if(sharedEntryPage){renderSharedEntry();return;}
 const id=currentDetail,isOpen=$('#detail').open;
 render();
 // Display preferences must not submit or discard an unfinished query.
 const nextQuery=$('#query');
 if(nextQuery&&savedQuery){nextQuery.value=savedQuery.value;if(savedQuery.focused)nextQuery.focus({preventScroll:true});if(savedQuery.start!==null&&savedQuery.start!==undefined)nextQuery.setSelectionRange(savedQuery.start,savedQuery.end);}
 else if(savedQuery)window.SitePages?.preservePendingQuery?.(savedQuery);
 $('#detail-spelling-control').innerHTML=typeof spellingSelector==='function'?spellingSelector():'';
 if(isOpen&&id){
  if(C[id]&&!C[id].survey){const lines=corpusLyricLines(C[id].text);document.querySelectorAll('.lyric-tujia').forEach((el,i)=>el.textContent=displayBrassett(lines[i].text))}
  else openDetail(id);
 }else if(isOpen&&currentOverlay)restoreDetailNavigation(currentOverlay);
});

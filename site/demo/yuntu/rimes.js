'use strict';
const $=id=>document.getElementById(id), D=JSON.parse($('cards').textContent), [X,L,B,Z,stats]=screenData, I='幫滂並明端透定泥知徹澄孃精清從心邪莊初崇生俟章昌常書船見溪羣疑影曉匣云以來日',S='果假遇蟹止效流咸深山臻宕江曾梗通', T='平上去入',by=new Map(D.map(u=>[u.id,u])),live=D.filter(u=>!u.out),gb=new Map(),idMap=new Map(),A=$('detail');
const uniq=a=>[...new Set(a)],count=ds=>uniq(ds.map(u=>u.group)).length,fmt=n=>n.toLocaleString('en-US'),key=(no,z)=>no+'|'+z,esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ageFilters={dated:'有音变界',undated:'两端按规则补齐',lower:'有最早音变界',upper:'有最晚音变界',both:'两侧有音变界'},levels={high:'高',mid:'中',low:'低'};
// Relationship confidence tests H–T etymology vs accidental resemblance, not transfer direction.
for(const u of live){
 u.level=u.relationshipGrade||'low';
}
let direction='',tier='',chronology='screen',fromFilter='',toFilter='',period='';
const chronLabels={screen:'排除疑近代（默认）',all:'全部（含疑近代）',suspect:'疑近代'};
const chronName={early:'疑早期',unknown:'年代未定',suspect:'疑近代借词',recent:'明确近代借词'};
const inChron=(u,c=chronology)=>c==='all'||(c==='screen'?u.chron!=='suspect':u.chron===c);
const activeLive=()=>live.filter(u=>inChron(u));
const stages=CHRON_DATA.stages, ruleBy=new Map(CHRON_DATA.rules.map(r=>[r.id,r])), auditBy=new Map();
for(const r of CHRON_DATA.rows){const k=r.scope+':'+r.id;if(!auditBy.has(k))auditBy.set(k,[]);auditBy.get(k).push(r)}
const evidenceFor=u=>auditBy.get((u.key&&u.grade&&u.han?'deep:'+u.key:'main:'+u.id))||[];
function boundFor(r){return r.bounds||ruleBy.get(r.rule)?.bound||[null,null]}
function age(u,han){
 const linked=u?.key&&u.han&&CHRON_DATA.linkDates[u.key],direct=evidenceFor(u).filter(r=>r.status==='applied'&&(!r.han||r.han===han));
 const actual=linked?[...direct,...evidenceFor(by.get(linked)).filter(r=>r.status==='applied'&&(!r.han||r.han===han)&&!direct.some(x=>x.rule===r.rule&&JSON.stringify(boundFor(x))===JSON.stringify(boundFor(r))))]:direct;
 const defaults=evidenceFor(u).filter(r=>r.status==='default'&&(!r.han||r.han===han)),actualLower=actual.some(r=>boundFor(r)[0]!=null),actualUpper=actual.some(r=>boundFor(r)[1]!=null);
 let lo=0,hi=stages.length-1;
 for(const r of actual){const b=boundFor(r);lo=Math.max(lo,b[0]??0);hi=Math.min(hi,b[1]??(stages.length-1))}
 const applied=[...actual]; let lower=actualLower,upper=actualUpper;
 for(const r of defaults){const b=boundFor(r);if(!actualLower&&b[0]!=null){lo=Math.max(lo,b[0]);lower=true;applied.push(r)}if(!actualUpper&&b[1]!=null){hi=Math.min(hi,b[1]);upper=true;if(!applied.includes(r))applied.push(r)}}
 return {lo,hi,linked:linked||'',applied,lower,upper,actualLower,actualUpper,completed:lower&&upper,dated:actualLower||actualUpper,conflict:lo>hi};
}
const ageLabel=(u,han)=>{const a=age(u,han);return a.conflict?'范围冲突':!a.lower&&!a.upper?'未判定':a.lo===a.hi?stages[a.lo]:stages[a.lo]+'—'+stages[a.hi]};
const shortAge=(u,han)=>{const a=age(u,han);return ageLabel(u,han)+(a.completed&&!a.actualUpper?'※':'')};
const ageClass=(u,han)=>age(u,han).completed?'age-bounded':'age-open';
const ageRules=(u,han)=>uniq(age(u,han).applied.map(r=>r.rule)).join('、');
const ageNotes=(u,han)=>age(u,han).applied.map(r=>r.rule+' '+r.note).join(' ／ ');
const dateText=r=>{const [lo,hi]=boundFor(r);return [lo!=null?'最早 '+stages[lo]:'',hi!=null?'最晚 '+stages[hi]:''].filter(Boolean).join(' · ')||'不收窄'};
function ageMatches(u,d,han){const a=age(u,han);return !d||d==='dated'&&a.dated||d==='undated'&&!a.dated||d==='lower'&&a.actualLower||d==='upper'&&a.actualUpper||d==='both'&&a.actualLower&&a.actualUpper||d.startsWith('end')&&a.hi===Number(d.slice(3))||d.startsWith('start')&&a.lo===Number(d.slice(5))}
const originMatches=ageMatches;
const endsMatch=(u,f,t,han)=>{const a=age(u,han);return (f===''||a.lower&&a.lo===Number(f))&&(t===''||a.upper&&a.hi===Number(t))};
const periodMatch=(u,p,han)=>{const a=age(u,han);return p===''||a.completed&&!a.conflict&&Number(p)>=a.lo&&Number(p)<=a.hi};
const dateOpts=(text,val)=>'<option value="">'+text+'</option>'+stages.map((x,i)=>'<option value="'+i+'"'+(val===String(i)?' selected':'')+'>'+x+'</option>').join('');
function rangeBlock(u,han){
 const a=age(u,han),rows=evidenceFor(u).filter(r=>!r.han||r.han===han),review=rows.filter(r=>r.full&&!['applied','default'].includes(r.status)),others=rows.filter(r=>!r.full&&r.status==='pending');
 const allNotes=review.length?review:others;
 const label=u.han?'该汉语形态及其土家反映方案成立时（并非给整个共同词族创始年代定界）':'所列本字与义项、对应方案成立时';
 return '<section><h3>年代范围 · '+esc(ageLabel(u,han))+'</h3>'+(u.key&&!han&&specificDateHans(u).length?para('分字界',deepAgeText(u)):'')+'<div class="date-endpoints"><div><small>最早</small><b>'+esc(stages[a.lo])+'</b><small>'+(a.actualLower?'历时依据':a.lower?'按规则补齐':'未给定')+'</small></div><div><small>最晚</small><b>'+esc(stages[a.hi])+'</b><small>'+(a.actualUpper?'历时依据':a.upper?'按规则补齐':'未给定')+'</small></div></div><div class="age-band" aria-label="'+esc(ageLabel(u,han))+'">'+stages.map((v,i)=>'<span class="'+(i>=a.lo&&i<=a.hi?'in':'')+'">'+v+'</span>').join('')+'</div>'+
 (a.conflict?'<p class="muted">两个判据不相容；须回查本字、义项和规则，不强行确定年代。</p>':a.completed?'<p><small>'+label+'的条件范围；已核历时依据优先，缺界按研究规则补齐。补齐并非独立音变实证，不改变词源置信度。</small></p>':'<p class="muted">未列为正式年代候选。</p>')+
 (a.linked?'<p>并纳入同一汉土对读 '+bn(by.get(a.linked))+' 的证据；同一汉土对读使用相同关系置信度。</p>':'')+
 a.applied.map(r=>'<p><strong>'+esc(r.rule+' '+(ruleBy.get(r.rule)?.name||r.rule)+' · '+dateText(r))+'</strong>　'+esc(r.note)+'</p>').join('')+
 (allNotes.length?'<details><summary>逐项年代审查（未收窄的条件） · '+allNotes.length+' 项</summary>'+allNotes.map(r=>'<p><b>'+esc((r.reviewType||ruleBy.get(r.rule)?.name||r.rule))+'</b>　'+esc(r.note)+'</p>').join('')+'</details>':'')+'</section>'
}
const rated=u=>inChron(u)&&originMatches(u,direction)&&endsMatch(u,fromFilter,toFilter)&&periodMatch(u,period)&&(!tier||tier===u.level);
const chronchip=u=>u.chron==='suspect'?'<em class="chronchip" title="疑近代借词，不计入默认候选统计">疑近代</em>':'';
const chip=u=>'<em class="conf '+u.level+'" aria-label="关系置信度'+levels[u.level]+'">'+levels[u.level]+'</em>';
const badge=u=>(u.out?'<span class="badge out">'+esc(u.out)+'</span>':'<span><span class="ob '+ageClass(u)+'">'+shortAge(u)+'</span>'+chip(u)+chronchip(u)+'</span>');
function rationale(u){
 return '<section><b>关系置信度 · '+levels[u.level]+'</b><p>'+esc(u.relationshipRationale||'尚待词源关系复核。')+'</p><small>评价汉字和土家目标词是否真的有历史词源关系，不评估借入／传承路径；同源的藏缅证据可加分，不同根的竞争方案才影响判断。</small></section>'+rangeBlock(u)+(u.chronReason?'<section><b>原分层记录（供核）</b>'+para('说明',u.chronReason)+(u.chron==='suspect'?'<small>此项不计入默认候选统计，可选「含疑近代」查看。</small>':'')+'</section>':'')
}
const ico=name=>'<svg class="icon" aria-hidden="true"><use href="#ic-'+name+'"/></svg>';
function axes(){
 const isDeep=tab==='deep';
 $('reader').className='inner page-'+tab;
 $('facets').hidden=!['chart','audit','out','deep','overview'].includes(tab);
 $('ratingPanel').hidden=!['chart','overview'].includes(tab);
 $('deepFacets').innerHTML='';
 $('warnings').innerHTML='';
 $('saveTable').hidden=!['chart','deep','out','audit'].includes(tab);
 $('guide').hidden=false;
 if($('ratingPanel').hidden)return;
 const cp=live.filter(u=>originMatches(u,direction)&&endsMatch(u,fromFilter,toFilter)&&periodMatch(u,period)&&(!tier||tier===u.level));
 const groups=activeLive().filter(u=>endsMatch(u,fromFilter,toFilter)&&periodMatch(u,period));
 const sel=(id,label,entries,v)=>'<select id="'+id+'" aria-label="'+label+'">'+entries.map(([k,t])=>'<option value="'+k+'"'+(v===k?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
 const when=(id,label,v)=>'<select id="'+id+'" aria-label="'+label+'">'+dateOpts(label,v)+'</select>';
 const strength=Object.entries({'':'全部',...levels}).map(([key,label])=>{
  const n=groups.filter(u=>originMatches(u,direction)&&(!key||key===u.level)).length;
  return '<button class="'+key+'" aria-pressed="'+(tier===key)+'" data-cmd="level|'+key+'"><span>'+label+'</span><small>'+n+'</small></button>'
 }).join('');
 $('axes').innerHTML='<section><h3>关系置信度</h3><div class="strength">'+strength+'</div></section>'+
 '<section><h3>年代范围</h3>'+when('mainPeriod','全部时期',period)+'<div class="limits"><label>最早'+when('mainFrom','不限',fromFilter).replace('aria-label="不限"','aria-label="最早年代"')+'</label><label>最晚'+when('mainTo','不限',toFilter).replace('aria-label="不限"','aria-label="最晚年代"')+'</label></div>'+
 sel('ageBound','音变界',Object.entries({'':'全部音变条件',...ageFilters}).map(([k,t])=>[k,t+' · '+count(groups.filter(u=>originMatches(u,k)&&(!tier||tier===u.level)))+' 组']),direction)+'</section>'+
 '<section><h3>疑近代借词</h3>'+sel('recent','疑近代筛选',Object.entries({screen:'排除疑近代',all:'含疑近代',suspect:'仅疑近代'}).map(([k,t])=>[k,t+' · '+cp.filter(u=>inChron(u,k)).length+' 条']),chronology)+'</section>';
 $('mainPeriod').onchange=()=>{period=$('mainPeriod').value;updateHash();draw()};$('mainFrom').onchange=()=>{fromFilter=$('mainFrom').value;updateHash();draw()};$('mainTo').onchange=()=>{toFilter=$('mainTo').value;updateHash();draw()};
 $('recent').onchange=()=>act('chron|'+$('recent').value);$('ageBound').onchange=()=>act('origin|'+$('ageBound').value)
}
X.forEach((x,j)=>gb.set(key(x[0],x[1]),j));
D.forEach(u=>{const k=key(u.num,u.z);if(!idMap.has(k))idMap.set(k,[]);idMap.get(k).push(u)});
const slots=ds=>uniq(ds.map(u=>key(u.num,u.z))).length;
const normalized=x=>String(x??'').normalize('NFC').toLowerCase().replaceAll('脈','脉').replaceAll('幫','帮').replaceAll('羣','群').replaceAll('開','开').replaceAll('摺','折').replace(/\s+/gu,'');
// Keep toneful IPA and exact IDs in the raw index; add a distinct, approximate phonetic alias.
const numberIPA=s=>s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/gu,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replaceAll('ʰ','h');
const ipaSourceText=u=>{const raw=Object.values(u.sourceIPA||{}).join('|'),num=numberIPA([u.ipa,u.n,u.form,u.att,raw].join('|'));return [raw,num,num.replace(/(tɕ|tʂ|ts|[ptk])h/gu,'$1ʰ')].join('|')};
function sourceReadings(u){
 const a=u.sourceIPA;if(!a)return '';
 return '<details class="ipa-source"><summary>查看北部原记音</summary>'+para('目标节',a.ipa||a.form)+para('原记录',a.n||a.att)+para('比较对象',a.tbTarget)+'<small>正文采用 tujia.biz 代表 IPA。原记音保留材料中的调值和记号。</small></details>';
}
const phoneticFold=x=>normalized(x).normalize('NFD').replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰ˈˌ]/gu,'').replace(/\p{M}/gu,'').replaceAll('ʰ','h').replaceAll('ɛ','e').replaceAll('ɑ','a').replaceAll('ɐ','a').replaceAll('ɔ','o').replaceAll('ɿ','i').replaceAll('ʅ','i').replaceAll('ɯ','u').replaceAll('ɨ','i').replaceAll('ə','e').replaceAll('ɘ','e').replaceAll('ɲ','ny').replaceAll('ɳ','ny').replaceAll('ʦ','ts').replaceAll('ʨ','tx').replaceAll('ɕ','x').replaceAll('ʃ','sh').replaceAll('ŋ','ng').replaceAll('ȵ','ny').replaceAll('ɣ','gh');
const phoneticQuery=q=>q.length>0&&/^[\p{Script=Latin}\p{M}ʰɿʅɤɯəˈˌ-]+$/u.test(q);
const phoneticMatch=(raw,alias,q)=>raw.includes(q)||(phoneticQuery(q)&&phoneticFold(alias).includes(phoneticFold(q)));
const mainPhoneticCache=D.map(u=>phoneticFold([u.ipa,u.n,u.s,u.orig,u.examples,u.aliases,ipaSourceText(u)].join('|')));
const mainQueryMatch=(u,j,q)=>!q||matchCache[j].includes(q)||(phoneticQuery(q)&&mainPhoneticCache[j].includes(phoneticFold(q)));
const lPhoneticCache=new Map(),lPhonetic=n=>{if(!lPhoneticCache.has(n))lPhoneticCache.set(n,phoneticFold([L[n]?.[1],L[n]?.[8]].join('|')));return lPhoneticCache.get(n)};
const mobileSearch=()=>typeof innerWidth==='number'&&innerWidth<=680;
const matchCache=D.map(u=>normalized([u.z,u.h,u.id,u.word,u.ipa,ipaSourceText(u),u.key,u.y,u.gy,u.cut,u.src,u.comp,u.take,u.drop,u.tbTarget,u.review,u.otherCase,u.relationshipRationale,u.n,u.s,u.group,u.def,u.place,u.note,u.num,u.aliases,u.examples,u.layer,chronName[u.chron],u.chronReason,ageLabel(u),ageRules(u),ageNotes(u)].join('|')));
const Xtxt=X.map(x=>normalized([x[0],x[1],x[2],x[3],x[5],x[6],x[7].join('/'),x[11].join('/')].join('|')));
let exact=false,broad=false;let tab='chart',mode='grid',sh='',subset='',page=0,active=null,pinned=false,full=false,ipp=false,matched=[],filtered=[];
const tabs={chart:'候选韵图',deep:'上古韵图',overview:'十六摄总览',xiang:'乡话滂定',audit:'逐字反查',out:'排除记录',pick:'摘与折',zhang:'知章组'};
const qs={wx:'乡话候选',metal:'金银',new:'十六摄增补',round:'本轮探索',four:'魂文 · 仙先',qing:'次清阳声',checked:'全部入声',compare:'同母同调',asp:'全清送气'};
function button(label,path,selected){return '<button data-cmd="'+esc(path)+'"'+(selected?' class="on" aria-pressed="true"':'')+'>'+esc(label)+'</button>'}
function options(id,label,ar){$(id).innerHTML='<option value="">'+label+'</option>'+ar.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');$(id).value=''}
options('ini','全部声母',[...I]);options('tone','四声',[...T]);options('op','开合',['開','合']);options('deg','等第',[...'一二三四']);options('root','全部韵系',uniq([...S].flatMap(k=>X.filter(x=>x[4]==k).map(x=>x[13]))));
function changeGrade(){
 const list=tab=='out'?uniq(D.map(u=>u.out).filter(Boolean)):tab=='audit'?['单节近义','直查有形','扩展有形','仅扩展命中','有外比','已入主图','未得近声','有扩展义','无扩展义']:['藏缅比较有备选','藏缅比较有排除','仅有排除','未列具体比较','有外比讨论','单一入图字音组','旧标·本轮增补','旧标·优先','旧标·两说','旧标·待核','旧标·田氏','旧标·原表'];
 options('grade',tab=='out'?'全部原因':tab=='audit'?'命中条件':'材料与旧标',list);
}
function reset(){lastSearch='';direction=tier=fromFilter=toFilter=period='';broad=false;sh='';subset='';page=0;for(let k of ['q','ini','op','deg','tone','root','grade'])$(k).value=''}
function go(t,sub='',level=''){const query=$('q').value,carry=t!==tab&&['chart','deep','audit','out'].includes(t)&&['chart','deep','audit','out'].includes(tab);let keep=t!==tab&&['overview','chart'].includes(t)&&['overview','chart'].includes(tab);let saved=[direction,tier,fromFilter,toFilter,period];tab=t;reset();if(carry)$('q').value=query;deepQ=tab==='deep'?$('q').value:'';if(keep)[direction,tier,fromFilter,toFilter,period]=saved;if(level)tier=level;subset=sub;changeGrade();if(['new','metal','wx','round'].includes(sub)||carry&&query&&mobileSearch())mode='list';else if(tab==='chart')mode='grid';if(tab==='deep'&&deepQ&&mobileSearch())deepMode='list';draw()}
function hide(){if(active){active.classList.remove('sel');active.setAttribute('aria-expanded','false')}active=null;pinned=false;A.hidden=true}
function pos(){
 if(!active||pinned)return;
 let r=active.getBoundingClientRect(),w=A.offsetWidth,h=A.offsetHeight;
 A.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+(r.width-w)/2))+'px';
 A.style.top=Math.max(8,r.bottom+h+20<innerHeight?r.bottom+8:r.top-h-8)+'px';
}
function bn(u){if(!u)return '';return '<button class="tag '+(u.out?'out':ageClass(u))+'" data-id="'+u.id+'">'+esc(u.z+' '+(u.gy||'')+' '+u.id)+(u.out?' · 排除':' · '+shortAge(u)+chip(u)+chronchip(u))+'</button>'}
const para=(title,text)=>text?'<p><strong>'+title+'</strong>　'+esc(text)+'</p>':'';
function region(z){return Z[z]?'<section><details><summary>地方汉语 · 同字异读</summary><p>'+esc(Z[z])+'</p><small>SiongDict 调号。字音归并可能含异义项。</small></details></section>':''}
function ext(x,open){
 if(!x)return '';
 return '<section><details '+(open?'open':'')+'><summary>外比与旧案索引 · 按义召回</summary><small>检索线索，不表示与土家语同源。旧评仅指原表比较。</small>'+x[10].map(n=>'<p>'+esc(B[n])+'</p>').join('')+(x[10].length?'':'<p>未检出可列的外语项。</p>')+para('相关定位',x[11].join(' ／ '))+'</details></section>'
}
const reads11=r=>r.reads.map(([p,a,t,n,z,f,raw])=>'<span class="x-read'+(f?' far':'')+'" title="'+esc(z+' · 原录 '+raw)+'">'+esc(p)+' <b>'+esc(a)+'</b> <small>'+esc(t+(n?' · '+n:''))+'</small></span>').join('');
const xof=u=>XI.find(r=>r.links.includes(u.id));
const compare11=u=>{
 let c=u.comp||[],links=(u.links||[]).map(n=>['STEDT #'+n,'https://larc-iu.github.io/stedt/etymon/'+Number(n)+'/']).concat(u.refs||[]);
 let r=xof(u);
 let parts='<section><h3>汉语比较</h3><p>'+esc(c[1]||[u.z,u.gy,u.cut,u.asp].filter(Boolean).join(' · '))+'</p>';
 if(r)parts+='<details><summary>乡话读音 · '+esc(r.z)+' · '+r.i+'母</summary>'+reads11(r)+'<p>'+esc(r.why)+'</p></details>';
 parts+='</section><section><h3>藏缅比较</h3>'+para('比较对象',u.tbTarget||[u.ipa,u.word].filter(Boolean).join(' · '))+'<small>只解释其他词素的材料列入排除。备选的声韵规律与词源比较另判。</small>';
 for(const [label,val,cl] of [['备选',u.take,'pass'],['排除',u.drop,'']]){
  parts+='<div class="tbline '+cl+(val?'':' empty')+'"><b>'+label+'</b>'+esc(val||(u.take||u.drop?'暂无':'现有材料未列具体比较'))+'</div>'
 }
 parts+='</section>';
 if(u.review||c[3]||links.length)parts+='<section>'+para('辨义与切分',u.review)+para('判断',c[3])+links.map(([t,url])=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(t)+'</a>').join('')+'</section>'
 if(u.otherCase)parts+='<section class="aside12"><b>旁证 · 未定本字</b><p>'+esc(u.otherCase)+'</p></section>';
 return parts
}
let xfilter='';
let xdata=[];
function xView(){
 let ds=xdata=XI.filter(r=>xfilter==='远'?r.far:xfilter==='近'?!r.far:xfilter==='入图'?r.links.some(id=>id.startsWith('W')&&by.has(id)&&!by.get(id).out&&inChron(by.get(id))):!xfilter||xfilter===r.i);
 $('count').textContent=ds.length+' 个归并字头 · '+ds.reduce((a,r)=>a+r.js.length,0)+' 条《广韵》字音';
 $('guide').textContent='湘西七点为主，城步、龙胜用浅棕色标为远点。点击反切看底表，点击词卡看备选与排除依据。';
 return '<div class="info"><h3>滂母读 b-　·　定母读 l-</h3><p>湘西七点共 23 字，滂母 8 字、定母 15 字。加入两处远点后新增 6 字。一个地方读音可挂多个反切，不能据此认定每个反切都发生了同一种音变。</p><details><summary>原表与反查范围</summary><p>按 <a target="_blank" rel="noopener" href="https://github.com/xiang9916/SiongDict/releases/tag/v0.5-rc.11">SiongDict v0.5-rc.11</a> 音典分区「鄉話」的九点查同音字组，逐字拆分。项目《广韵》底表滂母 653 行、定母 1,022 行。按字头和简体索引提取 b、l 起首，逐点换算调值，原注只归本点。扑／撲合为一字，蕩的简化联带字盪不再重复，卤不直接认作定母。无可识别字头及无相应小韵者不计。远点只供对照。</p><p>逐组扩义检索项目底表样本、土家词典 57,427 条实录、李启群词典及 PNT。重复来源不加权，词中出现近音节仍须核切分。土家目标节带尾的读法不入主图。<a href="https://github.com/lexibank/suntb" target="_blank" rel="noopener">孙表</a> 为孙宏开等 1991 的 CLDF 转写。原有田、读、卤等卡仅作对照，不自动算作乡话来源。</p></details></div>'+
 '<div class="buttons" id="xBtns">'+Object.entries({'':'全部','近':'湘西有录','远':'仅远点','滂':'滂母 b-','定':'定母 l-','入图':'乡话候选'}).map(([k,v])=>button(v,'xfilter|'+k,k===xfilter)).join('')+button('导出反查 CSV','csv')+'</div><div class="x-grid">'+ds.map(r=>'<article class="x-row"><div class="bar"><h3>'+esc(r.z)+'　'+r.i+'母</h3><small class="muted">'+(r.far?'仅远点':'湘西 '+uniq(r.reads.filter(a=>!a[5]).map(a=>a[0])).length+' 点')+'</small></div><div>'+r.js.map(j=>'<button class="thin" data-a="'+j+'">'+esc(X[j][1]+' · '+X[j][3]+' · '+X[j][6])+'</button>').join('')+'</div><div>'+reads11(r)+'</div>'+para('扩展义',r.field)+para('土家语',r.tj)+para('汉语比较',r.why)+para('藏缅比较',r.other)+'<div>'+r.links.map(k=>bn(by.get(k))).join('')+'</div></article>').join('')+'</div>'
}

// Do not infer identity merely from homophony: use the explicitly recorded groups and root IDs.
function proposalSection(u,han){
 const isDeep=!!(u.key&&u.han), mainIds=new Set(isDeep?u.cards:[u.id]), deepIds=new Set(isDeep?[u.key]:[]), roots=new Set(isDeep?[u.root]:[]);
 // Existing main groups include explicit competing readings / meaning variants.
 for(let pass=0;pass<2;pass++){
  const groups=new Set([...mainIds].map(id=>by.get(id)?.group).filter(Boolean));
  for(const v of D)if(groups.has(v.group))mainIds.add(v.id);
  for(const r of deepRows)if(roots.has(r.root)||r.cards.some(id=>mainIds.has(id))){deepIds.add(r.key);roots.add(r.root);for(const id of r.cards)mainIds.add(id)}
 }
 const main=D.filter(v=>mainIds.has(v.id)),deep=deepRows.filter(r=>deepIds.has(r.key));
 const entries=[];
 for(const v of main)entries.push({han:v.z,form:v.ipa,meaning:v.word,ancient:[v.gy,v.cut].filter(Boolean).join(' · '),id:v.id,active:!isDeep&&v.id===u.id,excluded:!!v.out,badge:v.out?'排除 · '+v.out:levels[v.level]+'置信'+(v.chron==='suspect'?' · 疑近代':''),age:v.out?'':ageLabel(v),reason:v.out?(v.comp?.[3]||v.note||v.def):v.relationshipRationale,attr:'data-id="'+esc(v.id)+'"',scope:'候选韵图'});
 for(const r of deep){
  const choices=uniq([...(Object.keys(r.relationshipByHan||{})),...((specificDateHans(r).length||r.han.match(/[／、]/))?dateHans(r):[])].filter(Boolean));
  let hs=choices.length?choices:[r.han];
  for(const h of hs){
   const pos=ocPositions(r).findIndex(p=>p.han===h),p=ocPositions(r)[pos],excluded=r.primaryLayer==='excluded'||r.grade==='X';
   entries.push({han:h,form:r.form,meaning:r.gloss,ancient:p?.oc||r.oc,id:r.key,active:isDeep&&r.key===u.key&&(!han||han===h),excluded,badge:excluded?(r.primaryLayer==='excluded'?'排除':'未合根'):deepLabels[relCode(r,h)]+'置信',age:excluded?'':ageLabel(r,h),reason:excluded?(r.primaryReason||r.why):relRationale(r,h),attr:'data-deep="'+esc(r.key)+'"'+(pos>=0?' data-pos="'+pos+'"':''),scope:'上古韵图'})
  }
 }
 if(entries.length<2)return '';
 entries.sort((a,b)=>Number(b.active)-Number(a.active)||Number(a.excluded)-Number(b.excluded));
 const distinct=new Set(entries.map(e=>normalized(e.han))).size;
 return '<section class="proposal-box"><h3>同一目标词：'+distinct+' 个字方案</h3><small>按已经登记的对读词组与祖词索引归并，保留不同读音、义项及未成立方案；同字跨韵图不另算一个字源。</small>'+entries.map(e=>'<article class="'+(e.active?'current':'')+'"><div class="proposal-head"><button type="button" '+e.attr+'><b>'+esc(e.han)+'</b>　'+esc(e.ancient)+'</button><small>'+esc(e.scope+' · '+e.id+(e.active?' · 当前方案':''))+'</small></div><p><b>'+esc(e.form)+'</b>　'+esc(e.meaning)+'</p><p><b>'+esc(e.badge)+'</b>'+(e.age?'　'+esc(e.age):'')+'</p><p class="muted">'+esc(e.reason||'见该词卡')+'</p></article>').join('')+'</section>';
}

function card(u){
 let same=D.filter(v=>v.id!=u.id&&v.group==u.group),x=X[gb.get(key(u.num,u.z))],c=u.comp;
 let heading=esc(u.z)+'　<span class="ipa">'+esc(u.ipa)+'</span>　'+badge(u);
 let html='<section><h3>'+esc(u.word)+'</h3><p>'+esc(u.def)+'</p>'+para('北部',u.n)+para('南部',u.s)+sourceReadings(u)+'<p class="source">代表读法取自'+esc(u.place)+'。'+(u.out?'此条不计入主图。':'异形仅供对照，不另计数。')+'</p></section>';
 html+=proposalSection(u);if(!u.out)html+=rationale(u);
 html+=deepDetail(u);
 html+=compare11(u);

 if(u.group==='摘取')html+='<section><button data-cmd="tab|pick" class="thin">打开摘、折四地对读</button></section>';
 if(u.examples.length)html+='<section><b>用例与辨义对照</b>'+u.examples.map(([zh,ye,p,z,r,rawIPA])=>'<article>'+esc(zh)+'<br><b>'+esc(ye)+'</b>'+(rawIPA?'<br><small>原记 '+esc(rawIPA)+'</small>':'')+'<br><small>'+esc(r=='引文'?z:r=='他砂'?'他砂 · 李 '+z:'坡脚 · 「'+z+'」'+p)+'</small></article>').join('')+'</section>';
 html+='<section>'+para(u.num?'原表':'暂列位置',[(u.sh?u.key+' · '+u.t+'声 '+u.y+'韵':'待定位'),u.asp,u.layer].join('　'))+para('旧标',u.grade)+para('说明',u.note)+'<p class="source">'+esc(u.src)+'</p>'+(u.orig?'<details><summary>完整原记录 · 异读不计</summary><small>'+esc(u.orig.join(' ／ '))+'</small></details>':'')+(x?'<button class="thin spaced" data-a="'+gb.get(key(u.num,u.z))+'">查看该字音的反查记录</button>':'')+'</section>';
 if(x&&x[11].some(t=>t.startsWith('分层对照')))html+='<section>'+para('田氏分层',x[11].filter(t=>t.startsWith('分层对照')).join(' ／ '))+'</section>';
 if('知徹澄孃章昌常書船'.includes(u.i))html+='<section><button class="thin" data-cmd="tab|zhang">知章组 · 复核本字和声母</button></section>';
 return [heading,[u.id,u.gy,u.cut,u.num?'小韵 '+u.num:''].filter(Boolean).join(' · '),html+region(x?x[2]:u.h)+ext(x,false)]
}
function acard(x){
 const xr=XI.find(r=>r.js.includes(X.indexOf(x)));
 let h=(idMap.get(key(x[0],x[1]))||[]).map(bn).join('');
 let html=(xr?'<section><h3>乡话反查</h3>'+reads11(xr)+para('汉语比较',xr.why)+para('土家语',xr.tj)+para('藏缅比较',xr.other)+'</section>':'')+'<section><b>检索范围</b>'+para('扩展',x[7].join('、')||'未提取到独立扩展词')+'<p class="source">简繁、异读与复合词共用义项检索。字面命中 '+x[12]+' 条原记录，按有无尾与近声条件再筛。样本只作检索，不参加主图计数。</p>'+h+'</section>';
 for(let k of [8,9]){
  let [n,b,m,s]=x[k];html+='<section><h3>'+(k==8?'字面直查':'义场扩查')+'　'+b+' 条近声</h3><small>口韵整式 '+n+' · 其中近声且单节短释 '+m+' · 展示 '+s.length+'</small>'+s.map(j=>{let [g,t,p,loc,br,e,l,ns,oldIPA]=L[j];return '<article><b>'+esc(t)+'</b>　'+esc(g)+'<br><small>'+(oldIPA?'原记 '+esc(oldIPA)+' · ':'')+esc(br+' · '+p+' '+loc+' · '+e)+(ns>1?' · 复合待切':'')+(l&&l!='—'?' · '+esc(l.slice(0,50)):'')+'</small></article>'}).join('')+'</section>'
 }
 return [esc(x[1])+'　<span class="ipa">'+esc(x[3])+'</span>',x[5].slice(0,5)+' · '+x[6]+' · 小韵 '+x[0],html+ext(x,true)+region(x[2])]
}
function show(b,pin=false,inside=false){
 if(pinned&&!pin)return;if(pin&&pinned&&b===active&&!inside){hide();return}
 if(!inside){hide();active=b;b.classList.add('sel');b.setAttribute('aria-expanded','true')}
 pinned=pin;
 let [h,sub,body]=b.dataset.deep?deepCard(deepRows.find(r=>r.key===b.dataset.deep),Number(b.dataset.pos??-1)):b.dataset.id?card(by.get(b.dataset.id)):acard(X[+b.dataset.a]);
 if(!pin){
   let description=b.dataset.deep?deepRows.find(r=>r.key===b.dataset.deep)?.gloss:b.dataset.id?by.get(b.dataset.id)?.word:X[+b.dataset.a]?.[6];
   body='<section>'+esc(description)+'<small>点击查看证据</small></section>';
 }
 A.className=pin?'pin':'';A.innerHTML='<header>'+(pin?'<button id="close" aria-label="关闭词卡">'+ico('close')+'</button>':'')+'<span class="big">'+h+'</span><small>'+esc(sub)+'</small></header>'+body;
 A.hidden=false;A.scrollTop=0;pos();if(pin&&$('close').focus)$('close').focus({preventScroll:true});
}
function base(x,i,t,o,d,root,shx,z,ck){
 if(sh&&shx!=sh||$('ini').value&&!$('ini').value.includes(i)||$('tone').value&&t!=$('tone').value||$('op').value&&o!=$('op').value||$('deg').value&&d!=$('deg').value||$('root').value&&root!=$('root').value)return false;
 if(subset=='four')return t!='入'&&('仙先'.includes(root)||'魂文'.includes(root)&&'幫滂並明'.includes(i));
 if(subset=='qing')return t!='入'&&'滂透徹清初昌溪'.includes(i)&&'通江臻山宕梗曾深咸'.includes(shx);
 if(subset=='checked')return t=='入';
 if(subset=='asp')return '幫端知精莊章見'.includes(i)&&ck;
 return true
}
function auditFilter(x,j,q,g){
 if(q&&exact&&![x[1],x[2]].map(normalized).includes(q))return false;
 if(!base(x,x[3][0],x[3].slice(-1),x[5][1],x[5][2],x[13],x[4],x[1],true))return false;
 if(q&&!Xtxt[j].includes(q)&&!x[10].some(n=>normalized(B[n]).includes(q))&&![...x[8][3],...x[9][3]].some(n=>normalized([...L[n].slice(0,6),L[n][8],numberIPA([L[n][1],L[n][8]].join('|'))].join('|')).includes(q)||(phoneticQuery(q)&&lPhonetic(n).includes(phoneticFold(q)))))return false;
 switch(g){
 case '单节近义':return !!(x[8][2]||x[9][2]);
 case '直查有形':return x[8][1]>0;
 case '扩展有形':return x[9][1]>0;
 case '仅扩展命中':return !x[8][1]&&x[9][1]>0;
 case '有外比':return x[10].length>0;
 case '已入主图':return (idMap.get(key(x[0],x[1]))||[]).some(u=>!u.out&&inChron(u));
 case '未得近声':return !x[8][1]&&!x[9][1];
 case '有扩展义':return x[7].length>0;case '无扩展义':return !x[7].length;
 default:return true}
}
function chartFilter(u,j,q,g){
 if(tab==='chart'&&!rated(u))return false;
 if(tab=='out'?!u.out:!!u.out)return false;
 if(!base(u,u.i,u.t,u.op,u.d,u.root,u.sh,u.z,u.asp=='送气'))return false;
 if(subset=='wx'&&!(u.id.startsWith('W')&&u.wx!==false)&&u.id!=='H01')return false;
 if(subset=='metal'&&!['B02','B02s'].includes(u.id))return false;
 if(subset=='new'&&!u.id.startsWith('G'))return false;
 if(subset=='round'&&!u.round)return false;
 if(q&&!mainQueryMatch(u,j,q))return false;
 if(q&&exact&&![u.z,u.h.split(' ')[0]].map(normalized).includes(q))return false;
 if(!g)return true;
 if(tab=='out')return u.out==g;
 if(g=='藏缅比较有备选')return !!u.take;
 if(g=='藏缅比较有排除')return !!u.drop;
 if(g==='仅有排除')return !!u.drop&&!u.take;
 if(g==='未列具体比较')return !(u.take||u.drop);
 if(g=='有外比讨论')return !!(u.take||u.drop);
 if(g=='单一入图字音组')return activeLive().filter(v=>v.group==u.group).length==1;
 return '旧标·'+u.grade==g
}
function list(ds){return '<div class="list">'+ds.map(u=>'<button data-id="'+u.id+'" class="item"><span class="bar"><span><span class="big">'+esc(u.z)+'</span>　<span class="ipa">'+esc(u.ipa)+'</span></span>'+badge(u)+'</span><b>'+esc(u.word)+'</b><span class="muted">'+esc([u.id,u.gy,u.cut,u.place].filter(Boolean).join(' · '))+'</span><span class="muted">'+esc(u.out?u.comp?.[3]||u.note||u.def:u.relationshipRationale||u.def)+'</span></button>').join('')+'</div>'}
const orders12={
 place:[['幫組','幫滂並明'],['端組','端透定泥'],['知組','知徹澄孃'],['精組','精清從心邪'],['莊組','莊初崇生俟'],['章組','章昌常書船'],['見組','見溪羣疑'],['影組','影曉匣云以'],['來日','來日']],
 manner:[['全清','幫端知精莊章見心生書曉影'],['次清','滂透徹清初昌溪'],['全濁','並定澄從崇常羣邪俟船匣'],['次濁','明泥孃疑云以來日']]
};
let colOrder='place';
$('ini').innerHTML+=Object.entries(orders12).map(([key,items])=>'<optgroup label="'+(key==='place'?'按部位':'按清浊')+'">'+items.map(([name,all])=>'<option value="'+all+'">'+name+' · '+all+'</option>').join('')+'</optgroup>').join('');
function colButtons(){
 return '<span class="order12"><label for="orderBy">列序</label><select aria-label="列序" id="orderBy">'+Object.entries({place:'按部位',manner:'按清浊',single:'逐母'}).map(([k,v])=>'<option value="'+k+'"'+(colOrder===k?' selected':'')+'>'+v+'</option>').join('')+'</select></span>'
}
function layout12(ds,over=false){
 const fold=colOrder!=='single', visible=new Set(ds.map(u=>u.i));
 const groups=orders12[fold?colOrder:'place'].map(([name,all])=>({name,all,ii:fold?all:[...all].filter(i=>over||full||visible.has(i)).join('')})).filter(x=>x.ii);
 const cols=groups.flatMap(g=>fold?[g.ii]:[...g.ii]),ends=new Set(groups.map(g=>g.ii.slice(-1))),cut=i=>ends.has(i.slice(-1))?' cut':'';
 const head='<thead><tr><th class="corner" rowspan="'+(fold?1:2)+'">'+(over?'摄':'摄 · 韵')+'</th>'+groups.map(g=>'<th class="groupLabel" scope="'+(fold?'col':'colgroup')+'" title="'+g.all+'" colspan="'+(fold?1:g.ii.length)+'">'+g.name+(fold?'<small>'+g.ii.replace(/(.{6})(?=.)/g,'$1<wbr>')+'</small>':'')+'</th>').join('')+'</tr>'+(fold?'':'<tr>'+cols.map(i=>'<th scope="col" class="'+cut(i)+'">'+i+'</th>').join('')+'</tr>')+'</thead>';
 return {head,cols,cut,fold}
}
function mat(ds){
 const unplaced=ds.filter(u=>!u.i||!u.key);ds=ds.filter(u=>u.i&&u.key);
 const rows=new Map(),{head,cols,cut,fold}=layout12(ds);
 for(let u of ds){let name=u.key+(mode=='tones'?' · '+u.t+u.y:'');if(!rows.has(name))rows.set(name,new Map());let r=rows.get(name);if(!r.has(u.i))r.set(u.i,[]);r.get(u.i).push(u)}
 let lines='';
 for(let [name,r] of rows){
 let s=[...r.values()].flat(),tones=uniq(s.map(u=>u.t+u.y)).join(' ');
 lines+='<tr><th scope="row" title="'+esc(name+' '+tones)+'"><button type="button" class="rowJump" title="定位本行下一个有字的声母列" aria-label="'+esc(name+'，定位有字的声母列')+'"><b>'+esc(name[0])+'</b><span>'+esc(name.slice(1).split(' · ')[0])+'</span><small>'+esc(mode==='grid'?tones:name.split(' · ')[1])+'</small></button></th>'+cols.map(i=>'<td class="cell'+cut(i)+'">'+[...i].flatMap(j=>r.get(j)||[]).map(u=>'<button class="origin '+ageClass(u)+'" data-id="'+u.id+'"><span class="character"><strong>'+esc(u.z)+'</strong><span class="tone">'+(fold?u.i+'母':'')+(mode==='grid'?' '+u.t:'')+'</span></span>'+(ipp?'':'<span class="pron">'+esc(u.ipa)+'</span>')+'<i>'+shortAge(u)+chip(u)+chronchip(u)+'</i></button>').join('')+'</td>').join('')+'</tr>'
 }
 return '<div class="scroll"><table class="g12">'+head+'<tbody>'+lines+'</tbody></table></div>'+(unplaced.length?'<h3>待定位 · '+unplaced.length+' 条</h3>'+list(unplaced):'')
}

function auditTable(ids){
 let n=Math.ceil(ids.length/70);page=Math.min(Math.max(page,0),Math.max(0,n-1));
 const hit=p=>p[1]?'<b class="num">'+fmt(p[1])+'</b>　'+esc(L[p[3][0]][1])+'<br><small>'+esc(L[p[3][0]][2]+' · '+L[p[3][0]][0].slice(0,12))+'</small>':'<span class="empty">—</span>';
 $('after').innerHTML='<span>'+button('‹ 上页','prev')+'　'+(page+1)+' / '+n+'　'+button('下页 ›','next')+'</span>'+button('导出当前反查 CSV','csv');
 return '<div class="scroll"><table class="audit"><thead><tr><th>字头</th><th>小韵 · 反切</th><th>扩展检索词</th><th>直查近声</th><th>扩展近声</th><th>外比</th></tr></thead><tbody>'+ids.slice(page*70,page*70+70).map(j=>{const x=X[j];return '<tr><td><button data-a="'+j+'">'+esc(x[1])+'</button></td><td>'+esc(x[3])+'<br><small>'+esc(x[0]+' · '+x[6])+'</small></td><td>'+esc(x[7].slice(0,7).join('、')||'—')+(x[7].length>7?' …':'')+'</td><td>'+hit(x[8])+'</td><td>'+hit(x[9])+'</td><td>'+x[10].length+'</td></tr>'}).join('')+'</tbody></table></div>'
}

function overview(){
 const grid=layout12(activeLive(),true);
 let a='<div class="scroll"><table class="summary"><thead><tr><th>韵摄</th><th>字音行</th><th>小韵</th><th>有扩义</th><th>直查近声</th><th>扩查近声</th><th>有外比</th><th>入图条目</th><th>十六摄增补</th><th>已断代</th><th>入图字 · 含竞争案</th></tr></thead><tbody>';
 for(let s of [...S,'合计']){
 let r=X.filter(x=>s.length>1||x[4]==s),d=live.filter(u=>rated(u)&&(s.length>1||u.sh==s)),c=[r.length,uniq(r.map(x=>x[0])).length,r.filter(x=>x[7].length).length,r.filter(x=>x[8][1]).length,r.filter(x=>x[9][1]).length,r.filter(x=>x[10].length).length,d.length,d.filter(u=>u.id[0]=='G').length];
 a+='<tr><th>'+s+'</th>'+c.map((v,i)=>'<td>'+(s.length>1?fmt(v):button(fmt(v),'ov|'+s+'|'+i))+'</td>').join('')+'<td>'+(s.length>1?fmt(d.filter(u=>age(u).dated).length):button(fmt(d.filter(u=>age(u).dated).length),'ovDeep|'+s))+'</td><td>'+(s.length>1?'组内去重后 '+count(d)+' 组':uniq(d.map(u=>u.z)).join('、'))+'</td></tr>'
 }
 return a+'</tbody></table></div><div class="info"><h3>按摄看声母空格</h3><p class="muted">只计符合上方三项筛选的入图位置。浅灰为底表没有该组合，白底横线为有字音、没有入图候选。点格子进入反查。</p><div class="scroll spaced"><table class="summary g12">'+grid.head+'<tbody>'+[...S].map(s=>{let pool=new Set(X.filter(x=>x[4]==s).map(x=>x[3][0]));return '<tr><th>'+s+'</th>'+grid.cols.map(i=>{let n=live.filter(u=>rated(u)&&u.sh==s&&i.includes(u.i)).length;return [...i].some(j=>pool.has(j))?'<td style="background:'+(n?'#e2f2eb':'white')+'">'+button(n||'—','slot|'+s+i)+'</td>':'<td class="off"></td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div></div>'
}
function pick(){
 return '<div class="pair"><div class="info"><h2>先查他历切「摘」</h2><p>透母青四入，原训涉及取树实。送气舌尖塞音可直接对读。知母耕二入陟革切也有手取义。两案都要检验借词层的元音和声调。</p><p>他砂李316-12 同一条有摘辣子、摘花、揪糍粑团和揪拧。Zhou #80 保持 <b>*tʰɤ³</b>，不能因北部记 ie 就改归 *e。</p><p>'+bn(by.get('G46'))+bn(by.get('G47'))+'</p></div><div class="info"><h2>折取义成立，折本要分开</h2><p>章母旨热切有拗折义。攀折花木可通向采摘，但借入时的声母仍须旁证。斯氏前古典及西汉栏均拟 *tat，早期塞音路径可以检验。常母常列切是断义，不能套全清送气判据。</p><p>坡脚第 478 页折本与第 701 页摘同为 tʰiɛ³⁵，树枝折了却用 kʰuɔ²¹。最有判别力的是同一人主动折下树枝与摘花是否同词。</p><p>'+bn(by.get('G59'))+bn(by.get('G60'))+'</p></div><div class="scroll"><table class="summary"><thead><tr><th>语保点</th><th>0787 摘</th><th>0785 折</th><th>2717 摘菜</th><th>2422 掰玉米</th></tr></thead><tbody>'+[
 ['龙山','tʰiɛ³⁵','kʰuɔ²¹','xa⁵⁵tsʰɤ⁵⁵tʰiɛ³⁵','a⁵⁵liɛ⁵⁵tɕʰiɛ²¹'],
 ['阳朝','tʰie³³','kʰɔ⁵³','xa⁵³tsʰə³³tʰie³³','ʑi³³mi³³kʰɔ³³'],
 ['碗米坡','tʰie¹³','kʰo³³','a⁵⁵tsʰɿ⁵⁵tʰie¹³','pau⁵⁵ku³³kʰo³³'],
 ['潭溪','tʰie⁵⁵','kʰa⁵⁵','a²¹ɕi²¹tʰie³³','pau³³ku³³kʰa⁵⁵']
 ].map(([p,...r])=>'<tr><th>'+p+'</th>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div><div class="info"><h3>同点的声母、韵母分别支持什么？</h3><p>他砂和坡脚的「摘」tʰiɛ³⁵ 都与「灭」miɛ³⁵ 同韵同调。「灭」与「折」旨热切同属仙三入，给折说提供了韵母旁证。但「灭」属明母，其本身又有吹火义的竞争来源。</p><p>他砂章母候选「枝」tɕʰiɛ⁵⁵、「酌」tsʰu²¹ 保留塞擦，比较 tʰiɛ³⁵ 要检验借入时尚为塞音或后来去塞擦化的条件。反过来，他砂青四入「壁」pʰi³⁵、「劈」pʰi²¹ 也不能直接为「摘」的 iɛ 提供同韵旁证。两组都还缺同部位的独立例。</p><p><b>另案</b>　他砂专摘玉米的 tɕʰiɛ²¹（李353-30）同时有塞擦声母和 iɛ，形式上值得另比「折」。坡脚掰玉米苞用 tɕʰiɛ²¹、掰玉米杆用 kʰuɔ²¹。不能把专门摘取和折断茎杆等同，也不能把两个动词当同根变调。</p><p>'+['G29','B09','B10','B06','G34'].map(k=>bn(by.get(k))).join('')+'</p></div><div class="info"><h3>当地汉语能区分两个本字吗？</h3><p>龙山 tsᴇ2、保靖和吉首 tsei2 都是摘、折同音。泸溪白沙摘 ti7、折 tɕi7，二者同为入声，声母有别。梁家潭摘 ti7，折本的折 tɕʰi1。白沙调号 7 对应 42，梁家潭调号 7 对应 41。今音可以帮助分字，不能倒推借入时的整套读法。</p><p>来源为 SiongDict v0.5-rc.11、《湖南泸溪（白沙）乡话音系》《湖南泸溪梁家潭乡话同音字汇》及上列各点语保题号。表内掰玉米为语境对照，仅取动词作比较。另参 <a href="https://ctext.org/dictionary.pl?char=摘&amp;if=gb" target="_blank" rel="noopener">《广韵》摘</a>、<a href="https://ctext.org/dictionary.pl?char=折&amp;if=gb" target="_blank" rel="noopener">《广韵》折</a>、<a href="https://dict.revised.moe.edu.tw/dictView.jsp?ID=23654" target="_blank" rel="noopener">教育部《重编国语辞典》攀折</a>。</p></div>'
}
// Common-root evidence is independent of chronological bounds.
const deepRows=DEEP_DATA.rows, deepChartRows=deepRows.filter(r=>r.primaryLayer!=='excluded'), deepLabels={A:'高',B:'中',C:'低',X:'未合根'};
const deepLinked=u=>deepRows.filter(r=>r.cards.includes(u.id));

let deepGrade='',deepQ='',deepScope='',deepAge='',deepFrom='',deepTo='',deepPeriod='',deepSort='grade',deepShown=[];
const deepRank={A:0,B:1,C:2,X:3};
const relCode=(r,han)=>r.grade==='X'?'X':({high:'A',mid:'B',low:'C'})[r.relationshipByHan?.[han]||r.relationshipGrade]||'C';
const relCodes=r=>r.grade==='X'?['X']:uniq([relCode(r),...Object.keys(r.relationshipByHan||{}).map(h=>relCode(r,h))]);
const relRationale=(r,han)=>han?(r.relationshipRationaleByHan?.[han]||r.relationshipRationale||''):(r.relationshipRationaleByHan?Object.entries(r.relationshipRationaleByHan).map(([h,v])=>h+'：'+v).join(' ／ '):r.relationshipRationale||'');
const relText=r=>r.relationshipByHan?Object.keys(r.relationshipByHan).map(h=>h+' '+deepLabels[relCode(r,h)]).join(' ／ '):deepLabels[relCode(r)];
// Position records are independent of the etymology grade: an uncertain reading
// never moves a comparison into a certain ancient sound-law cell.
const ocMeta=typeof DEEP_OC!=='undefined'?DEEP_OC:{positions:{},rhymeOrder:[],phoneticOrder:[]};
const ocMap=ocMeta.positions,ocTradMap=ocMeta.traditionalPositions||{};
const ocPositions=r=>(deepRimeMode==='traditional'?ocTradMap:ocMap)[r.key]||[];
const allOcPositions=r=>[...(ocTradMap[r.key]||[]),...(ocMap[r.key]||[])];
const specificDateHans=r=>uniq(evidenceFor(r).filter(v=>v.han&&['applied','default'].includes(v.status)).map(v=>v.han));
const dateHans=r=>uniq([...specificDateHans(r),...allOcPositions(r).map(p=>p.han).filter(Boolean)]);
const deepAgeText=r=>specificDateHans(r).length?dateHans(r).map(h=>h+' '+ageLabel(r,h)).join(' ／ '):ageLabel(r);
function deepDateMatch(r,han){
 const test=h=>(!deepAge||ageMatches(r,deepAge,h))&&endsMatch(r,deepFrom,deepTo,h)&&periodMatch(r,deepPeriod,h);
 return han?test(han):specificDateHans(r).length?dateHans(r).some(test):test(undefined);
}
const ocPositionText=r=>allOcPositions(r).map(p=>[p.han,p.oc,p.system,p.initial,p.traditional,p.rime].filter(Boolean).join(' · ')).join(' ／ ');
let deepMode='grid',deepRimeMode='traditional',deepColOrder='place';
const ocGroupOrder=['唇音','舌尖塞鼻音','舌尖塞音','齿龈擦塞擦音','舌尖塞擦擦音','舌冠音','流音','边音','鼻音','舌根音','小舌音','喉音','滑音','响音','其他','待定位'];
const ocBaseOrder=['p','pʰ','b','m','m̥','t','tʰ','d','n','n̥','ts','tsʰ','dz','s','z','l','l̥','r','r̥','j','w','k','kʰ','g','ŋ','ŋ̊','q','qʰ','ɢ','ɦ','ʔ','h','x'];
const ocVoiceOrder=['清不送气','清送气','浊阻音','清响音','浊响音','待定'];
function ocVoice(p){
 const b=p.base||p.initial||'';
 if(!b||b==='待定位'||b==='未定'||b==='?')return '待定';
 if(/[̥̊]/u.test(b))return '清响音';
 if(/[ʰ]/.test(b))return '清送气';
 if(/^[bdgzɢɣɦʒ]/u.test(b)||b==='dz')return '浊阻音';
 if(/^[mnlrŋɲjwɹ]/u.test(b))return '浊响音';
 return /^[ptksqʔhx]/u.test(b)?'清不送气':'待定'
}
function ocAxisLabel(p){return deepColOrder==='voice'?ocVoice(p):deepColOrder==='single'?(p.initial||'待定位'):(p.group||'待定位')}
function ocRimeLabel(p){return deepRimeMode==='phonetic'?(p.rime||'待定位'):(p.traditional||'韵部未定')}
function deepPositionPara(r){
 let ps=allOcPositions(r);
 if(!ps.length)return '<small>上古韵图位置未核；保留原比较记录。</small>';
 return '<div class="oc-pos-list">'+ps.map(p=>'<div><b>'+esc(p.han||r.han)+'</b>　'+esc(p.oc||'未定')+'　<small>'+esc([p.system,p.initial||'声母待定',p.traditional||'',p.rime||'韵型待定'].filter(Boolean).join(' · '))+'</small>'+((p.source||p.tradSource)?'<p class="muted">'+esc([p.source,p.tradSource].filter(Boolean).join(' ／ '))+'</p>':'')+((p.note||p.tradNote)?'<p>'+esc([p.note,p.tradNote].filter(Boolean).join('；'))+'</p>':'')+'</div>').join('')+'</div>'
}
function deepCard(r,position){
 let p=ocPositions(r)[position], ps=ocPositions(r);
 const h=esc(p?.han||r.han)+'　'+deepBadge(r,p?.han);
 const html='<section><h3> '+esc(r.gloss)+'</h3><p class="deep-form">'+esc(r.form)+'</p>'+sourceReadings(r)+para('索引',r.id)+para(r.grade==='X'?'三向比较状态':'关系置信度',p?deepLabels[relCode(r,p.han)]:relText(r))+para('关系判断',relRationale(r,p?.han))+''+(r.cards.length?'<div>'+r.cards.map(k=>bn(by.get(k))).join('')+'</div>':'')+'</section>'+proposalSection(r,p?.han)+rangeBlock(r,p?.han)+'<section><h3>上古汉语</h3>'+para('比较拟音',r.oc)+deepPositionPara(r)+para('中古读法备查',r.mc)+'</section><section><h3>藏缅同根比较</h3>'+para('词根与反映',r.tb)+para('判断',r.why)+'</section>'+(r.att?'<section><h3>南北方言实录／原始索引</h3><p>'+esc(r.att)+'</p></section>':'')+'<section><h3>出处</h3><p>'+esc(r.src)+'</p>'+deepLinks(r)+'</section>';
 return [h,r.key+' · '+r.id+(p?' · '+ocRimeLabel(p):''),html]
}
function deepMatrix(ds){
 // A row with alternative genuine readings may occupy multiple cells; count roots/records separately.
 let positions=[],unplaced=[];
 for(const r of ds){
   const ps=ocPositions(r).filter(p=>p.rime&&p.initial&&(deepRimeMode==='phonetic'?p.status==='verified':['matched','late'].includes(p.status))&&!p.skipPlot&&(!deepGrade||relCode(r,p.han)===deepGrade)&&deepDateMatch(r,p.han));
   if(!ps.length){unplaced.push(r);continue}
   ps.forEach(p=>positions.push({r,p,j:ocPositions(r).indexOf(p),c:ocAxisLabel(p),y:ocRimeLabel(p)}));
 }
 let cols=uniq(positions.map(v=>v.c)),ys=uniq(positions.map(v=>v.y));
 const rank=(s,order)=>{let n=order.indexOf(s);return n<0?order.length:n};
 const order=deepColOrder==='voice'?ocVoiceOrder:deepColOrder==='single'?ocBaseOrder:ocGroupOrder;
 cols.sort((a,b)=>rank(a,order)-rank(b,order)||a.localeCompare(b,'zh'));
 const rorder=deepRimeMode==='traditional'?(ocMeta.rhymeOrder||[]):(ocMeta.phoneticOrder||[]);
 ys.sort((a,b)=>{const an=a.includes('未定')||a.includes('待定位'),bn=b.includes('未定')||b.includes('待定位');return an-bn||rank(a,rorder)-rank(b,rorder)||a.localeCompare(b,'zh',{numeric:true})});
 const hasUnknown=ys.some(y=>y.includes('未定')||y.includes('待定位'));
 const cell=(v)=>'<button type="button" class="oc-cell dg-'+relCode(v.r,v.p.han)+'" data-deep="'+esc(v.r.key)+'" data-pos="'+v.j+'" aria-label="'+esc((v.p.han||v.r.han)+' '+v.r.gloss+' '+v.p.oc+' 关系置信度'+deepLabels[relCode(v.r,v.p.han)])+'"><span class="oc-cell-head"><b>'+esc(v.p.han||v.r.han)+'</b>'+deepBadge(v.r,v.p.han)+'</span><span class="oc-pron">'+esc(v.p.oc||'未定位')+'</span><span class="oc-tj">'+esc(v.r.form.split(/[；;]/)[0])+'</span><span class="oc-meaning">'+esc(v.r.gloss)+'</span><small class="'+ageClass(v.r,v.p.han)+'">'+shortAge(v.r,v.p.han)+'</small>'+(v.p.status&&v.p.status!=='verified'&&v.p.status!=='matched'?'<small class="oc-uncertain">'+esc(({citation:'文献拟音',tentative:'待核拟位',late:'后起字/义追拟',reference:'读法参考',ambiguous:'异读待择'})[v.p.status]||v.p.status)+'</small>':'')+'</button>';
 let html='<div class="oc-notes"><small>'+positions.length+' 个字音定位 · '+new Set(positions.map(v=>v.r.key)).size+' 条比较进入韵图'+(unplaced.length?' · '+unplaced.length+' 条另列':'')+'。多读或多字方案可占多个格；比较条目按原编号去重。</small></div>';
 if(positions.length)html+='<div class="scroll oc-matrix-scroll"><table class="oc-matrix"><thead><tr><th class="oc-sticky">'+(deepRimeMode==='phonetic'?'B–S 韵型':'郑张韵部')+'<small>声母</small></th>'+cols.map(c=>'<th scope="col">'+esc(c)+'<small>'+esc(uniq(positions.filter(v=>v.c===c).map(v=>v.p.base||v.p.initial||'?')).join(' · '))+'</small></th>').join('')+'</tr></thead><tbody>'+ys.map(y=>'<tr><th scope="row" class="oc-sticky">'+esc(y)+'<small>'+new Set(positions.filter(v=>v.y===y).map(v=>v.r.key)).size+' 条</small></th>'+cols.map(c=>{let pool=positions.filter(v=>v.y===y&&v.c===c);return '<td class="oc-grid-cell'+(pool.length?' filled':'')+'">'+(pool.length?pool.map(cell).join(''):'<span class="oc-dash">—</span>')+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>';
 if(unplaced.length)html+='<h3>待核位置 · '+unplaced.length+' 条</h3><div class="oc-unplaced">'+unplaced.map(r=>'<button class="item" data-deep="'+esc(r.key)+'"><b>'+esc(r.han)+'</b>　'+deepBadge(r)+'　<small>'+shortAge(r)+'</small><p>'+esc(r.form)+'</p><small>'+esc(r.gloss+' · '+r.oc)+'</small></button>').join('')+'</div>';
 return html
}

function deepLinks(r){return r.refs.map(([label,url])=>'<a class="deep-ref" target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(label)+'</a>').join(' ')}
function deepBadge(r,han){const pill=(h,prefix='')=>'<span class="deep-grade dg-'+relCode(r,h)+'">'+esc(prefix)+deepLabels[relCode(r,h)]+'</span>';return !han&&r.relationshipByHan?Object.keys(r.relationshipByHan).map(h=>pill(h,h+' ')).join(' '):pill(han)}
function deepDetail(u){
 let ds=deepLinked(u);if(!ds.length)return '';
 return '<section class="deep-related"><h3>共同词族复核</h3><small>高、中、低只比较汉土词源关系；三向音证是判断材料。'+(u.out?'原卡已排除；三向关系若有独立证据仍可单独比较。':'不以继承／借入标签归类；年代仅由已核限制收窄。')+'</small>'+ds.map(r=>'<article>'+deepBadge(r)+' <b>'+esc(r.han)+' · '+esc(r.form)+'</b>'+para('上古汉语',r.oc)+para('藏缅',r.tb)+para('关系判断',relRationale(r))+para('词族证据',r.why)+para('年代范围',deepAgeText(r))+para('文献',r.src)+deepLinks(r)+'</article>').join('')+(ds.some(r=>deepChartRows.includes(r))?'<button data-cmd="deepFind|'+u.id+'" class="thin">转入上古韵图对读</button>':'')+'</section>'
}
function deepSearchNorm(s){
 return normalized(s).replaceAll('虱','蝨').replaceAll('梦','夢').replaceAll('织','織').replaceAll('鱼','魚').replaceAll('灭','滅').replaceAll('膚','肤').replaceAll('鹵','卤').replaceAll('銀','银').replaceAll('發','发').replaceAll('隻','只').replaceAll('節','节').replaceAll('過','过')
}
function deepFilter(){
 const q=deepSearchNorm(deepQ.trim());
 let ds=deepChartRows.filter(r=>(deepGrade?relCodes(r).includes(deepGrade):r.grade!=='X')&&
 deepDateMatch(r)&&(!deepScope||(deepScope==='pbz'?r.root.startsWith('#'):deepScope==='pnt'?r.root.startsWith('NT'):deepScope==='linked'?r.cards.length:deepScope==='unlinked'?!r.cards.length:true))&&
 (!q||phoneticMatch(deepSearchNorm([r.id,r.key,r.root,r.han,r.form,r.att,ipaSourceText(r),r.gloss,r.oc,r.tb,r.mc,r.src,r.why,relRationale(r),r.cards.join(' '),ocPositionText(r),ageLabel(r),ageRules(r)].join('|')),[r.form,r.att,ipaSourceText(r),r.oc,r.tb].join('|'),q)));
 if(deepSort==='grade')ds=ds.sort((a,b)=>deepRank[relCode(a)]-deepRank[relCode(b)]);
 if(deepSort==='mc')ds=ds.sort((a,b)=>(I.indexOf(a.initial||'_')<0?99:I.indexOf(a.initial||'_'))-(I.indexOf(b.initial||'_')<0?99:I.indexOf(b.initial||'_'))||(S.indexOf(a.she||'_')<0?99:S.indexOf(a.she||'_'))-(S.indexOf(b.she||'_')<0?99:S.indexOf(b.she||'_'))||deepRank[relCode(a)]-deepRank[relCode(b)]);
 if(deepSort==='root')ds=ds.sort((a,b)=>a.root.localeCompare(b.root,'zh',{numeric:true})||deepRank[relCode(a)]-deepRank[relCode(b)]);
 return ds
}
function renderDeepResults(){
 const ds=deepShown=deepFilter();renderSearchPreview(deepQ,ds);
 $('deepStats').textContent=ds.length+' 条比较 · '+new Set(ds.map(r=>r.root)).size+' 个目标索引'+(deepGrade==='X'?'（未确认共同词根）':'（不同方案同根不另计）');
 $('count').textContent=new Set(ds.map(r=>r.root)).size+' 个词根 · '+ds.length+' 条比较';
 $('apply').textContent='查看结果 · '+ds.length+' 条';
 $('fCount').textContent=[deepGrade,deepAge,deepScope,deepPeriod,deepFrom,deepTo].filter(Boolean).length||'';
 $('saveTable').hidden=!ds.length;
 if(!ds.length){$('deepResults').innerHTML='<div class="blank">没有符合当前条件的记录。试试切换等级或搜索其他读法。</div>';return}
 if(deepMode==='grid'&&deepGrade!=='X'){$('deepResults').innerHTML=deepMatrix(ds);return}
 $('deepResults').innerHTML='<div class="deep-scroll"><table class="deep-table"><thead><tr><th>词根 · 土家语</th><th>汉字及古音</th><th>藏缅同根证据</th><th>关系置信度</th><th>最早／最晚</th><th>判断与来源</th></tr></thead><tbody>'+ds.map(r=>'<tr><td><div class="deep-root">'+esc(r.id)+'</div><b>'+esc(r.gloss)+'</b><p class="deep-form">'+esc(r.form)+'</p>'+(r.att?'<details><summary>原始南北音证／实录</summary><p>'+esc(r.att)+'</p></details>':'')+(r.cards.length?'<div class="deep-cardlinks">'+r.cards.map(k=>bn(by.get(k))).join('')+'</div>':'')+'</td><td><div class="deep-word">'+esc(r.han)+'</div><p>'+esc(r.oc)+'</p><small title="中古定位仅作索引，不能代替上古声韵比较">'+esc(r.mc)+(r.position!==r.mc?' · '+esc(r.position):'')+'</small><details><summary>上古韵图位置</summary>'+deepPositionPara(r)+'</details></td><td><p>'+esc(r.tb)+'</p></td><td>'+deepBadge(r)+'</td><td><button class="'+ageClass(r)+'" data-deep="'+esc(r.key)+'">'+esc(deepAgeText(r))+'</button><small>'+esc(ageRules(r)||'未断代')+'</small></td><td>'+para('关系判断',relRationale(r))+'<p>'+esc(r.why)+'</p><details><summary>文献与词源编号</summary><p>'+esc(r.src)+'</p><div>'+deepLinks(r)+'</div></details></td></tr>').join('')+'</tbody></table></div>'
}
function deepView(){
 const n=g=>deepChartRows.filter(r=>g?relCodes(r).includes(g):r.grade!=='X').length,rootcount=new Set(deepChartRows.filter(r=>r.grade!=='X').map(r=>r.root)).size;
 return '<section class="info deep-intro"><h3>深层共同词根 · 汉语 × 贝锦语 × 其他藏缅语</h3><p>从已提出的土家语—藏缅比较反查汉语同族词，而不是以中古字音筛借词。允许祖层鼻尾、塞尾与复声母。高、中、低沿用主图同一标准：只判断汉字与土家词是否有真实历史关系，不判断传播路径。本页列有独立证据的三向词族比较，包含过去保留在主图中的共同词族支持；不设继承／汉借主归类。同一词的年代范围以已核音变为优先，两端不足则按既定补齐规则估计。</p><div class="deep-totals">'+[['', '候选比较',n('')],['A','高',n('A')],['B','中',n('B')],['C','低',n('C')],['X','未合根',n('X')]].map(([g,l,num])=>'<button data-cmd="deepGrade|'+g+'" aria-pressed="'+(deepGrade===g)+'" class="'+(deepGrade===g?'on':'')+'"><b>'+num+'</b><small>'+l+'</small></button>').join('')+'</div><p class="muted">候选 '+rootcount+' 个目标索引；同一祖词不同汉字方案不重复算祖词；具体字方案置信度不一致时可进入不同等级筛选，未合根另列。待定整词与单支实录不提升为 PBz。</p><details><summary>分级、来源与边界</summary><p><b>高：</b>关系有可靠的语义、实际词形和成组音韵证据；可来自传承、借入或不明路径。<b>中：</b>关系可辩护，但有需要独立检验的声韵或义项问题。<b>低：</b>存在实质音义不合、切分不明或更强的不同根方案，可能是假同源。<b>未合根：</b>三方未确认同一词根，不参加正向图统计；不代表已否定汉土两方关系。</p><p>本轮交叉检索 <a href="https://github.com/larc-iu/stedt" target="_blank" rel="noopener">STEDT</a> 含汉字的 714 份词源注释，并与 <a href="https://github.com/lexibank/sagartst/blob/master/cldf/forms.csv" target="_blank" rel="noopener">Sagart 等（2019）同源编码</a> 中与其他语支同组的 126 个上古汉语条目对照；以 PBz/PNT 拟音、既有比较表（Bizic-v14、High-vowel-selected）及原站审查为入口。进一步将 STEDT 四套土家方言词表的词源编号与上述注释直接联结，原始交集有 96 个词源组、318 条带词形的反映。该交集并不是独立同源词计数，含复合词、重录、可疑合并及可能的借词，仅采用有可追溯目标词素的比较。数据库分组是检索证据，不等于已建立每项音变。保留语义漂移假说，不将不同语言的个别形式拼成规律。各比较来源、目标节和疑点随行。</p><p>明确近代借词不纳入。疑近代路径保留且另标，本族“十”与晚近 sɿ 型读法严格分开。全清送气、阳声脱鼻作为本站近古／近代的分界证据，范围另判。</p></details></section>'+
 '<div class="oc-toolbar">'+button('上古韵图','deepMode|grid',deepMode==='grid'&&deepGrade!=='X')+button('逐条对读','deepMode|list',deepMode==='list'||deepGrade==='X')+(deepMode==='grid'&&deepGrade!=='X'?'<span class="oc-sep"></span>'+button('郑张韵部','deepRime|traditional',deepRimeMode==='traditional')+button('B–S 拟音韵型','deepRime|phonetic',deepRimeMode==='phonetic')+'<span class="oc-sep"></span>'+button('按部位','deepOrder|place',deepColOrder==='place')+button('按清浊','deepOrder|voice',deepColOrder==='voice')+button('逐声母','deepOrder|single',deepColOrder==='single'):'')+'</div>'+ (deepMode==='grid'&&deepGrade!=='X'?'<p class="oc-explain muted">默认图使用郑张韵部及声母；缺乏汉语内部证据的特殊提案可逐字改用其他经核拟音，例如七（质部不变）。郑张拟音不直接用作断代依据；B–S 图仅定位核实过的 Baxter–Sagart 2015 表内拟音；未收或存疑的其他体系拟音另列，不混入该图。按部位或清浊归组只为排列，卡内保留完整复声母、前缀、咽化与后缀，不预设它们的演化。后起字的追拟另标，异读未定者另列；点击字卡看两套读法及三向证据。郑张拟音来自 <a href="https://github.com/Hulenkius/RIME_OC_collections/blob/main/OC_zhengzhang.dict.yaml" target="_blank" rel="noopener">韵典网转录词表</a>，按《上古音系》p.168 分部；<a href="https://ocbaxtersagart.lsait.lsa.umich.edu/" target="_blank" rel="noopener">Baxter–Sagart 2015</a>。</p>':'')+'<div class="deep-controls"><select aria-label="按材料范围筛选" id="deepScope">'+Object.entries({'':'全部材料',pbz:'PBz 索引',pnt:'北部 PNT 索引',linked:'原图有词卡',unlinked:'独立新增词根'}).map(([k,v])=>'<option value="'+k+'"'+(k===deepScope?' selected':'')+'>'+v+'</option>').join('')+'</select><select id="deepAge" aria-label="年代范围筛选">'+Object.entries({'':'全部年代',...ageFilters}).map(([k,v])=>'<option value="'+k+'"'+(k===deepAge?' selected':'')+'>'+v+'</option>').join('')+'</select><select id="deepPeriod" aria-label="所涉时期">'+dateOpts('时期 · 全部',deepPeriod)+'</select><select id="deepFrom" aria-label="最早年代">'+dateOpts('最早 · 全部',deepFrom)+'</select><select id="deepTo" aria-label="最晚年代">'+dateOpts('最晚 · 全部',deepTo)+'</select><select id="deepSort" '+(deepMode==='grid'&&deepGrade!=='X'?'hidden':'')+' aria-label="排序">'+Object.entries({grade:'按置信度',root:'按词根索引',mc:'按中古声母、韵摄'}).map(([k,v])=>'<option value="'+k+'"'+(k===deepSort?' selected':'')+'>'+v+'</option>').join('')+'</select>'+button('导出当前三向表 CSV','deepCsv')+'<span id="deepStats" class="muted" aria-live="polite"></span></div><div id="deepResults"></div>'
}
function deepCsv(){
 let xs=[['比较号','原始索引','土家形式','词义','汉字','上古音','上古声母/韵部/拟音韵型','中古音','藏缅同源','关系置信度','关系判断','最早阶段','最晚阶段','年代范围','适用规则','断代依据','判断','南北方言实录','土家形式原记','南北实录原记','参考','原图卡','网址'],...deepShown.map(r=>[r.key,r.id,r.form,r.gloss,r.han,r.oc,ocPositionText(r),r.mc,r.tb,relText(r),relRationale(r),stages[age(r).lo],stages[age(r).hi],deepAgeText(r),ageRules(r),ageNotes(r),r.why,r.att,r.sourceIPA?.form||r.form,r.sourceIPA?.att||r.att,r.src,r.cards.join(' '),r.refs.map(v=>v[1]).join(' ')])];
 let c='\ufeff'+xs.map(row=>row.map(s=>'"'+String(s??'').replaceAll('"','""').replace(/^[=+@-]/,"'$&")+'"').join(',')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv;charset=utf-8'}));a.download='贝锦语-三向深层同源-'+(deepGrade?deepLabels[deepGrade]:'候选')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

let chronSelection='ALL',chronStatus='',chronQuery='',chronScope='',chronFrom='',chronTo='',chronPeriod='';
const auditStates={applied:'采用',default:'按规则补齐',linked:'沿用同项',pending:'不收窄',control:'对照',excluded:'排除',overview:'逐词总区间'};
const auditObject=r=>r.scope==='deep'?deepRows.find(x=>x.key===r.id):by.get(r.id);
function auditInfo(r){
 const u=auditObject(r);if(r.scope==='deep')return {u,han:r.han||u.han,form:u.form,meaning:u.gloss,ancient:u.oc+' → '+u.mc,local:Z[u.han]||Z[u.han.replaceAll('織','织')]||'',loc:u.att,grade:relText(u),relationship:relRationale(u),group:u.root};
 return {u,han:u.z,form:u.ipa,meaning:u.word,ancient:[u.gy,u.cut].join(' · '),local:Z[u.z]||Z[u.h]||'',loc:[u.n,u.s].filter(s=>s&&s!=='—').join(' ／ '),grade:u.out?'排除':levels[u.level],relationship:u.relationshipRationale||'',group:u.group};
}
const chronAll=()=>[...live.map(u=>({id:u.id,scope:'main',rule:'ALL',status:'overview'})),...deepChartRows.filter(r=>r.grade!=='X').map(u=>({id:u.key,scope:'deep',rule:'ALL',status:'overview'}))];
function filteredChron(){
 const data=chronSelection==='ALL'?chronAll():CHRON_DATA.rows.filter(r=>r.rule===chronSelection);
 return data.filter(r=>{
 const u=auditObject(r);if(!u||chronScope&&r.scope!==chronScope||!endsMatch(u,chronFrom,chronTo,r.han)||!periodMatch(u,chronPeriod,r.han))return false;
 if(chronStatus&&(chronSelection==='ALL'?!ageMatches(u,chronStatus):r.status!==chronStatus))return false;
 return !chronQuery||normalized([r.id,r.note,r.klass,ageLabel(u),ageRules(u),...Object.values(auditInfo(r)).slice(1)].join('|')).includes(normalized(chronQuery))
 });
}
function renderChronAudit(){
 const el=$('chronAudit');if(!el)return;
 const rule=ruleBy.get(chronSelection),all=chronAll();
 const n=(id,state)=>CHRON_DATA.rows.filter(r=>r.rule===id&&r.status===state).length;
 const ct=all.map(r=>age(auditObject(r))), lower=ct.filter(a=>a.actualLower).length,upper=ct.filter(a=>a.actualUpper).length,both=ct.filter(a=>a.completed).length,dated=ct.filter(a=>a.dated).length;
 const bound=rule?(rule.bound[0]!=null?'最早 '+stages[rule.bound[0]]:rule.bound[1]!=null?'最晚 '+stages[rule.bound[1]]:'逐项检验'):'范围交集';
 const choices=chronSelection==='ALL'?{'':'全部范围',...ageFilters}:{'':'全部审查状态',...auditStates};
 el.innerHTML='<div class="chron-summary"><div><b>'+all.length+'</b><small>逐词审查（主图 '+live.length+'／上古图 '+(all.length-live.length)+'）</small></div><div><b>'+dated+'</b><small>有音变界</small></div><div><b>'+lower+'</b><small>有最早音变界</small></div><div><b>'+upper+'</b><small>有最晚音变界</small></div><div><b>'+both+'</b><small>两端已给定</small></div></div><div class="chron-rules"><button class="chron-rule'+(!rule?' chosen':'')+'" data-rule="ALL" aria-pressed="'+(!rule)+'"><small>总览 · 双边</small><b>全部比较的年代范围</b><span>'+all.length+' 条 · '+dated+' 有音变界</span></button>'+CHRON_DATA.rules.map(r=>{
  const label=r.bound[0]!=null?'最早 '+stages[r.bound[0]]:r.bound[1]!=null?'最晚 '+stages[r.bound[1]]:'逐项检验';
  return '<button class="chron-rule'+(r.id===chronSelection?' chosen':'')+'" data-rule="'+r.id+'" aria-pressed="'+(r.id===chronSelection)+'"><small>'+r.id+' · '+label+'</small><b>'+esc(r.name)+'</b><span>'+(n(r.id,'applied')+n(r.id,'default'))+' 项采用／补齐 · '+n(r.id,'pending')+' 未收窄</span></button>'
 }).join('')+'</div>'+(rule?'<section class="chron-expl"><h3>'+esc(rule.id+' · '+rule.name)+'</h3><p><b>条件性时间界：</b> '+esc(bound)+'。'+esc(rule.scope)+'</p><p>'+esc(rule.test)+'</p><div>'+rule.sources.map(([t,url])=>url?'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(t)+'</a>':'<small>'+esc(t)+'</small>').join(' · ')+'</div></section>':'<section class="chron-expl"><p>每条候选均检查了声母、清浊与送气、唇齿音、鼻尾、韵母和其他历时信息，并以所列汉字／词根方案为条件计算范围。无音变界时，最早依是否保留藏缅候选在固有／上古中取值，最晚依官话音是否可合在近古／近代中取值。元音高度仅能在可靠证明旧音保留时给最晚界，不能给最早界；不把一次现代近形等同于历史创新。</p><p>最早取所有有效下限中的最晚者；最晚取有效上限中的最早者。若两者矛盾，列出冲突以供复核。</p></section>')+
 '<div class="chron-ctrl"><select id="chronScope" aria-label="材料范围">'+Object.entries({'':'两图全部',main:'候选韵图',deep:'上古韵图'}).map(([k,v])=>'<option value="'+k+'"'+(chronScope===k?' selected':'')+'>'+v+'</option>').join('')+'</select><select id="chronStatus" aria-label="审查状态">'+Object.entries(choices).filter(([k])=>k!=='overview').map(([k,v])=>'<option value="'+k+'"'+(k===chronStatus?' selected':'')+'>'+v+'</option>').join('')+'</select><select id="chronPeriod" aria-label="所涉时期">'+dateOpts('时期 · 全部',chronPeriod)+'</select><select id="chronFrom" aria-label="最早界">'+dateOpts('最早 · 全部',chronFrom)+'</select><select id="chronTo" aria-label="最晚界">'+dateOpts('最晚 · 全部',chronTo)+'</select><input id="chronQ" placeholder="搜字、土家形式、读音或词号" value="'+esc(chronQuery)+'" aria-label="断代矩阵搜索"><button data-cmd="chronCsv">导出当前审查 CSV</button></div><div id="chronTable"></div>';
 for(const b of el.querySelectorAll('button[data-rule]'))b.onclick=()=>{chronSelection=b.dataset.rule;chronStatus='';renderChronAudit()};
 $('chronStatus').onchange=()=>{chronStatus=$('chronStatus').value;renderChronTable()};
 $('chronScope').onchange=()=>{chronScope=$('chronScope').value;renderChronTable()};
 $('chronPeriod').onchange=()=>{chronPeriod=$('chronPeriod').value;renderChronTable()};$('chronFrom').onchange=()=>{chronFrom=$('chronFrom').value;renderChronTable()};$('chronTo').onchange=()=>{chronTo=$('chronTo').value;renderChronTable()};
 $('chronQ').oninput=()=>{chronQuery=$('chronQ').value;renderChronTable()};
 renderChronTable();
}
function renderChronTable(){
 const ds=filteredChron(),all=chronSelection==='ALL';
 $('chronTable').innerHTML='<p class="muted">'+ds.length+' 条记录 · '+new Set(ds.map(r=>r.scope+':'+auditInfo(r).group)).size+' 个词组/目标根</p><div class="scroll chron-scroll"><table class="chron-table"><thead><tr><th>汉字 · 目标词</th><th>上古／中古与类别</th>'+(all?'<th>最早</th><th>最晚</th><th>采用的音变／补齐依据</th>':'<th>土家语实录</th><th>附近汉语读法</th><th>审查与限制</th>')+'</tr></thead><tbody>'+ds.map(r=>{
 const o=auditInfo(r),u=o.u,b=r.scope==='deep'?'data-deep="'+u.key+'"':'data-id="'+u.id+'"',a=age(u,r.han),review=evidenceFor(u).filter(x=>x.full&&!['applied','default'].includes(x.status));
 const lead='<tr><td><button '+b+'><b>'+esc(o.han)+'</b>　'+esc(o.form)+'</button><p>'+esc(o.meaning)+'</p><small>'+esc(r.id+' · '+o.grade)+'</small>'+para('关系判断',o.relationship)+'</td><td>'+esc(o.ancient)+'<p class="muted">'+esc(r.klass||'')+'</p></td>';
 return lead+(all?'<td class="'+(a.lower?'age-bounded':'age-open')+'">'+stages[a.lo]+(!a.actualLower?'<small> · 补齐</small>':'')+'</td><td class="'+(a.upper?'age-bounded':'age-open')+'">'+stages[a.hi]+(!a.actualUpper?'<small> · 补齐</small>':'')+'</td><td>'+(a.conflict?'<b>范围冲突</b>':a.applied.length?a.applied.map(x=>'<p><b>'+esc(x.rule+' '+dateText(x))+'</b>　'+esc(x.note)+'</p>').join(''):'<b>未收窄</b>')+(review.length?'<details><summary>逐项审查 · '+review.length+'</summary>'+review.map(x=>'<p><b>'+esc(x.reviewType||x.rule)+'</b>　'+esc(x.note)+'</p>').join('')+'</details>':'')+'</td>':'<td>'+esc(o.loc||o.form)+'</td><td>'+esc(o.local||'当地字音未录；不作排除证据')+'</td><td><small class="audit-state '+r.status+'">'+auditStates[r.status]+'</small>　'+(r.status==='applied'||r.status==='linked'||r.status==='default'?'<b>'+esc(dateText(r)+' · 合计 '+ageLabel(u))+'</b>':'')+'<p>'+esc(r.note)+'</p></td>')+'</tr>'
 }).join('')+'</tbody></table></div>';
}
function chronCsv(){
 const cols=['规则','审查状态','类型','编号','词组','汉字','土家形式','义项','上古中古','土家南北实录','当地汉语','关系置信度','关系判断','最早阶段','最晚阶段','年代范围','实际采用判据','审查说明'];
 const data=[cols,...filteredChron().map(r=>{const o=auditInfo(r),a=age(o.u,r.han);return [r.rule,auditStates[r.status],r.scope,r.id,o.group,o.han,o.form,o.meaning,o.ancient,o.loc,o.local,o.grade,o.relationship,stages[a.lo],stages[a.hi],r.scope==='deep'&&!r.han?deepAgeText(o.u):ageLabel(o.u,r.han),ageNotes(o.u,r.han),r.rule==='ALL'?evidenceFor(o.u).filter(x=>x.full).map(x=>(x.reviewType||x.rule)+': '+x.note).join(' ／ '):r.note]})].map(row=>row.map(s=>'"'+String(s??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+data],{type:'text/csv;charset=utf-8'}));a.download='贝锦语-断代矩阵-'+chronSelection+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

// One cross-chart audit list; include suspected recent items, preserving their chronological flag.
let relScope='',relGrade='',relQuery='',relReviewShown=[];
function allRelRows(){
 return [...live.map(u=>({scope:'main',u,id:u.id,han:u.z,form:u.ipa,gloss:u.word,ancient:[u.gy,u.cut].filter(Boolean).join(' · '),att:[u.n,u.s].filter(x=>x&&x!=='—').join(' ／ '),tb:[u.take?'备选：'+u.take:'',u.drop?'排除：'+u.drop:''].filter(Boolean).join(' ／ '),src:u.src,grades:[u.relationshipGrade],primary:u.relationshipGrade,rationale:u.relationshipRationale||''})),
 ...deepChartRows.filter(r=>r.grade!=='X').map(u=>({scope:'deep',u,id:u.key,han:u.han,form:u.form,gloss:u.gloss,ancient:[u.oc,u.mc].filter(Boolean).join(' · '),att:u.att,tb:u.tb,src:u.src,grades:relCodes(u).map(x=>({A:'high',B:'mid',C:'low'})[x]),primary:u.relationshipGrade,rationale:relRationale(u)}))];
}
function filteredRelRows(){
 const q=deepSearchNorm(relQuery.trim());
 return allRelRows().filter(r=>(!relScope||r.scope===relScope)&&(!relGrade||r.grades.includes(relGrade))&&(!q||phoneticMatch(deepSearchNorm([r.id,r.han,r.form,r.gloss,r.ancient,r.att,r.tb,r.rationale,r.src,r.u.root,r.u.group,ipaSourceText(r.u)].join('|')),[r.form,r.att,r.u.aliases,ipaSourceText(r.u)].join('|'),q)))
 .sort((a,b)=>(['high','mid','low'].indexOf(a.primary)-['high','mid','low'].indexOf(b.primary))||a.id.localeCompare(b.id,'en',{numeric:true}));
}
function renderRelAudit(){
 const e=$('relationshipAudit');if(!e)return;
 const all=allRelRows();
 e.innerHTML='<h3>逐条关系审查</h3><p>主图 '+live.length+' 条，上古图 '+(all.length-live.length)+' 条；同一词可能在两图重复出现。这里包含疑近代候选，按关系等级筛选，不按借入途径筛选。并列字的分级不同可同时命中不同等级。</p>'+
 '<div class="rel-ctrl"><select id="relScope" aria-label="关系审查范围"><option value="">两图全部</option><option value="main">候选韵图</option><option value="deep">上古韵图</option></select><select id="relGrade" aria-label="关系置信度"><option value="">全部等级</option>'+Object.entries(levels).map(([k,v])=>'<option value="'+k+'">'+v+'置信</option>').join('')+'</select><input type="search" id="relQuery" aria-label="逐条关系审查搜索" placeholder="搜字、土家语音、词义、依据或编号"><button data-cmd="relCsv">导出当前审查 CSV</button><span id="relStats" class="muted" aria-live="polite"></span></div><div id="relTable"></div>';
 $('relScope').value=relScope;$('relGrade').value=relGrade;$('relQuery').value=relQuery;
 $('relScope').onchange=()=>{relScope=$('relScope').value;renderRelTable()};$('relGrade').onchange=()=>{relGrade=$('relGrade').value;renderRelTable()};$('relQuery').oninput=()=>{relQuery=$('relQuery').value;renderRelTable()};renderRelTable()
}
function renderRelTable(){
 const ds=relReviewShown=filteredRelRows();
 $('relStats').textContent=ds.length+' 条';
 $('relTable').innerHTML=ds.length?'<div class="rel-scroll"><table class="rel-table"><thead><tr><th>候选字 · 词号</th><th>土家目标节 · 义项</th><th>音证与藏缅比较</th><th>关系置信度</th><th>逐条判据</th></tr></thead><tbody>'+ds.map(r=>{
 const u=r.u,deep=r.scope==='deep',buttonAttr=deep?'data-deep':'data-id',badgeHtml=deep?deepBadge(u):chip(u)+chronchip(u);
 return '<tr><td><button class="rel-cardlink" '+buttonAttr+'="'+esc(r.id)+'"><b>'+esc(r.han)+'</b></button><small>'+esc(r.id)+' · '+(deep?'上古图':'主图')+'</small><small>'+esc(r.ancient)+'</small></td><td><b>'+esc(r.form)+'</b><p>'+esc(r.gloss)+'</p><small class="muted">'+esc(deep?deepAgeText(u):ageLabel(u))+'</small></td><td>'+ (r.att?'<p>'+esc(r.att)+'</p>':'')+'<details><summary>藏缅比较与出处</summary><p>'+esc(r.tb||'尚无具体藏缅比较')+'</p><p class="muted">'+esc(r.src)+'</p></details></td><td>'+badgeHtml+'</td><td>'+esc(r.rationale)+'</td></tr>'
 }).join('')+'</tbody></table></div>':'<p class="muted">无符合条件的记录。</p>';
}
function relCsv(){
 const data=[['韵图','编号','候选汉字','土家目标节','义项','汉语古音','土家实录','藏缅比较','关系置信度','关系判断','年代范围','来源'],...relReviewShown.map(r=>[r.scope==='deep'?'上古韵图':'候选韵图',r.id,r.han,r.form,r.gloss,r.ancient,r.att,r.tb,r.scope==='deep'?relText(r.u):levels[r.primary],r.rationale,r.scope==='deep'?deepAgeText(r.u):ageLabel(r.u),r.src])].map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));a.download='贝锦语-逐条关系审查.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}


function renderSearchPreview(value,ds){
 const e=$('searchPreview'),q=normalized(value.trim());
 $('clearSearch').hidden=!q;e.hidden=!q;
 if(!q){e.innerHTML='';return}
 const aud=tab==='audit',deep=tab==='deep',isHan=/^[㐀-鿿𠀀-𲎯]$/u.test(q);
 const shown=deep?ds.map(r=>({id:r.key,han:r.han,form:r.form,word:r.gloss,label:'上古图 · '+relText(r),deep:true})):
 aud?ds.slice(0,6).map(j=>({id:j,han:X[j][1],form:X[j][3],word:X[j][6],label:'广韵反查',audit:true})):
 D.map((u,j)=>({u,j})).filter(({u,j})=>mainQueryMatch(u,j,q)&&(!exact||[u.z,u.h.split(' ')[0]].map(normalized).includes(q))&&(tab!=='out'||u.out)).sort((a,b)=>{
  const relevance=o=>(([o.u.z,o.u.h].map(normalized).includes(q)?0:1)*6)+(o.u.out?3:0)+(mainPhoneticCache[o.j].includes(phoneticFold(q))?0:1);
  return relevance(a)-relevance(b);
 }).map(({u})=>({id:u.id,han:u.z,form:u.ipa,word:u.word,label:u.out?'排除 · '+u.out:u.chron==='suspect'?'疑近代 · '+levels[u.level]:levels[u.level]+'置信',seen:ds.includes(u)}));
 const countText=deep?ds.length+' 条上古图匹配':aud?fmt(ds.length)+' 条反查匹配':shown.length+' 条词卡匹配 · '+ds.length+' 条当前筛选';
 const toggle=isHan&&!deep?button(exact?'查全文':'只查字头','broad',exact):'';
 e.innerHTML='<div class="search-preview-head"><strong>'+esc(countText)+'</strong><div>'+toggle+(!deep&&!aud&&shown.length>ds.length?button('取消额外筛选','searchAll'): '')+'</div></div>'+
 (/^(否定(词)?|南部否定(词)?|禁止|不|没|沒有|没有|别|住|ta|tha|tʰa|tshi|tsʰi|tsʰɿ|tsi|tsɿ|tsʻi|kɨlie|maiji|mjɛ)$/.test(q)?'<button type="button" class="special" data-study>'+ico('book')+'南北部否定词与「住」的两读</button>':'')+
 (shown.length?'<div class="search-preview-grid">'+shown.slice(0,mobileSearch()?5:8).map(r=>'<button type="button" class="search-preview-hit" '+(r.deep?'data-deep':r.audit?'data-a':'data-id')+'="'+esc(r.id)+'"><b>'+esc(r.han)+'</b>　'+esc(r.form)+'<small>'+esc(r.word)+' · '+esc(r.label)+'</small></button>').join('')+'</div>':'<p class="muted">本页没有匹配。可以直接切换页签，检索内容会保留。</p>')+
 (shown.length>(mobileSearch()?5:8)?'<small class="muted">更多匹配见下方列表或底表。</small>':'');
}

function draw(){
 try {drawWork()}finally{
  const deep=tab==='deep';
  const activeKeys=deep?[deepGrade,deepAge,deepScope,deepPeriod,deepFrom,deepTo]:[tier,period,fromFilter,toFilter,direction,chronology==='screen'?'':chronology,sh,subset,...['ini','tone','op','deg','root','grade'].map(k=>$(k).value)];
  const n=activeKeys.filter(Boolean).length;
  $('fCount').textContent=n?' '+n:'';
  $('apply').textContent='查看结果 · '+fmt(deep?deepShown.length:filtered.length)+' 条';
  const targets=$('guide').querySelectorAll('button');for(const b of targets)$('warnings').appendChild(b);
  if($('reader').dataset)$('reader').dataset.list=mode==='list'?'yes':'no';
 }
}
function drawWork(){
 axes();
 hide();
 const aud=tab=='audit',over=tab=='overview',spec=tab=='pick',out=tab=='out';
 $('searchBar').hidden=!['chart','deep','audit','out'].includes(tab);
 $('nav').innerHTML=Object.entries(tabs).filter(([k])=>['chart','deep','audit','out'].includes(k)).map(([k,n])=>button(n,'tab|'+k,tab==k)).join('');
 if(tab==='deep'){
 for(const k of ['bands','quick','form'])$(k).hidden=true;
 $('modes').innerHTML=$('after').innerHTML='';
 $('guide').textContent='按上古声母 × 韵部看汉藏词族；可切换拟音韵型及逐条对读。关系置信度与年代范围独立。';
 $('box').innerHTML=deepView();
 if($('box').querySelector('.deep-controls')){
   const box=$('box'), controls=box.querySelector('.deep-controls'), sidebar=$('deepFacets');
   $('modes').appendChild(box.querySelector('.oc-toolbar'));
   const intro=box.querySelector('.deep-intro'), note=box.querySelector('.oc-explain');
   let more=document.createElement('details');more.className='deep-more';more.innerHTML='<summary>上古图读法与来源</summary>';
   sidebar.innerHTML='<section><h3>关系置信度</h3></section>';
   sidebar.firstElementChild.appendChild(intro.querySelector('.deep-totals'));
   $('guide').innerHTML='';more.appendChild(intro);if(note)more.appendChild(note);$('guide').appendChild(more);
   controls.querySelector('button').remove();$('guide').appendChild($('deepStats'));
   sidebar.appendChild(controls);
 }
 renderDeepResults();

 $('deepScope').onchange=()=>{deepScope=$('deepScope').value;renderDeepResults()};
 $('deepPeriod').onchange=()=>{deepPeriod=$('deepPeriod').value;renderDeepResults()};$('deepAge').onchange=()=>{deepAge=$('deepAge').value;renderDeepResults()};$('deepFrom').onchange=()=>{deepFrom=$('deepFrom').value;renderDeepResults()};$('deepTo').onchange=()=>{deepTo=$('deepTo').value;renderDeepResults()};$('deepSort').onchange=()=>{deepSort=$('deepSort').value;renderDeepResults()};return}
 if(tab==='xiang'){for(let k of ['bands','quick','form'])$(k).hidden=true;$('modes').innerHTML=$('after').innerHTML='';$('box').innerHTML=xView();return}
 if(tab==='zhang'){
  for(let k of ['bands','quick','form'])$(k).hidden=true;
  $('modes').innerHTML='';$('after').innerHTML='';
  $('count').textContent='知组与章组 · 九母复核';
  $('guide').textContent='以土家语为主，分开核对七个乡话点、五个附近汉语点和上古音。';Z7();return}
 for(let id of ['bands','quick','form'])$(id).hidden=over||spec;
 $('modes').innerHTML='';$('after').innerHTML='';$('box').innerHTML='';
 if(over||spec){
 $('count').textContent=over?'逐摄覆盖与空格':'摘、折四个字音 · 主图保留三处，合计一组';
 $('guide').textContent=over?'前六栏以字音行为单位，同一行可同时命中直查和扩查。点击数字进入对应摄，按条件继续查。':'点击下方字音可看原例、出处和竞争分析。';
 if(over)$('modes').innerHTML=colButtons();
 $('box').innerHTML=over?overview():pick();return}
 $('quick').innerHTML=button('全部','sub|',!subset)+Object.entries(qs).filter(([k])=>!['metal','new','round','four','qing','asp'].includes(k)).filter(([k])=>!aud||!['wx','metal','new','round','compare','asp'].includes(k)).filter(([k])=>!out||!['compare','wx','metal'].includes(k)).map(([k,n])=>button(n,'sub|'+k,subset==k)).join('');
 const q=normalized($('q').value.trim()),g=$('grade').value;
 let charQ=/^[㐀-鿿𠀀-𲎯]$/u.test(q)&&(aud?X.some(x=>[x[1],x[2]].map(normalized).includes(q)):D.some(u=>[u.z,u.h.split(' ')[0]].map(normalized).includes(q)));exact=charQ&&(aud?!broad:broad);
 let counts={},vsh=sh;sh='';
 matched=aud?X.map((_,j)=>j).filter(j=>auditFilter(X[j],j,q,g)):D.filter((u,j)=>chartFilter(u,j,q,g));
 if(subset=='compare'&&!aud){
 const opp=u=>u.i+u.op+u.t;
 matched=matched.filter(u=>matched.some(v=>opp(v)==opp(u)&&v.group!=u.group&&v.root!=u.root))}
 for(let u of matched){let s=aud?X[u][4]:u.sh;counts[s]=(counts[s]||0)+1}
 sh=vsh;
 const maxN=Math.max(...Object.values(counts),1);
 $('bands').innerHTML=['',...S].map(s=>{
  const n=s?counts[s]||0:matched.length;
  return '<button data-cmd="band|'+s+'" aria-pressed="'+(sh===s)+'" aria-label="'+(s?s+'摄':'全部')+' '+n+'" style="--part:'+Math.round(n/maxN*100)+'%"><b>'+(s||'全')+'</b><span>'+fmt(n)+'</span></button>'
 }).join('');
 filtered=matched.filter(u=>!sh||(aud?X[u][4]:u.sh)==sh);
 let ds=filtered;if(q&&!aud){ds=ds.slice().sort((a,b)=>Number(![a.z,a.h].map(normalized).includes(q))-Number(![b.z,b.h].map(normalized).includes(q)));filtered=ds;}
 renderSearchPreview($('q').value,ds);
 const label=(sh?sh+'摄 · ':'')+(subset?qs[subset]+' · ':'')+(!aud&&!out&&chronology==='suspect'?'疑近代 · ':'');
 $('count').textContent=label+(aud?fmt(ds.length)+' 字音 · '+fmt(uniq(ds.map(j=>X[j][0])).length)+' 小韵':out?ds.length+' 条排除记录':count(ds)+' 组 · '+ds.length+' 条 · '+slots(ds)+' 个字音');
 $('guide').textContent=aud?'字音按《广韵》小韵排列。点字头看候选样本和外比。结果只供反查，近声数与借词数分别统计。':out?'本栏只保留排除理由。原读有尾的口鼻变体分列，正文只使用无尾的目标节。':(subset==='compare'?'同母同调比较限同开合、异韵系的不同词组，可跨摄。':'数字为各摄条数。点行首可依次定位本行有字的列，点字查看证据。')+'　※ 表示最晚年代按规则补齐。';

 if(!aud&&!out)$('modes').innerHTML=Object.entries({grid:'韵系',tones:'分四声',list:'逐条'}).map(([k,n])=>button(n,'mode|'+k,k==mode).replace('>'+n,'>'+ico(({grid:'grid',tones:'sound',list:'list'})[k])+n)).join('')+(mode=='list'?'':colButtons()+(colOrder==='single'?button('全38母','full',full):'')+button('音标','ipp',!ipp));
 let drop=tab==='chart'&&exact?D.filter(u=>u.out&&[u.z,u.h.split(' ')[0]].map(normalized).includes(q)):[];
 if(drop.length)$('guide').innerHTML+='　'+button('查看排除 · '+drop.map(u=>u.z+' '+u.out).join('、'),'exitsearch');
 if(tab==='chart'&&q&&chronology!=='all'&&chronology!=='suspect'){const hidden=live.filter((u,j)=>u.chron==='suspect'&&mainQueryMatch(u,D.indexOf(u),q)&&(!exact||[u.z,u.h.split(' ')[0]].map(normalized).includes(q)));if(hidden.length)$('guide').innerHTML+='　'+button('查看疑近代 · '+uniq(hidden.map(u=>u.z)).join('、'),'chron|suspect')}
 if(!ds.length){$('saveTable').hidden=true;$('box').innerHTML='<div class="blank">此条件下没有记录。'+(!aud?' '+button('反查底表','search'):'')+' '+button('清除筛选','clearAll')+'</div>';return}
 $('box').innerHTML=aud?auditTable(ds):out||mode=='list'?list(ds):mat(ds);
 if(!aud)$('after').innerHTML=''
}
function csv(){
 let lines=tab==='xiang'?[['字','母','反切索引','地点','读音','调类','原注','原字','原调号读音','范围','扩展义','土家语','汉语比较','藏缅比较','关联卡'],...xdata.flatMap(r=>r.reads.map(([p,a,t,n,z,f,raw])=>[r.z,r.i,r.js.map(j=>X[j][1]+X[j][6]).join('、'),p,a,t,n,z,raw,f?'远点':'湘西',r.field,r.tj,r.why,r.other,r.links.join(' ')]))]:tab=='audit'?[['小韵','字头','摄','字音','反切','扩展','直查近声','扩查近声','直查样本','扩展样本','外比线索','锚点'],...filtered.map(j=>{let x=X[j];return [x[0],x[1],x[4],x[3],x[6],x[7].join('、'),x[8][1],x[9][1],...[8,9].map(k=>x[k][3].map(n=>L[n].slice(0,6).join(' ')+(L[n][8]?'（原记 '+L[n][8]+'）':'')).join(' ／ ')),x[10].map(n=>B[n]).join(' ／ '),x[11].join(' / ')]})]:[['编号','计数组','字','摄','韵系','声母','调','本韵','反切','词义','代表点','目标节','北','南','目标节原记','北部原记','原分层','最早阶段','最晚阶段','年代范围','适用规则','断代依据','疑近代审查','共同词族','关系置信度','关系判断','旧标','排除原因','汉语比较','藏缅比较·对象','藏缅比较·备选','藏缅比较·排除','辨义与切分','判断','来源'],...filtered.map(u=>[u.id,u.group,u.z,u.sh,u.root,u.i,u.t,u.y,u.cut,u.word,u.place,u.ipa,u.n,u.s,u.sourceIPA?.ipa||u.ipa,u.sourceIPA?.n||u.n,u.layer,stages[age(u).lo],stages[age(u).hi],ageLabel(u),ageRules(u),ageNotes(u),u.chron==='suspect'?'疑近代：'+(u.chronReason||''):'',deepLinked(u).filter(r=>r.grade!=='X'&&r.primaryLayer!=='excluded').map(r=>r.han+' '+deepLabels[relCode(r)]).join(' ／ '),levels[u.level]||'',u.relationshipRationale,u.grade,u.out,u.comp?.[1]||[u.z,u.gy,u.cut].join(' '),u.tbTarget||[u.ipa,u.word].filter(Boolean).join(' · '),u.take,u.drop,[u.review,u.otherCase].filter(Boolean).join(' ／ '),u.comp?.[3],u.src])];
 let data='\ufeff'+lines.map(row=>row.map(z=>{let t=String(z??'');if(/^[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download='贝锦语-'+tabs[tab]+(tab==='xiang'?xfilter:tab==='chart'?'-'+chronLabels[chronology]:'')+(sh?'-'+sh+'摄':'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function updateHash(){if(typeof history==='undefined')return;let h;if(['chart','overview'].includes(tab)&&(direction||tier||fromFilter||toFilter||period||chronology!=='screen'))h='#'+[tab,subset,direction,tier,chronology,fromFilter,toFilter,period].join('/');else if(tab==='chart')h=subset?'#'+subset:'';else h='#'+tab;history.replaceState(null,'',location.pathname+location.search+h)}
function act(s){
 let [k,v,n]=s.split('|');page=k=='prev'?page-1:k=='next'?page+1:0;
 if(k==='clearAll')return $('reset').onclick();
 if(k==='origin'||k==='level'||k==='chron'){if(k==='origin')direction=v;else if(k==='level')tier=v;else if(Object.hasOwn(chronLabels,v))chronology=v;updateHash();return draw()}
 if(k==='deepGrade'){deepGrade=v;return draw()}
 if(k==='deepMode'){if(deepGrade==='X'&&v==='grid')deepGrade='';deepMode=v;return draw()}
 if(k==='deepRime'){deepRimeMode=v;return draw()}
 if(k==='deepOrder'){deepColOrder=v;return draw()}
 if(k==='ovDeep'){let t=tier;go('chart');direction='dated';tier=t;sh=v;updateHash();return draw()}
 if(k==='relCsv')return relCsv();if(k==='deepCsv')return deepCsv();if(k==='chronCsv')return chronCsv();
 if(k==='deepFind'){deepScope='';deepAge=deepFrom=deepTo=deepPeriod='';deepMode='list';deepGrade=deepLinked(by.get(v)).some(r=>r.grade!=='X'&&r.primaryLayer!=='excluded')?'':'X';go('deep');$('q').value=v;deepQ=v;draw();updateHash();return}
 if(k=='tab'){clearTimeout(timer);go(v);updateHash();return}
 if(k=='xfilter'){xfilter=v;return draw()}
 if(k=='csv')return csv();
 if(k=='band')sh=sh==v?'':v;
 if(k==='order'){
  colOrder=v;
  if(tab==='chart'&&!subset&&!direction&&!tier&&chronology==='screen'&&typeof history!=='undefined')history.replaceState(null,'',location.pathname+location.search+'#'+v)
 }
 if(k=='mode')mode=v;
 if(k=='sub'){subset=subset==v?'':v;if(v=='new'||v=='round')mode='list';if(tab==='chart')updateHash()}
 if(k=='ipp')ipp=!ipp;if(k=='broad')broad=!broad;if(k=='exitsearch'){let val=$('q').value;tab='out';reset();changeGrade();$('q').value=val;}
 if(k=='full')full=!full;
 if(k=='search'){go('audit');updateHash();return}
 if(k==='searchAll'){const q=$('q').value;reset();$('q').value=q;chronology='all';mode='list';return draw()}
 if(k=='slot'||k=='ov'){let prev=[direction,tier];reset();[direction,tier]=prev;tab=k=='ov'&&+n>=6?'chart':'audit';changeGrade();sh=v[0];
 if(k=='slot')$('ini').value=v.slice(1);
 else if(n=='7'){subset='new';mode='list'}
 else if(+n<6)$('grade').value=['','','有扩展义','直查有形','扩展有形','有外比'][+n]}
 draw()
}
const hit=e=>e.target.closest('[data-id],[data-a],[data-deep]');
document.addEventListener('click',e=>{
 let b=hit(e),cmd=e.target.closest('[data-cmd]');
 if(e.target.closest('#close')){hide();return}
 if(cmd){act(cmd.dataset.cmd);return}
 if(b){if(mobileSearch()&&document.activeElement===$('q'))$('q').blur();show(b,true,!!e.target.closest('#detail'));return}
 if(!e.target.closest('#detail'))hide()
});
document.addEventListener('pointerover',e=>{let b=hit(e);if(e.pointerType=='mouse'&&innerWidth>900&&b&&b!==active&&!e.target.closest('#detail,#searchPreview'))show(b)});
document.addEventListener('pointerout',e=>{if(!pinned&&active&&!active.contains(e.relatedTarget))hide()});
document.addEventListener('focusin',e=>{let b=hit(e);if(innerWidth>900&&b&&b.matches(':focus-visible')&&!e.target.closest('#detail,#searchPreview'))show(b)});
document.addEventListener('keydown',e=>{if(e.key=='Escape')hide()});
window.addEventListener('resize',pos);A.addEventListener('toggle',pos,true);
let timer,composing=false,lastSearch='';
function searchChanged(){
 $('searchBar').classList.remove('folded');const value=$('q').value.trim();page=0;broad=false;clearTimeout(timer);
 if(mobileSearch()&&value&&!lastSearch){if(tab==='chart')mode='list';if(tab==='deep')deepMode='list';}
 lastSearch=value;deepQ=tab==='deep'?$('q').value:deepQ;
 timer=setTimeout(()=>{if(tab==='deep'){if($('deepResults'))renderDeepResults()}else draw()},180);
}
$('q').addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer)});
$('q').addEventListener('compositionend',()=>{composing=false;searchChanged()});
$('q').oninput=e=>{if(!composing&&!e?.isComposing)searchChanged()};
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&!composing){clearTimeout(timer);if(tab==='deep')renderDeepResults();else draw();$('q').blur()}});
$('clearSearch').onclick=()=>{$('q').value='';searchChanged();$('q').focus()};
for(let v of ['ini','tone','root','deg','op','grade'])$(v).oninput=()=>{page=0;clearTimeout(timer);draw()};
$('reset').onclick=()=>{chronology='screen';deepGrade=deepQ=deepScope=deepAge=deepFrom=deepTo=deepPeriod='';clearTimeout(timer);$('q').value='';act('tab|'+tab)};$('up').onclick=e=>{e.preventDefault();window.scrollTo(0,0)};
function loadHash(){
 let h=decodeURIComponent(location.hash.slice(1));
 if(h.includes('/')){const [t,s,o,l,c,f,to,per]=h.split('/');if(['chart','overview'].includes(t)){chronology=Object.hasOwn(chronLabels,c)?c:'screen';go(t,Object.hasOwn(qs,s)?s:'');direction=Object.hasOwn(ageFilters,o)?o:'';tier=Object.hasOwn(levels,l)?l:'';fromFilter=/^[0-4]$/.test(f)?f:'';toFilter=/^[0-4]$/.test(to)?to:'';period=/^[0-4]$/.test(per)?per:'';return draw()}}
 chronology='screen';if(h==='suspect'){chronology='suspect';return go('chart')}
 if(Object.hasOwn(levels,h)){direction='';return go('chart','',h)}
 direction=tier='';
 if(['groups','manner','place','single'].includes(h)){colOrder=h==='groups'?'place':h;return go('chart')}
 if(h==='options'||h==='rejected'){go('chart');$('grade').value=h==='options'?'藏缅比较有备选':'仅有排除';mode='list';return draw()}
 if(h=='pick'||h=='摘'||h=='折')return go('pick');
 if(h=='xiang'||h=='zhang'||h=='deep')return go(h);
 if(h=='audit')return go('audit');
 if(h=='overview'||h=='out')return go(h);
 if(h=='four'||h=='shortlist')return go('chart','four');
 if(h=='qing'||h=='priority')return go('chart','qing');
 if(Object.keys(qs).includes(h))return go('chart',h);
 go('chart');
 if(h&&by.has(h)){let u=by.get(h);if(u.out)go('out');else if(u.chron==='suspect')chronology='suspect';$('q').value=h;mode='list';draw()}
}
window.addEventListener('hashchange',loadHash);loadHash();
$('chronDetails').addEventListener('toggle',()=>{if($('chronDetails').open&&!$('chronAudit').innerHTML)renderChronAudit()});

$('relationshipDetails').addEventListener('toggle',()=>{if($('relationshipDetails').open&&!$('relationshipAudit').innerHTML)renderRelAudit()});

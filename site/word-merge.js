// Older imports sometimes grouped identical Northern and Southern forms together.
function splitCrossDialectWords(data){
 const unique=a=>[...new Set(a.filter(x=>x!==undefined&&x!==null&&x!==''))];
 const aliases=data.wordAliases||{};const result=[],existingIds=new Set(data.words.map(w=>w.id));
 for(const w of data.words){
  const ats=w.attestations||[],north=ats.filter(a=>a.dialect==='北部'),south=ats.filter(a=>a.dialect==='南部');
  if(!north.length||!south.length){result.push(w);continue;}
  const baseDialect=w.dialect==='南部'?'南部':'北部';
  for(const dialect of ['北部','南部']){
   const records=ats.filter(a=>a.dialect===dialect||(dialect===baseDialect&&!['北部','南部'].includes(a.dialect)));
   const primary=records.find(a=>a.id===w.id)||records[0],id=dialect===baseDialect?w.id:w.id+(dialect==='南部'?'--south':'--north');
   const ids=new Set(records.map(a=>a.id));const sources=unique(records.map(a=>(data.sourceAliases||{})[a.source]||a.source));
   const out={...w,...primary,id,dialect,dialects:[dialect],attestations:records,source:sources[0],sourceIds:sources};
   out.zh=dictionaryGlosses(records.map(a=>a.zh),'zh').join('; ');out.en=dictionaryGlosses(records.map(a=>a.en),'en').join('; ');
   for(const [key,field]of [['forms','term'],['glosses','en'],['zhVariants','zh'],['schemes','scheme'],['positions','pos'],['collections','collection'],['categories','category']])out[key]=unique(records.map(a=>a[field]));
   out.notations={};for(const key of ['ye','brassett','ipa','accent'])out.notations[key]=(w.notations?.[key]||[]).filter(v=>(v.attestationIds||[]).some(id=>ids.has(id))).map(v=>({...v,attestationIds:v.attestationIds.filter(id=>ids.has(id))}));
   if(!out.notations.ipa.length)out.notations.ipa=unique(records.filter(a=>/IPA|国际音标|音标/i.test(a.scheme||'')).map(a=>a.term)).map(text=>({text,method:'source',attestationIds:records.filter(a=>a.term===text).map(a=>a.id)}));
   delete out.senses;delete out.mergedWordIds;delete out.locations;delete out.location;
   result.push(out);delete aliases[id];for(const a of records)if(a.id!==id&&!existingIds.has(a.id))aliases[a.id]=id;
  }
 }
 data.words=result;data.wordAliases=aliases;
 for(const w of data.words){w.zh=dictionaryGlosses([w.zh],'zh').join('; ');w.en=dictionaryGlosses([w.en],'en').join('; ')}
}
// Display glosses are deduplicated independently in Chinese and English.
function dictionaryGlosses(values,language){
 const synonym=language==='zh'?{'姐':'姐姐','哥':'哥哥','弟':'弟弟','妹':'妹妹','爸':'爸爸','妈':'妈妈','鼻':'鼻子','耳':'耳朵','眼':'眼睛','舌':'舌头','牙':'牙齿','脖':'脖子'}:{'elder sister':'older sister','elder brother':'older brother'};
 const result=[],seen=new Set();
 for(const value of values){
  // Parenthetical qualifications and uncertain glosses stay attached to their senses.
  const parts=[];let depth=0,start=0;const text=String(value||'');
  for(let i=0;i<text.length;i++){if('（(['.includes(text[i]))depth++;if('）)]'.includes(text[i]))depth=Math.max(0,depth-1);if(!depth&&';；/／'.includes(text[i])){parts.push(text.slice(start,i));start=i+1;}}parts.push(text.slice(start));
  for(let part of parts){part=part.trim();if(!part)continue;let key=part.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();if(language==='en')key=key.replace(/^to (?:be )?/,'');key=synonym[key]||key;if(!seen.has(key)){seen.add(key);result.push(synonym[part]||part);}}
 }return result;
}
const YUBAO_GLOSS_REVIEW={
 'stedt-rn-288568':{zh:'燕子',evidence:'yubao-60757-v-1576'},
 'stedt-rn-362368':{zh:'燕子',evidence:'yubao-60757-v-1576'},
 'stedt-rn-127200':{zh:'吞咽',evidence:'yubao-60757-v-0765'},
 'stedt-rn-43490':{zh:'庹',evidence:'yubao-60757-v-2945'},
 'stedt-rn-289348':{zh:'升',evidence:'yubao-60757-v-2953'},
 'stedt-rn-290264':{zh:'升',evidence:'yubao-60824-v-2953'}
};
function applyYubaoGlossReview(data){
 for(const w of data.words){const r=YUBAO_GLOSS_REVIEW[w.id];if(!r)continue;w.originalDisplayZh=w.originalDisplayZh||w.zh;w.zh=r.zh;w.glossReview={method:'同方言同拼音、语义相容的语保条目核对',evidence:r.evidence};}
}
// Proposed same-form related-sense groups, separately by variety.
function mergeDictionaryWords(data){
 if(typeof applyHanTujiaReadingReview==='function')applyHanTujiaReadingReview(data);
 splitCrossDialectWords(data);
 applyYubaoGlossReview(data);
 if(typeof splitReviewedLexicalForms==='function')splitReviewedLexicalForms(data);
 const byId=new Map(data.words.map(w=>[w.id,w])),removed=new Set(),aliases={...(data.wordAliases||{})};
 const unique=a=>[...new Set(a.filter(v=>v!==undefined&&v!==null&&v!==''))];
 function mergeGroup(ids,reviewedVariant=false){
  const ws=ids.filter(id=>!removed.has(id)).map(id=>byId.get(id)).filter(Boolean);if(ws.length<2)return;
  const families=new Set(ws.map(w=>w.lexicalFamily).filter(Boolean));
  if(families.size>1){
   // Older grouping tables may still contain a parallel source as a bridge.
   // Merge each reviewed family independently; unassigned words do not choose
   // between conflicting families just because they share a Chinese gloss.
   const parts=new Map();
   for(const word of ws){const key=word.lexicalFamily||'';if(!parts.has(key))parts.set(key,[]);parts.get(key).push(word.id);}
   for(const part of parts.values())mergeGroup(part,reviewedVariant);
   return;
  }
  const kind=wordVarietyInfo(ws[0]).kind;
  if(!reviewedVariant&&(!['longshan','south'].includes(kind)||ws.some(w=>wordVarietyInfo(w).kind!==kind)))return;
  const base=ws[0],out={...base};
  if(families.size)out.lexicalFamily=[...families][0];
  const scopes={};
  for(const word of ws)for(const [id,terms] of Object.entries(word.attestationReadings||{}))scopes[id]=unique([...(scopes[id]||[]),...terms]);
  if(Object.keys(scopes).length)out.attestationReadings=scopes;
  const exclusions=ws.flatMap(word=>word.notationExclusions||[]);
  if(exclusions.length)out.notationExclusions=[...new Map(exclusions.map(value=>[JSON.stringify(value),value])).values()];
  if(reviewedVariant)out.lexicalPrimaryVariety=wordVarietyInfo(base);
  out.senses=ws.flatMap(w=>w.senses||[{zh:w.zh||'',en:w.en||'',wordIds:[w.id],attestationIds:(w.attestations||[]).map(a=>a.id)}]);
  out.zh=dictionaryGlosses(ws.map(w=>w.zh),'zh').join('; ');out.en=dictionaryGlosses(ws.map(w=>w.en),'en').join('; ');
  out.attestations=[...new Map(ws.flatMap(w=>w.attestations||[]).map(a=>[a.id,a])).values()];
  for(const key of ['sourceIds','schemes','dialects','collections','positions','categories','forms','glosses','zhVariants'])out[key]=unique(ws.flatMap(w=>w[key]||[]));
  out.forms=unique([...out.forms,...ws.map(w=>w.term)]);
  out.positions=unique([...out.positions,...ws.map(w=>w.pos),...out.attestations.map(a=>a.pos)]);
  out.glosses=unique([...out.glosses,...ws.map(w=>w.en)]);
  out.zhVariants=unique([...out.zhVariants,...ws.map(w=>w.zh)]);
  out.notations={};
  for(const key of ['ye','brassett','ipa','accent']){
   const map=new Map();for(const v of ws.flatMap(w=>w.notations?.[key]||[])){
    const k=JSON.stringify([v.text,v.profile,v.method]);
    if(map.has(k))map.get(k).attestationIds=unique([...(map.get(k).attestationIds||[]),...(v.attestationIds||[])]);
    else map.set(k,{...v,attestationIds:[...(v.attestationIds||[])]});
   }out.notations[key]=[...map.values()];
  }
  out.zhReviewEvidence=unique(ws.map(w=>w.zhReviewEvidence)).join('；');
  out.mergedWordIds=unique(ws.flatMap(w=>w.mergedWordIds||[w.id]));
  const examples=ws.flatMap(w=>w.examples||[]);
  if(examples.length)out.examples=[...new Map(examples.map(e=>[e.id,e])).values()];
  if(ws.some(w=>Object.hasOwn(w,'boundaryReview')))out.boundaryReview=ws.some(w=>w.boundaryReview);
  const heads=ws.flatMap(w=>w.formHeadwords||[]);
  if(heads.length)out.formHeadwords=[...new Map(heads.map(head=>[JSON.stringify(head),head])).values()];
  const roles={};
  for(const role of ['underlying','surface','recorded']){
   const forms=unique(ws.flatMap(w=>w.lexicalToneVariants?.[role]||[]));
   if(forms.length)roles[role]=forms;
  }
  if(roles.recorded){
   roles.recorded=roles.recorded.filter(form=>!roles.underlying?.includes(form)&&!roles.surface?.includes(form));
   if(!roles.recorded.length)delete roles.recorded;
  }
  if(Object.keys(roles).length)out.lexicalToneVariants=roles;
  const homophones=unique(ws.flatMap(w=>w.homophoneIds||[]));
  if(homophones.length)out.homophoneIds=homophones;
  const locations=unique(ws.flatMap(w=>w.locations||[w.location]));
  if(locations.length)out.locations=locations;
  byId.set(base.id,out);
  for(const w of ws.slice(1)){removed.add(w.id);aliases[w.id]=base.id}
 }
 const activeWords=()=>data.words.filter(w=>!removed.has(w.id)).map(w=>byId.get(w.id));
 for(const ids of WORD_MERGE_GROUPS)mergeGroup(ids);
 data.words=activeWords();
 for(const w of data.words){normalizeIPAWord(w);w.zh=dictionaryGlosses([w.zh],'zh').join('; ');w.en=dictionaryGlosses([w.en],'en').join('; ')}
 if(typeof applyLexicalGlossReviews==='function')applyLexicalGlossReviews(data);
 if(typeof LEXICAL_FORM_REVIEWS!=='undefined'){
  const resolve=id=>{const seen=new Set();while(aliases[id]&&!seen.has(id)){seen.add(id);id=aliases[id];}return id;};
  for(const review of LEXICAL_FORM_REVIEWS)for(const group of review.groups){
   mergeGroup(unique(group.members.map(resolve)),true);
  }
  for(const families of LEXICAL_SHARED_FAMILIES){
   const members=families.flatMap(key=>{
    const [number,label]=key.split(':');
    return LEXICAL_FORM_REVIEWS.find(review=>review.number===Number(number)).groups.find(group=>group.key===label).members;
   });
   mergeGroup(unique(members.map(resolve)),true);
  }
  data.words=activeWords();
 }
 // Apply newer source groups after older editorial glosses and sense reviews.
 if(typeof HAN_TUJIA_CROSS_SOURCE_GROUPS!=='undefined'){
  for(const ids of HAN_TUJIA_CROSS_SOURCE_GROUPS){
   mergeGroup(ids);
   if(byId.has(ids[0]))normalizeIPAWord(byId.get(ids[0]));
  }
  data.words=activeWords();
  for(const [a,b] of HAN_TUJIA_CROSS_SOURCE_HOMOPHONES){
   if(!byId.has(a)||!byId.has(b)||removed.has(a)||removed.has(b))continue;
   const left=byId.get(a),right=byId.get(b);
   left.homophoneIds=[...(left.homophoneIds||[]),b];
   right.homophoneIds=[...(right.homophoneIds||[]),a];
  }
 }
 if(typeof LEXICAL_VARIANT_GROUPS!=='undefined'){
  for(const ids of LEXICAL_VARIANT_GROUPS){
   mergeGroup(ids,true);
   if(byId.has(ids[0]))normalizeIPAWord(byId.get(ids[0]));
  }
  data.words=activeWords();
  for(const w of data.words){
   if(Object.hasOwn(LEXICAL_TONE_VARIANTS,w.id))w.lexicalToneVariants=LEXICAL_TONE_VARIANTS[w.id];
  }
 }
 if(typeof SEMANTIC_ENTRY_GROUPS!=='undefined'){
  for(const ids of SEMANTIC_ENTRY_GROUPS){
   mergeGroup(ids,true);
   const word=byId.get(ids[0]);
   if(word)normalizeIPAWord(word);
  }
 }
 // Longshan homophones/variants merge when they represent the same Tujia lexeme
 // (synonymous or co-extensive senses); distinct homophones keep separate entries.
 mergeLongshanSpellingGroups(data,mergeGroup,activeWords,normalizeIPAWord);
 if(typeof SEMANTIC_ENTRY_GROUPS!=='undefined'||typeof LONGSHAN_SENSE_GROUPS!=='undefined'){
  data.words=activeWords();
  for(const w of data.words){
   const memberIds=[w.id,...(w.mergedWordIds||[])];
   const recorded=typeof LONGSHAN_RECORDED_TONES==='undefined'?null:unique(memberIds.flatMap(id=>LONGSHAN_RECORDED_TONES[id]||[]));
   if(recorded?.length){
    const roles=w.lexicalToneVariants||{};
    const assigned=new Set([...(roles.underlying||[]),...(roles.surface||[])]);
    const alternatives=unique([...(roles.recorded||[]),...recorded]).filter(form=>!assigned.has(form));
    if(alternatives.length)w.lexicalToneVariants={...roles,recorded:alternatives};
   }
   const reviewedIds=typeof SEMANTIC_GLOSS_ORDERS==='undefined'?[]:memberIds.filter(id=>Object.hasOwn(SEMANTIC_GLOSS_ORDERS,id));
   if(reviewedIds.length){
    const original=dictionaryGlosses([w.zh],'zh');
    const additions=typeof EDITORIAL_GLOSS_ADDITIONS==='undefined'?[]:unique(memberIds.map(id=>EDITORIAL_GLOSS_ADDITIONS[id]));
    const available=new Set([...original,...additions]);
    const order=unique(reviewedIds.flatMap(id=>SEMANTIC_GLOSS_ORDERS[id])).filter(g=>available.has(g));
    w.zh=dictionaryGlosses([...order,...original],'zh').join('; ');
    if(additions.length)w.editorialGlossAdditions=additions;
   }
   if(w.senses?.length>1){
    const priority=new Map(dictionaryGlosses([w.zh],'zh').map((g,i)=>[g,i]));
    const first=sense=>Math.min(Infinity,...dictionaryGlosses([sense.zh],'zh').map(g=>priority.get(g)??Infinity));
    w.senses.sort((left,right)=>first(left)-first(right));
   }
  }
 }
 // Match after the editorial groups have settled. A former Wanmipo ID may
 // now denote a multi-variety entry and must never be a target for this book.
 const bookWords=data.words.filter(w=>w.id.startsWith('baojing-shilu-'));
 if(bookWords.length){
  const matchKey=w=>{
   const forms=w.notations?.ye||[];
   if(forms.length!==1||!forms[0].accent||forms[0].ambiguous)return null;
   const compact=text=>text.normalize('NFC').replace(/[\s'’]/gu,'');
   return JSON.stringify([w.zh,compact(forms[0].text),compact(forms[0].accent)]);
  };
  const targets=new Map();
  for(const w of data.words){
   if(w.sourceIds?.length!==1||w.sourceIds[0]!=='yubao-60823')continue;
   const key=matchKey(w);
   if(key)targets.set(key,targets.has(key)?null:w.id);
  }
  const matches=new Map();
  for(const w of bookWords){
   const target=targets.get(matchKey(w));
   if(!target)continue;
   if(!matches.has(target))matches.set(target,[target]);
   matches.get(target).push(w.id);
  }
  for(const ids of matches.values()){
   mergeGroup(ids,true);
   normalizeIPAWord(byId.get(ids[0]));
  }
  data.words=activeWords();
 }
 if(typeof mergeReviewedSpellingVariants==='function'){
  data.words=activeWords();
  mergeReviewedSpellingVariants(data,mergeGroup,activeWords,aliases);
  data.words=activeWords();
 }
 // Importers compare against the reviewed canonical entries. Preserve their IDs
 // and attach the new book's witnesses only after those entries have formed.
 for(const groups of Object.values(data.sourceMergeGroups||{})){
  for(const ids of groups){
   mergeGroup(ids,true);
   const entry=byId.get(ids[0]);
   if(entry)normalizeIPAWord(entry);
  }
 }
 data.words=activeWords();
 // Resolve old aliases directly, so saved words and existing links survive.
 for(const old of Object.keys(aliases)){let id=aliases[old],seen=new Set([old]);while(aliases[id]&&!seen.has(id)){seen.add(id);id=aliases[id]}aliases[old]=id}
 data.wordAliases=aliases;
 if(typeof LEXICAL_FORM_REVIEWS!=='undefined'){
  const spellingKey=form=>form.replace(/[\s'’\-]/gu,'');
  for(const word of data.words)if(word.lexicalFamily)normalizeIPAWord(word);
  for(const review of LEXICAL_FORM_REVIEWS){
   for(const group of review.groups){
    const word=byId.get(aliases[group.id]||group.id);if(!word||removed.has(word.id))continue;
    const allowed=new Set([...group.forms,...notationValues(word,'ye').map(v=>v.text)].map(spellingKey));
    const sourceIds=unique([review.id,...group.members]);
    const inherited=[word.lexicalToneVariants||{},...sourceIds.map(id=>typeof LEXICAL_TONE_VARIANTS==='undefined'?{}:LEXICAL_TONE_VARIANTS[id]||{})];
    const recorded=sourceIds.flatMap(id=>typeof LONGSHAN_RECORDED_TONES==='undefined'?[]:LONGSHAN_RECORDED_TONES[id]||[]);
    inherited.push({recorded});
    const roles={};
    for(const role of ['underlying','surface','recorded']){
     const forms=unique(inherited.flatMap(variants=>variants[role]||[])).filter(form=>allowed.has(spellingKey(form)));
     if(forms.length)roles[role]=forms;
    }
    if(roles.recorded){roles.recorded=roles.recorded.filter(form=>!roles.underlying?.includes(form)&&!roles.surface?.includes(form));if(!roles.recorded.length)delete roles.recorded;}
    if(Object.keys(roles).length)word.lexicalToneVariants=roles;else delete word.lexicalToneVariants;
   }
   const ids=unique(review.groups.map(group=>aliases[group.id]||group.id)).filter(id=>byId.has(id)&&!removed.has(id));
   if(ids.length<2)continue;
   for(const id of ids)byId.get(id).lexicalRelatedIds=unique([...(byId.get(id).lexicalRelatedIds||[]),...ids]).filter(other=>other!==id);
  }
 }
 for(const w of data.words){
  if(w.homophoneIds)w.homophoneIds=unique(w.homophoneIds.map(id=>aliases[id]||id)).filter(id=>id!==w.id&&byId.has(id)&&!removed.has(id));
 }
}
// Comparison only: preserve the source spelling and its actual tone letters.
function northernLexicalForm(text,sourceForms=[]){
 const value=String(text||'').normalize('NFC').toLowerCase();
 const boundaries=/[\s'’\-◦｜|·]/u;
 const literal={key:'literal:'+value.replace(/[\s'’\-◦｜|·]/gu,''),syllables:[]};
 if(!value||/[^a-züê\s'’\-◦｜|·]/u.test(value))return literal;
 const onsets=['hx','ng','zh','ch','sh','b','p','m','f','d','t','n','l','z','c','s','r','j','q','x','y','g','k','h','w'];
 const labials=new Set(['b','p','m','f','w']);
 // A linked source can confirm how many syllables actually bear a tone. This
 // distinguishes an untoned prefix in -axief from an invented ax + ief.
 const counts=new Set(sourceForms.flatMap(form=>String(form).split(/[~～]/u)).map(form=>
  (form.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/gu,char=>String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(char))).match(/[0-9]+/g)||[]).length));
 const expected=counts.size===1?[...counts][0]:null,memo=new Map();
 function parse(start,remaining){
  if(remaining!==null&&remaining<0)return [];
  const key=start+':'+remaining;if(memo.has(key))return memo.get(key);
  let at=start;while(at<value.length&&boundaries.test(value[at]))at++;
  if(at===value.length)return remaining===null||remaining===0?[[]]:[];
  let limit=at;while(limit<value.length&&!boundaries.test(value[limit]))limit++;
  const choices=[],boundary=value.slice(start,at);
  const add=(core,onset,rime,tone,next)=>{
   for(const rest of parse(next,remaining===null?null:remaining-(tone?1:0))){
    choices.push([{boundary,core,onset,rime,tone},...rest]);
    if(choices.length>1)break;
   }
  };
  for(let end=at+1;end<=limit&&choices.length<2;end++){
   const core=value.slice(at,end),onset=onsets.find(on=>core.startsWith(on))||'',rime=core.slice(onset.length);
   if(!/^[aeiouüê]+(?:ng|n|r)?$/u.test(rime))continue;
   if(end<limit&&'xfrv'.includes(value[end]))add(core,onset,rime,value[end],end+1);
   // Consider an untoned prefix before a consonant too. If both readings fit,
   // keep the original comparison key until source evidence resolves them.
   if(choices.length<2&&end<limit&&onsets.some(on=>value.startsWith(on,end)))add(core,onset,rime,'',end);
  }
  memo.set(key,choices);return choices;
 }
 const choices=parse(0,expected);
 if(choices.length!==1||!choices[0].length||choices[0].some(part=>!part.tone))return literal;
 const syllables=choices[0].map(part=>({...part,segment:part.onset+(part.rime==='ie'&&part.onset&&!labials.has(part.onset)?'e':part.rime)}));
 return {key:'syllables:'+JSON.stringify(syllables.map(part=>[part.segment,part.tone==='x'?'v':part.tone])),syllables};
}
function lexicalFormSourceForms(word,notation){
 if(notation.ipaForms?.length)return notation.ipaForms;
 const ids=new Set(notation.attestationIds||[]);
 return ['ipa','brassett'].flatMap(kind=>(word.notations?.[kind]||[])
  .filter(value=>value.attestationIds?.some(id=>ids.has(id))).map(value=>value.text));
}
// Groups Longshan words by equivalent Ye syllables, ignoring written boundaries.
// A word that only has IPA joins its single matching group, if there is one.
function longshanSpellingGroups(words){
 const sound=text=>ipaIdentity(String(text||'')).replace(/[\s\-◦｜|·]/g,'');
 const parent=new Map(words.map(w=>[w.id,w.id]));
 const find=id=>{while(parent.get(id)!==id){parent.set(id,parent.get(parent.get(id)));id=parent.get(id)}return id};
 const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent.set(b,a)};
 const owner=new Map(),soundless=[],bySound=new Map();
 for(const w of words){
  const ipa=[...new Set((w.notations?.ipa||[]).map(v=>sound(v.text)).filter(Boolean))];
  const ye=(w.notations?.ye||[]).filter(v=>v.text&&!v.ambiguous);
  if(!ipa.length)continue;
  if(!ye.length){soundless.push([w,ipa]);continue;}
  // The spelling alone identifies the form; IPA variants of one spelling belong together.
  for(const spell of ye){
   const key=northernLexicalForm(spell.text,lexicalFormSourceForms(w,spell)).key;
   if(owner.has(key))join(owner.get(key),w.id);else owner.set(key,w.id);
  }
  for(const form of ipa){if(!bySound.has(form))bySound.set(form,new Set());bySound.get(form).add(w.id);}
 }
 // IPA-only words: attach where the sound belongs to one spelling group.
 for(const [w,ipa] of soundless){
  for(const form of ipa){
   const roots=new Set([...(bySound.get(form)||[])].map(find));
   if(roots.size===1)join([...roots][0],w.id);
   else if(!roots.size){const key='|'+form;if(owner.has(key))join(owner.get(key),w.id);else owner.set(key,w.id);}
  }
 }
 const groups=new Map(),order=new Map(words.map((w,i)=>[w.id,i]));
 for(const w of words){const root=find(w.id);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(w.id)}
 return [...groups.values()].filter(ids=>ids.length>1).map(ids=>ids.sort((a,b)=>order.get(a)-order.get(b)));
}
// Applies the reviewed same-form synonym groups (scripts/build-longshan-sense-groups.cjs).
function mergeLongshanSpellingGroups(data,mergeGroup,activeWords,normalizeWord){
 if(typeof LONGSHAN_SENSE_GROUPS==='undefined')return;
 for(const ids of LONGSHAN_SENSE_GROUPS)mergeGroup(ids,true);
 const heads=new Set(LONGSHAN_SENSE_GROUPS.map(ids=>ids[0]));
 data.words=activeWords();
 for(const w of data.words)if(heads.has(w.id))normalizeWord(w);
}

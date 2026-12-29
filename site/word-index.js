/* Compact search summaries; complete entries are fetched only when opened. */
'use strict';
const WordIndex=(()=>{
 const unique=values=>[...new Set(values)];
 function rawForms(w){
  const raw=[w.term,...w._ipa];
  for(const mode of Object.keys(w._display))for(const v of w._display[mode])raw.push(v.text);
  return raw;
 }
 const forms=w=>unique(rawForms(w).map(searchNormalize));
 const toneForms=w=>unique(rawForms(w).filter(Boolean).map(normalize));
 const chinese=w=>w.zh?unique(w.zh.split(/[;；/／]/).map(normalize)):[];
 const english=w=>w.en?unique(searchableEnglish(w.en).split(/[;；/／]/).map(normalize)):[];
 const references=(values,base)=>unique(values).map(value=>base.includes(value)?base.indexOf(value):value);
 const restore=(values,makeBase)=>{let base;return values.map(value=>typeof value==='number'?(base??=makeBase())[value]:value);};
 // The build derives substitutions from the canonical normalizer. A numeric
 // reference is emitted only for an exact match. This leaves contextual
 // Unicode transformations and extra aliases as literal strings.
 function fold(text,substitutions){
  let result='';
  for(const c of text)result+=substitutions[c]??c;
  return result;
 }
 function formReferences(values,raw,substitutions){
  const folded=raw.map(text=>fold(text,substitutions));
  return unique(values).map(value=>{
   const direct=raw.indexOf(value);
   if(direct>=0)return direct;
   const index=folded.indexOf(value);
   return index<0?value:-1-index;
  });
 }
 // Nonnegative offsets copy verbatim. -1-i applies precomputed substitutions
 // only to slot i. Older indexes reference deduplicated normalized bases.
 function resolveForms(values,raw,substitutions){
  return values.map(value=>{
   if(typeof value==='string')return value;
   const index=value<0?-1-value:value;
   if(!Number.isInteger(index)||index>=raw.length)throw Error('Invalid spelling reference');
   return value<0?fold(raw[index],substitutions):raw[index];
  });
 }
 function pack(words,wordAliases,{web=false}={}){
  const keys=unique(words.flatMap(Object.keys)).filter(key=>key!=='_search');
  const search={forms:[],tones:[],chinese:[],english:[],glottal:[]};
  if(web){
   const chars=new Set();
   for(const w of words)for(const text of rawForms(w))for(const c of text)chars.add(c);
   search.substitutions={};
   for(const c of chars){
    // Keep an internal separator. Normalizing a space alone would trim it.
    const value=/\s/u.test(c)?' ':searchNormalize(c);
    if(value!==c)search.substitutions[c]=value;
   }
  }
  for(const w of words){
   const s=w._search,raw=web&&rawForms(w);
   search.forms.push(web?formReferences(s.forms,raw,search.substitutions):references(s.forms,forms(w)));
   search.tones.push(references(s.toneForms||[],web?raw:toneForms(w)));
   search.chinese.push(references(s.chinese,chinese(w)));
   search.english.push(references(s.english,english(w)));
   search.glottal.push(s.hasGlottal?1:0);
  }
  return {format:web?3:2,keys,columns:keys.map(key=>words.map(w=>w[key]??null)),search,wordAliases};
 }
 function decoder(payload){
  if(![2,3].includes(payload?.format))throw Error('Invalid word search data');
  const {keys,columns,search:s,format,tables}=payload;
  const count=columns?.[0]?.length;
  if(!Array.isArray(keys)||!keys.length||!Array.isArray(columns)||keys.length!==columns.length||
   !columns.every(column=>Array.isArray(column)&&column.length===count)||
   !['forms','chinese','english','glottal'].every(key=>Array.isArray(s?.[key])&&s[key].length===count)||
   ((s.tones!==undefined||format===3)&&(!Array.isArray(s.tones)||s.tones.length!==count)))throw Error('Incomplete word search data');
  if(format===3&&!s.substitutions)throw Error('Missing spelling substitutions');
  const lookup=keys.map(key=>tables?.[key]);
  function wordAt(i){
   const w={};
   for(let k=0;k<keys.length;k++){
    const key=keys[k],table=lookup[k],cell=columns[k][i],value=table?table[cell]:cell;
    if(value===undefined)throw Error('Invalid word column '+key);
    if(value!==null||key==='_classReview')w[key]=value;
   }
   w._entry=w.id;
   if(format===3){
    const raw=rawForms(w);
    w._search={forms:resolveForms(s.forms[i],raw,s.substitutions),toneForms:restore(s.tones[i],()=>raw)};
   }else{
    // Legacy compact indexes use the same raw forms for both bases.
    let raw,normalized;
    const normalizedForms=()=>{if(!normalized){raw=unique(rawForms(w));normalized=raw.map(normalize);}return normalized;};
    w._search={forms:restore(s.forms[i],()=>unique(normalizedForms().map(searchNormalizeNormalized)))};
    if(s.tones)w._search.toneForms=restore(s.tones[i],()=>unique(normalizedForms().filter((_,n)=>raw[n])));
   }
   w._search.chinese=restore(s.chinese[i],()=>chinese(w));
   w._search.english=restore(s.english[i],()=>english(w));
   // The offline serializer explicitly materializes the same token set.
   w._search.englishWords=null;w._search.hasGlottal=!!s.glottal[i];
   return w;
  }
  return {count,wordAt};
 }
 function unpack(payload){
  if(Array.isArray(payload?.words))return payload;
  const {count,wordAt}=decoder(payload);
  return {words:Array.from({length:count},(_,i)=>wordAt(i)),wordAliases:payload.wordAliases};
 }
 return {pack,unpack,decoder};
})();

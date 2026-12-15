// Web-only candidate policy. The shared engine still supplies fuzzy matches,
// contextual predictions and generated grammatical forms.
function createWebCandidatePolicy(wordData, glossData, alternateReadings){
  const byId=new Map(), byPlain=new Map(), frequencies=new Map(), byGloss=new Map();
  const hanRows=new Map(), hanKeys=new Map(), keyGlosses=new Map(), hanFrequency=new Map();
  const primaryKeys=new Map(), standardKeys=new Map(), phrases=[], readingEvidence=new Map();
  const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/u\u0308/g,'v').replace(/\p{M}/gu,'').replace(/['\s-]/g,'');
  const hanText=s=>/^[\p{Script=Han}〇]+$/u.test(s);
  // Same boundaries as the shared reverse-lookup index, with parentheses
  // omitted for matching; preserve the full, ordered source definition.
  function glossParts(value){
    const parts=[],seen=new Set();let part='',depth=0;
    const flush=()=>{const s=part.trim();if(s&&!seen.has(s)){seen.add(s);parts.push(s)}part=''};
    for(const ch of String(value||'')){
      if(ch==='（'||ch==='(')depth++;
      else if(depth&&(ch==='）'||ch===')'))depth--;
      else if(!depth){if(/[、，,；;／/]/u.test(ch))flush();else part+=ch}
    }
    if(!depth)flush();return parts;
  }
  function link(key,han){
    key=normalize(key);if(!key||!hanText(han))return;
    if(!keyGlosses.has(key))keyGlosses.set(key,new Set());
    keyGlosses.get(key).add(han);
    if(!hanKeys.has(han))hanKeys.set(han,new Set());
    hanKeys.get(han).add(key);
    if(!standardKeys.has(han))standardKeys.set(han,new Set());
    standardKeys.get(han).add(key);
  }
  for(const line of wordData.split('\n')){
    const [id,word,key,meaning,han,aliases,variants,freq,kind,short,plain,diacritic,units,roman,presentation]=line.split('\t');
    if(kind==='zh'){
      const frequency=Number(freq)||0;
      hanRows.set(han,{han,frequency});hanFrequency.set(han,frequency);
      // Standard Mandarin, rather than regional approximations, defines
      // the exact reverse-lookup bucket. Regional aliases still rank loans.
      link(word,han);if(key&&key!==word)link(key,han);
      primaryKeys.set(han,normalize(word));
      if(Array.from(han).length>1)phrases.push({han,key:normalize(word),frequency});
      for(const alias of (roman||'').split(' ')){
        const k=normalize(alias);if(k)hanKeys.get(han)?.add(k);
      }
      continue;
    }
    if(!['tujia','phonetic','phrase'].includes(kind))continue;
    const row={id,word,meaning,han,short,plain,diacritic,units,frequency:Number(freq)||0,loan:presentation==='plainHanLoan',parts:glossParts(meaning)};
    byId.set(id,row);
    const k=normalize(plain||word);if(!byPlain.has(k))byPlain.set(k,[]);byPlain.get(k).push(row);
    frequencies.set(word,Math.max(frequencies.get(word)||0,row.frequency));
    if(!word.startsWith('-'))for(const gloss of row.parts.filter(hanText)){
      if(!byGloss.has(gloss))byGloss.set(gloss,[]);
      byGloss.get(gloss).push(row);
    }
  }
  for(const line of glossData.split('\n')){
    const [han,key]=line.split('\t');if(hanText(han)&&key){link(key,han);if(!primaryKeys.has(han))primaryKeys.set(han,normalize(key));}
  }
  for(const [key,chars] of Object.entries(alternateReadings))for(const han of Array.from(chars))link(key,han);
  // Only promote secondary readings which are supported by the same
  // frequency-ranked modern Mandarin phrase vocabulary. Otherwise retain
  // them as lower-priority input aliases (pypinyin also lists rare readings).
  for(const phrase of phrases){
    const chars=Array.from(phrase.han);
    if(!chars.some(ch=>standardKeys.get(ch)?.size>1))continue;
    let solutions=[];
    function align(i,offset,readings){
      if(solutions.length>1)return;
      if(i===chars.length){
        if(offset===phrase.key.length)solutions.push(readings);
        return;
      }
      for(const key of standardKeys.get(chars[i])||[]){
        if(phrase.key.startsWith(key,offset))align(i+1,offset+key.length,[...readings,key]);
      }
    }
    align(0,0,[]);
    if(solutions.length!==1)continue;
    solutions[0].forEach((key,i)=>{
      if(primaryKeys.get(chars[i])===key)return;
      const id=key+'\0'+chars[i];
      readingEvidence.set(id,Math.max(readingEvidence.get(id)||0,phrase.frequency));
    });
  }
  function glossPriority(key,han){
    const freq=hanFrequency.get(han)||0;
    if(primaryKeys.get(han)===key)return freq;
    const evidence=readingEvidence.get(key+'\0'+han);
    return evidence?Math.min(freq||evidence,evidence+65):-1;
  }
  const commonChars=new Set([...hanRows.values()].filter(r=>Array.from(r.han).length===1)
    .sort((a,b)=>b.frequency-a.frequency||a.han.codePointAt(0)-b.han.codePointAt(0)).slice(0,3000).map(r=>r.han));
  function rare(form){return Array.from(form||'').length===1&&hanText(form)&&!commonChars.has(form)}
  function loanLike(row,gloss){
    if(!row)return false;
    if(row.loan)return true;
    // This is a conservative ranking signal, NOT an etymological annotation.
    // For a single-character Chinese equivalent, a matching standard/local
    // Han reading is likely a literal loan. Do not penalize unrelated senses
    // of the same Tujia homophone.
    const key=normalize(row.plain||row.word);
    return Array.from(gloss||'').length===1&&hanText(gloss)&&!!hanKeys.get(gloss)?.has(key);
  }
  function choiceLoan(choice){
    if(choice.loan)return true;
    const gloss=glossParts(choice.short||choice.meaning)[0];
    const id=choice.ids||choice.id||'';
    const row=byId.get(id);
    if(row)return loanLike(row,gloss);
    return false;
  }
  function senseRank(row,gloss){
    const pos=row.parts.indexOf(gloss);
    return pos===0?(row.parts.length>1?3:2):pos>0?1:0;
  }
  function hanRanges(row){
    let offset=0;const ranges=[];
    for(const unit of (row.units||'').split('|')){
      if(Array.from(unit).length===2&&hanText(unit))ranges.push(offset,offset+unit.length);
      offset+=unit.length;
    }
    return ranges;
  }
  function reverse(input,mode,style,original=[]){
    if(!/^[a-z]+$/i.test(input.trim()))return original;
    const key=normalize(input),matched=keyGlosses.get(key);
    if(!matched)return original;
    const groups=[];
    for(const gloss of [...matched].sort((a,b)=>glossPriority(key,b)-glossPriority(key,a))){
      const entries=[];
      for(const row of byGloss.get(gloss)||[]){
        const form=mode===1?row.han:style===0?row.word:row.diacritic||row.word;
        if(!form)continue;
        entries.push({row,form,gloss,loan:loanLike(row,gloss)});
      }
      entries.sort((a,b)=>Number(a.loan)-Number(b.loan)||Number(rare(a.form))-Number(rare(b.form))||
        senseRank(b.row,gloss)-senseRank(a.row,gloss)||
        (frequencies.get(b.row.word)||0)-(frequencies.get(a.row.word)||0)||
        b.row.frequency-a.row.frequency);
      if(entries.length)groups.push(entries);
    }
    // One representative per Chinese sense before repeating it, separately
    // for normal entries, likely loans, and uncommon single Han characters.
    const ordered=[],seen=new Set(),nativeById=new Map();
    for(const c of original)nativeById.set([c.ids,c.form,c.short].join('\0'),c);
    for(const level of [0,1,2]){
      const buckets=groups.map(g=>g.filter(e=>(rare(e.form)?2:e.loan?1:0)===level)
        .filter((e,i,a)=>a.findIndex(x=>x.form===e.form)===i));
      const max=Math.max(0,...buckets.map(b=>b.length));
      for(let i=0;i<max;i++)for(const bucket of buckets){
        const e=bucket[i];if(!e)continue;
        const signature=e.form+'\0'+e.gloss;if(seen.has(signature))continue;seen.add(signature);
        const existing=nativeById.get([e.row.id,e.form,e.gloss].join('\0'));
        // The index contains the actual packaged lexeme and its written units.
        // If the capped native result omitted it, recover only this exact
        // record; do not fabricate a syllable-history key.
        ordered.push({...existing,form:e.form,meaning:e.row.meaning,short:e.gloss,ids:e.row.id,
          kind:0,syllable:false,loan:false,rankingLoan:e.loan,length:input.length,
          sound:existing?.sound||'',hanSenseId:existing?.hanSenseId||'',ranges:mode===1?hanRanges(e.row):[]});
      }
    }
    for(const c of original){
      const signature=c.form+'\0'+c.short;
      if(!seen.has(signature)){seen.add(signature);ordered.push(c);}
    }
    return ordered;
  }
  function alternateHan(input,existing){
    if(!/^[a-z]+$/i.test(input.trim()))return [];
    const matched=alternateReadings[normalize(input)]||'';
    const seen=new Set(existing.filter(c=>c.kind===1&&c.length===input.length).map(c=>c.form));
    const out=[];
    for(const han of Array.from(matched).sort((a,b)=>glossPriority(normalize(input),b)-glossPriority(normalize(input),a))){
      if(!hanRows.has(han)||seen.has(han))continue;
      seen.add(han);
      out.push({form:han,meaning:'',short:'',ids:'',sound:'',hanSenseId:'',kind:1,syllable:false,loan:false,length:input.length,ranges:[]});
    }
    return out;
  }
  function tier(item,length){
    if(rare(item.form))return 6;
    if(item.rankingLoan||choiceLoan(item))return 5;
    const full=item.consumed===length;
    if(item.kind===0&&!item.syllable&&full&&['exact','reverse','hand-match'].includes(item.source))return 0;
    if(item.kind===0&&item.syllable&&full&&item.source==='exact')return 1;
    if(item.kind===1&&full)return 2;
    if(item.kind===0)return 3;
    if(item.kind===1)return 4;
    return 0;
  }
  function sort(items,length,diversify,input=''){
    const buckets=Array.from({length:7},()=>[]);
    for(const item of items)buckets[tier(item,length)].push(item);
    // Full Mandarin fallback characters use the existing wordfreq values.
    const key=normalize(input);
    const priority=han=>key&&standardKeys.get(han)?.has(key)?glossPriority(key,han):(hanFrequency.get(han)||0);
    buckets[2].sort((a,b)=>priority(b.form)-priority(a.form));
    return buckets.flatMap((bucket,i)=>diversify&&(i===0||i===3)?diversify(bucket):bucket);
  }
  return {reverse,alternateHan,choiceLoan,sort,rare,tier,commonChars,hanFrequency,glossPriority};
}

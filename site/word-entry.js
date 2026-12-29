/* Notes and translations travel with the selected entry. */
'use strict';
// Attach the analysis to the displayed spelling, including the headword.
function southernVariantForm(form,mode=southernDisplay){
 const text=String(form||'');
 if(!text.includes('|'))return text.normalize('NFC');
 const [accent,poj]=text.split('|');
 return (mode==='poj'?poj:accent).normalize('NFC');
}
function wordEntryVariants(w){
 const roles=new Map(),south=typeof isSouthernWord==='function'&&isSouthernWord(w);
 for(const [role,forms] of Object.entries(w.lexicalToneVariants||{})){
  for(const form of forms){
   const text=(south?southernVariantForm(form):spellingDisplay==='accent'?yeToAccent(form):form).normalize('NFC');
   if(!roles.has(text))roles.set(text,role);
  }
 }
 return roles;
}
// Match complete readings, never zip independently sorted IPA and spelling lists.
function entryReadingGroups(w,values,mode,ipa=wordIPA(w)){
 const key=s=>String(s).normalize('NFC').replace(/[\s|｜◦'’]/gu,'');
 const phones=new Map(ipa.flatMap(p=>p.split(/[~～/／]/)).map(p=>p.trim()).filter(Boolean).map(p=>[key(p),p]));
 const groups=values.map(v=>({...v,ipa:[]}));
 if(!groups.length)return groups;
 const north=!isSouthernWord(w);
 const byForm=new Map(groups.map(g=>[key(g.text),g]));
 const link=(g,p)=>{const raw=phones.get(key(p));if(g&&raw&&!g.ipa.includes(raw))g.ipa.push(raw)};
 if(north){
  for(const p of phones.values()){
   const r=convertNotation(p,'brassett-phonetic');
   for(const row of r.rows||[]){
    if(!row.ipa||key(normalizeIPA(row.ipa))!==key(p))continue;
    const spelling=displayBrassett(row.brassett,mode);
    link(byForm.get(key(spelling)),p);
   }
  }
 }
 for(const g of groups)for(const p of g.ipaForms||[])link(g,p);
 // Some reviewed forms carry the witness ID but no explicit ipaForms.
 if(north&&w.notations){
  const evidence=new Map();
  for(const row of w.notations.ipa||[]){
   const forms=row.text.split(/[~～/／]/);
   if(forms.length!==1)continue;
   for(const id of row.attestationIds||[]){
    if(!evidence.has(id))evidence.set(id,new Set());
    evidence.get(id).add(normalizeIPA(row.text));
   }
  }
  for(const v of notationValues(w,'ye')){
   const g=byForm.get(key(mode==='ye'?v.text:accentForNotation(w,v)));
   if(!g)continue;
   for(const p of v.ipaForms||[])link(g,p);
   if(v.ipaForms?.length||v.ambiguous)continue;
   for(const id of v.attestationIds||[]){
    const set=evidence.get(id);if(set?.size===1)link(g,[...set][0]);
   }
  }
 }
 // Match a source-only transcription only when exactly one displayed form
 // has the same syllables and tone categories in the northern conventions.
 if(north){
  const comparable=p=>longshanDisplayIPA(key(p)).replaceAll('iɛ','ie').replace(/([sz]|tsʰ?)i(?=[⁰¹²³⁴⁵⁶⁷⁸⁹])/gu,'$1ɿ');
  for(const p of phones.values()){
   if(groups.some(g=>g.ipa.includes(p)))continue;
   const matches=groups.filter(g=>g.ipa.some(q=>comparable(q)===comparable(p)));
   if(matches.length===1)link(matches[0],p);
  }
 }
 if(groups.length===1&&phones.size===1)link(groups[0],[...phones.values()][0]);
 return groups;
}
// Accent spellings preserve the 33/31 distinction that Ye spelling obscures at Wanmipo.
function entryPoint(label){
 return label.includes('沙沙')?'60823':label.includes('保靖厦')?'60756':label.includes('泸溪')?'60824':'longshan';
}
function entryRepresentative(spelling,point){
 if(typeof ENTRY_PHONES==='undefined'||!spelling)return '';
 const table=ENTRY_PHONES[point];
 const read=word=>{
  const best=Array(word.length+1).fill(null);
  best[word.length]={syllables:[],unmarkedBoundaries:0};
  for(let i=word.length-1;i>=0;i--){
   // Pinyin marks internal vowel onsets and the n + g boundary with an apostrophe.
   const initial=word[i].normalize('NFD')[0];
   const unmarkedBoundary=i>0&&(/[aeiouüıê]/u.test(initial)||(word[i-1]==='n'&&initial==='g'))?1:0;
   for(let j=Math.min(word.length,i+12);j>i;j--){
    const syllable=table[word.slice(i,j)],rest=best[j];
    if(typeof syllable!=='string'||!rest)continue;
    if(point==='longshan'&&(i||j<word.length)&&!/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(syllable))continue;
    const candidate={syllables:[syllable,...rest.syllables],unmarkedBoundaries:unmarkedBoundary+rest.unmarkedBoundaries};
    const current=best[i];
    if(!current||candidate.syllables.length<current.syllables.length||
       (candidate.syllables.length===current.syllables.length&&candidate.unmarkedBoundaries<current.unmarkedBoundaries))best[i]=candidate;
   }
  }
  return best[0]?.syllables.join('')||'';
 };
 const units=spelling.normalize('NFC').toLowerCase().split(/[-\s'’·]+/).filter(Boolean).map(read);
 return units.every(Boolean)?units.join(''):'';
}
function reviewedEntryIPA(w){
 // Ye collapses several finals and cannot recover the original tone system.
 // Keep the reviewed source reading on single-witness entries (e.g. miẽ⁵⁵).
 const witness=w.attestations?.length===1?w.attestations[0]:null;
 const reviewed=witness && (witness.id?.startsWith('baojing-shilu-') &&
   (witness.originalTerm||/iẽ|iuŋ|uo|uẽ/u.test(witness.term)) ||
   witness.id?.startsWith('li2021-') && witness.correctionStatus ||
   witness.id?.startsWith('han-tujia-') && (witness.dictionarySource?.previousIPA||witness.dictionarySource?.printedIPA));
 if(!w._reviewedReading && !reviewed)return '';
 const ipa=wordIPA(w);
 return ipa.length===1?ipa[0]:'';
}
function entryPronunciation(w,groups){
 const reviewed=reviewedEntryIPA(w);
 if(reviewed && groups.length===1)return reviewed;
 const accent=w._display?.accent||(!isSouthernWord(w)?groups.map(g=>({text:spellingDisplay==='ye'?yeToAccent(g.text):g.text})):groups);
 const point=entryPoint(wordVarietyInfo(w).label);
 const main=entryRepresentative(accent[0]?.text,point);
 return main||defaultWordIPA(w,groups[0]?.ipa?.[0]||'');
}
function entryHeadIPA(w,groups){
 const p=entryPronunciation(w,groups);
 return p?`<span class="word-ipa entry-main-ipa" title="代表音，原记音见出处" data-script="ipa">${ipaReadingHTML(p)}${formHeadwordHTML(w,p)}</span>`:'';
}
function wordEntryReadingsHTML(w,roles,groups){
 const main=entryPronunciation(w,groups),seen=new Set(),items=[];
 const add=(v,head=false,index=-1)=>{
  const text=v.text.normalize('NFC');
  if(seen.has(text))return;seen.add(text);
  const ipa=[...(v.ipa||[])];
  if(!head&&index>=0){
   const readings=new Set(ipa.map(p=>normalizeIPA(p).replace(/\s+/g,'')));
   const witnesses=new Set((w.notations?.ipa||[]).filter(r=>readings.has(normalizeIPA(r.text).replace(/\s+/g,''))).flatMap(r=>r.attestationIds||[]));
   const places=new Set((w.attestations||[]).filter(a=>witnesses.has(a.id)).map(a=>entryPoint(wordVarietyInfo(a).label)));
   const point=places.size===1?[...places][0]:entryPoint(wordVarietyInfo(w).label);
   const accent=w._display?.accent?.[index]?.text||(!isSouthernWord(w)&&spellingDisplay==='ye'?yeToAccent(text):text);
   const rep=entryRepresentative(accent,point);
   if(rep&&!ipa.includes(rep))ipa.unshift(rep);
  }
  if(head&&ipa.length<=1&&(!ipa.length||defaultWordIPA(w,ipa[0])===main))return;
  const form=`<span class="notation-form" lang="tji" data-script="transliteration">${loanSpellingHTML(w,v)}</span>`;
  const readings=ipa.map(p=>ipaReadingHTML(p)+formHeadwordHTML(w,p)).join(' · ');
  items.push(`<div class="entry-pair">${form}${readings?` <span class="word-ipa" data-script="ipa">${readings}</span>`:''}</div>`);
 };
 groups.forEach((v,i)=>add(v,i===0,i));
 for(const text of roles.keys())add({text});
 const note=groups.some(v=>v.ambiguous)?'<small class="tiny">多种候选</small>':'';
 return (items.length?`<dl class="entry-readings"><dt>记音变体</dt><dd>${items.join('')}</dd></dl>`:'')+note;
}
function exampleChinese(text){
 // Remove alignment gaps in Chinese while keeping spaces within Latin phrases.
 return String(text||'').trim().replace(/([\p{Script=Han}，。！？、；：“”‘’（）《》])\s+|\s+(?=[\p{Script=Han}，。！？、；：“”‘’（）《》])/gu,'$1');
}
function exampleSources(w){
 const result=new Map();
 if(!w.examples?.length)return result;
 const sources=new Map(w.attestations.map(a=>[a.id,a.source]));
 for(const example of w.examples){
  // IDs stay with the printed example when it moves to another numbered sense.
  const source=example.source||sources.get(example.id.replace(/-ex-\d+$/,''))||
   (example.id.startsWith('han-tujia-')?'129i49OLgzuSONFwWnK20mUjMJ5vH86FF':'');
  if(!source||!example.forms.some(f=>f.originalYe||f.originalIPA))continue;
  const id=canonicalSource(source);
  if(!result.has(id))result.set(id,[]);
  result.get(id).push(example);
 }
 return result;
}
function citationExamplesHTML(examples){
 if(!examples.length)return '';
 const rows=examples.map(e=>{
  const originals=e.forms.filter(f=>f.originalYe||f.originalIPA).map(f=>
   `<span lang="tji" data-script="${f.originalIPA?'ipa':'transliteration'}" data-ui-content>${E(f.originalYe||f.originalIPA)}</span>`).join('<br>');
  const page=e.page?`<small data-ui-english="p. ${E(e.page)}">第 ${E(e.page)} 页</small>`:'';
  return `<li><div class="citation-example-label"><span lang="zh" data-ui-content>${E(exampleChinese(e.zh))}</span>${page}</div><div class="citation-original">${originals}</div></li>`;
 }).join('');
 return `<div class="citation-examples"><strong data-ui-english="Original example transcriptions">例句原记音</strong><ol>${rows}</ol></div>`;
}
function exampleFormsHTML(example){
  const forms=example.forms.filter(form=>form.ye||form.originalYe||form.ipa);
  if(!forms.length)return '';
  return forms.map(form=>{
   if(!form.ye&&!form.originalYe)return `<p lang="tji" data-script="ipa" data-ui-content>/${E(form.ipa)}/</p>`;
   const text=form.ye||form.originalYe;
   return `<p lang="tji" data-script="transliteration" data-ui-content>${E(spellingDisplay==='accent'?yeToAccent(text):text)}</p>`;
  }).join('');
}
function wordEntryExamplesHTML(w){
 const items=(w.examples||[]).map(example=>{
  const readings=exampleFormsHTML(example);
  if(!readings)return '';
  return `<li>${readings}${example.zh?`<p lang="zh" class="word-example-meaning" data-ui-content>${E(exampleChinese(example.zh))}</p>`:''}</li>`;
 }).filter(Boolean);
 if(!items.length)return '';
 const list=rows=>`<ul role="list">${rows.join('')}</ul>`;
 const extra=items.length-2;
 const rest=extra>0?`<details class="extended"><summary data-ui-english="Show ${extra} more ${extra===1?'example':'examples'}">展开其余 ${extra} 条例句</summary>${list(items.slice(2))}</details>`:'';
 return `<section class="word-entry-examples"><h3>例句</h3>${list(items.slice(0,2))}${rest}</section>`;
}
function wordEntryCopy(w){
 const form=document.querySelector('#detail-body .word-entry-form');
 const readings=[...form.querySelectorAll('dt')].map(dt=>dt.textContent+' '+dt.nextElementSibling.innerText);
 return [[form.querySelector('h1').textContent,form.querySelector('.entry-main-ipa')?.textContent].filter(Boolean).join(' '),wordVarietyInfo(w).label,w.zh,w.en,...readings,
  'https://tujia.biz/'+wordSharePath(w.id)].filter(Boolean).join('\n');
}
function wordEntryNotesList(w){
 return w?._entryNotes||(typeof editorialNotesFor==='function'?editorialNotesFor(w):w?.editorialNotes||[]);
}
function wordEntryIsHistoryNote(n){
 return !!(n&&(n.kind==='借词来源'||n.kind==='词源比较'||String(n.id||'').startsWith('chinese-loan-')));
}
function wordEntryFormatNotes(notes,extraClass=''){
 const seen=new Set();
 const unique=(notes||[]).filter(n=>{
  if(!n||n.id==='site-pos-inference')return false;
  const key=[n.kind||'',n.text||'',n.literalMeaning||'',n.originalMeaning||''].join('\0');
  if(seen.has(key))return false;seen.add(key);return true;
 });
 if(!unique.length)return '';
 return `<div class="editorial-notes${extraClass?' '+extraClass:''}">${unique.map(n=>`<p class="editorial-note-row">${n.kind?`<strong class="editorial-note-kind">${E(n.kind)}</strong> `:''}<span class="editorial-note-text">${E(n.text)}</span></p>${n.literalMeaning?`<p class="editorial-note-sub">字面义：${E(n.literalMeaning)}</p>`:''}${n.originalMeaning?`<p class="editorial-note-sub">来源释义：${E(n.originalMeaning)}</p>`:''}`).join('')}</div>`;
}
function wordEntryNotesHTML(w){
 if(!w._entryNotes)return typeof editorialNotesHTML==='function'?editorialNotesHTML(w):'';
 const notes=w._entryNotes;if(!notes.length)return '';
 return `<section class="editorial-notes"><h3>编者注</h3>${notes.map(n=>`<p>${n.kind?`<strong>${E(n.kind)}</strong>　`:''}${E(n.text)}</p>${n.literalMeaning?`<p>字面义：${E(n.literalMeaning)}</p>`:''}${n.originalMeaning?`<p>来源释义：${E(n.originalMeaning)}</p>`:''}`).join('')}</section>`;
}
function wordEntryHistoryNotesHTML(w){
 return wordEntryFormatNotes(wordEntryNotesList(w).filter(wordEntryIsHistoryNote),'weh-etym-notes');
}
function wordEntryReadingNotesHTML(w){
 return wordEntryFormatNotes(wordEntryNotesList(w).filter(n=>!wordEntryIsHistoryNote(n)),'reading-notes');
}

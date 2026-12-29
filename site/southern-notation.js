// Southern Tujia spelling, agreed 2026-10-20. Never apply these rules to Northern data.
// POJ c/ch/s spell dental and alveolo-palatal correspondences alike; retain source IPA.
// This is an orthographic merger, not a claim of strict complementary distribution.
const SOUTH_ONSETS={
 'tɕʰ':['q','ch'],'tsʰ':['c','ch'],'pʰ':['p','ph'],'tʰ':['t','th'],'kʰ':['k','kh'],
 'dʑ':['jj','j'],'dz':['zz','j'],'tɕ':['j','c'],'ts':['z','c'],
 'p':['b','p'],'t':['d','t'],'k':['g','k'],'b':['bb','b'],'d':['dd','d'],'g':['gg','g'],
 'm':['m','m'],'n':['n','n'],'ɲ':['ni','ni'],'ȵ':['ni','ni'],'ŋ':['ng','ng'],
 'f':['f','f'],'s':['s','s'],'z':['r','r'],'ɕ':['x','s'],'ʑ':['y','y'],
 'x':['h','h'],'ɣ':['hx','gh'],'ħ':['h','h'],'ʕ':['h','h'],
 'l':['l','l'],'w':['w','w'],'j':['y','y'],'ʔ':["'","'"],'':['','']
};
const SOUTH_RIMES={
 'i':'i','e':'e','a':'a','o':'o','u':'u','y':'ü','ɯ':'eu','ʉ':'eu','ɨ':'ıi','ɿ':'rı',
 'ei':'ei','ai':'ai','au':'au','ao':'au','aɨ':'au','aɯ':'au',
 'ie':'ie','ɨe':'e','ɯe':'e','ia':'ia','io':'io','iu':'iu','iɯ':'ieu','iʉ':'ieu',
 'iau':'iau','iaɨ':'iau','iaɯ':'iau','ue':'ue','ua':'ua','uei':'uei','ui':'uei','uai':'uai','uo':'uo',
 'ye':'üe','ya':'üa','yi':'üi',
 'ĩ':'in','ẽ':'en','ã':'an','õ':'on','ũ':'un','ỹ':'ün',
 'iã':'ian','iõ':'ion','uẽ':'uen','uã':'uan','uĩ':'uin','yĩ':'üin','yã':'üan','yẽ':'üen'
};
const SOUTH_TONES={'55':'\u0304','33':'','35':'\u0301','21':'\u0300','13':'\u030c'};
const SOUTH_ORDER=Object.keys(SOUTH_ONSETS).sort((a,b)=>b.length-a.length);
const SOUTH_PINYIN_RULES='调号拼音中，/j/、/ʑ/ 以及元音起首的 /i/、/i…/ 都写 y 声母，如 /i/ → yi、/ie/ → ye、/ia/ → ya。调号拼音 j、q、x（含浊音 jj）后补足 i，如 je → jie、qa → qia、xon → xion；已有 i 或 ü 不重复添加。两套拼写中，y 后的 i 在另一个元音前省去，如 yia → ya、yie → ye、yio → yo、yieu → yeu；yi、yin 保留 i。白话字 /j/ 起首的相应形式写 ia、ie、io、ieu。下表为基础对应，/i、ei、ɨ/ 的来源差异另列。';
const SOUTH_SOURCE_RIME_RULES='Tian 86 南部：调号拼音与白话字共用韵母，/i/ 写 i，/ei/ 写 ei；/ɨ/ 在 /k、kʰ、g、ŋ、x、ɣ/ 后写 i，其他位置写 ıi。中国语保泸溪：/t、d/ 后的 /ɨ/ 在两套拼写中写 ei；/k、kʰ、g、x、ɣ、ħ、ʕ/ 后写 i，其他位置写 ıi。';
const SOUTH_APICAL_RULES='舌尖元音在调号拼音中写 i，在白话字中写 rı。例如 /ts、tsʰ、dz、s、z/ 后的舌尖元音，调号拼音写 zi、ci、zzi、si、ri，白话字写 crı、chrı、jrı、srı、rı。白话字的 ı 不带点，声调直接加在 ı 上：rı̄、rı、rı́、rı̀、rı̌；声母 r 与韵母 rı 相接时只写一个 r。Tian 86 的 /i/ 按来源对应，在两套拼写中都写 i。其他来源中，上述声母后记作 /i/ 或直接记作 /ɿ/ 的舌尖元音按此规则拼写；原始 IPA 保留各来源的记法。';
const SOUTH_DOTLESS_I_RULES='ıi 表示一个元音 /ɨ/，首字母为无点 ı，声调标在第二个 i 上：ıī、ıi、ıí、ıì、ıǐ。白话字的 cıi、chıi、sıi 与 ci、chi、si 区分；ıi 不触发 i、ü 前的腭化读法。搜索时也可输入 ii。';
function southernRimeRows(){return Object.entries(SOUTH_RIMES).map(([ipa,rime])=>[ipa,rime==='rı'?'i':rime,rime])}
function southernSourceRimeRows(){return [
 ['Tian 86','i','全部','i','i'],['Tian 86','ei','全部','ei','ei'],
 ['Tian 86','ɨ','k、kʰ、g、ŋ、x、ɣ','i','i'],['Tian 86','ɨ','其他声母或零声母','ıi','ıi'],
 ['中国语保 · 泸溪','ɨ','t、d','ei','ei'],['中国语保 · 泸溪','ɨ','k、kʰ、g、x、ɣ、ħ、ʕ','i','i'],['中国语保 · 泸溪','ɨ','其他声母或零声母','ıi','ıi'],
 ['李敬忠 2000','ᴇ / iᴇ / ᴇ̃ / ũ','全部','e / ie / en / on','e / ie / en / on'],
 ['李敬忠 2000','æ̃ / iæ̃ / uæ̃ / yæ̃','全部','an / ian / uan / üan','an / ian / uan / üan'],
 ['向亮（南部）','ᴇ','全部','ai','ai'],
 ['向亮（南部）','aŋ/an、iaŋ/ian、oŋ/ũ、ioŋ','全部','an、ian、on、ion','an、ian、on、ion'],
 ['张军 2006（婆落寨）','oʉ / ioʉ、aʉ / iaʉ','全部','eu / ieu、au / iau','eu / ieu、au / iau'],
 ['张军 2006（婆落寨）','yei、ɨi / ii、ũ / iũ','全部','ü、同 /ɨ/、on / ion','ü、同 /ɨ/、on / ion'],
 ['张军 2006（婆落寨）','æ̃ / iæ̃ / uæ̃ / yæ̃','全部','an / ian / uan / üan','an / ian / uan / üan'],
 ['中国语保泸溪及其他非 Tian 86 来源','i','ts、tsʰ、dz、s、z（舌尖元音）','i','rı'],
 ['南部各来源','ɿ','全部','i','rı'],
 ['其他南部来源','ɨ','k、kʰ、g、x、ɣ、ħ、ʕ','i','i'],['其他南部来源','ɨ','其他声母或零声母','ıi','ıi']
]}
const SOUTH_BOOK_SOURCES=new Set(['luxi-li-2000','nanbu-xiang','zhang-jun-2006']);
const SOUTH_BOOK_MERGE_ROWS=[
 ['三书共有','m̩；词首 ʔ；h / ħ / ʕ','mu；省略（词内元音前补 \'）；h','成音节鼻音弱化与喉部记号归并；原书 IPA 保留'],
 ['李敬忠 2000','54 → 55（ā）；34 → 35（á）；23/12 → 13（ǎ）','五调归并','原书说明高平 55 实读 [54/53]，高升 35 实读 [24]'],
 ['向亮（南部）','53/51 → 55（ā）；31 → 55（ā）；55/33 → 33（不标调）','五调校准','对照同村语保与简志：原表 53 对应高平 55，55 对应中平 33，多音节 31 多对应 55（单音节“我、平”为 33）'],
 ['向亮（南部）','tʃ/tʃʰ/ʃ → tɕ/tɕʰ/ɕ；t̬h/k̬h/t̬ → tʰ/kʰ/t','舌面音／清送气音','i、y 前舌叶自由变读及 21 调浊化倾向不立独立音位'],
 ['张军 2006（婆落寨）','53 → 55（ā）；45 → 35（á）；13 保留（ǎ）','五调归并','原书说明 53 含 [55、53] 变体，45 实读 [445]；13 与 45 有最小对立']
];
const SOUTH_TONE_VARIANT_ROWS=[
 ['13 + 55 ↔ 21 + 55','高平调前低调异化／中和','雾 zǎuzī ↔ zàuzī；田 sǐddiē ↔ sìddiē；竹笋 ǎnī ↔ ànī；虱 ǎsī ↔ àsī'],
 ['21 + 21 ↔ 21 + 13 / 13 + 21','双低调连读异化','叶 àhxè ↔ àhxě；新 àxì ↔ àxǐ；白菜 bècài ↔ bècǎi；铅笔 yüànbì ↔ yüǎnbì'],
 ['35 ↔ 13（含 X+35 ↔ X+13）','升调记音分合','雨 ré ↔ rě；水 cé ↔ cě；字 mucí ↔ mucǐ；上 aléu ↔ alěu（张军将 [24] 升调归入 13）'],
 ['35 + 35 → 13 + 35；35 + 21 ↔ 13 + 21','升调前音节降化','没吃 hxé + mié → hxěmié；水果 súbbù ↔ sǔbbù；冷水 céwū ↔ cěwū'],
 ['33 + 21 / 55 + 21 ↔ 33 + 33 / 55 + 33','词尾弱化与中平／低降中和','乡下 xiandè ↔ xiande；爪 zāuzì ↔ zāuzi；公鸡 qībbò ↔ qībbo'],
 ['33 + X ↔ 55 + X','首音节高平与中平交替','衣服 xidí ↔ xīdí；以后 mekè ↔ mēkè；弟弟 angó ↔ āngó']
];
const SOUTH_BOOK_RULES='新接入南部文献在转换时合并语流与记音变体（如成音节 m̩ → mu、零声母 /y…/ → yü…、后高鼻化 ũ → on）。声韵相同且汉义同源的词形，除完全同调归并外，亦按文献归纳的六类规则声调变体归入同一词条并并列显示各记音调值（连读变调方向明确者标出底层词形与表层变体，跨文献记录差异并列保留），词条出处完整保留各书原始 IPA。';
function splitSouthernBookReadings(raw){
 let s=plainTones(String(raw??'')).normalize('NFC');
 s=s.replace(/[（(][^）)]*[\u4e00-\u9fff][^）)]*[）)]/gu,' ').replace(/[①②③④⑤⑥⑦⑧⑨⑩“”〈〉]/gu,'');
 s=s.replace(/P([ʻʰa-z])/gu,(_,rest)=>'p'+rest).replaceAll('ʻ','ʰ').replaceAll('’','ʰ');
 return s.split(/或|[/／|｜;；]/u).map(part=>part.replace(/[\u4e00-\u9fff].*$/u,'').replace(/[()（）]/gu,' ').trim()).filter(part=>/[0-9]/.test(part));
}
function prepSouthernBookReading(raw,source){
 let s=normalizeIPAAspiration(plainTones(String(raw??'')).normalize('NFC').replaceAll('ʻ','ʰ'));
 if(source==='luxi-li-2000'){
  s=s.replaceAll('iᴇ̃','iẽ').replaceAll('iᴇ','ie').replaceAll('ᴇ̃','ẽ').replaceAll('ᴇi','ei').replaceAll('ᴇ','e');
  s=s.replace(/54\b/g,'55').replace(/23\b/g,'13').replace(/34\b/g,'35').replace(/12\b/g,'13').replace(/([a-zA-Z\u00c0-\u02ff])2(?=\s|$)/gu,'$121');
  s=s.replaceAll('m̩','mu').replaceAll('ʔ','').replace(/(^|[\s-])h/gu,'$1ħ');
  s=s.replaceAll('yæ̃','yã').replaceAll('iæ̃','iã').replaceAll('uæ̃','uã').replaceAll('æ̃','ã').replaceAll('iɛ̃','iã').replaceAll('ɛ̃','ẽ').replaceAll('iæ','iã');
  s=s.replaceAll('ũ','õ').replaceAll('ɐu','au').replaceAll('iɐu','iau').replaceAll('iao','iau').replaceAll('ao','au');
  s=s.replaceAll('øĩ','uẽ').replaceAll('oi','uei').replaceAll('eia','ia').replaceAll('aɯ','au').replaceAll('ãu','au').replaceAll('aɩ','ai').replaceAll('ɩe','ɨe').replaceAll('ɪe','ɨe').replaceAll('ɩ','ɨ').replaceAll('ɪ','i');
 }else if(source==='nanbu-xiang'){
  s=s.replaceAll('tʂʰ','tsʰ').replaceAll('tʂ','ts').replaceAll('tʃʰ','tɕʰ').replaceAll('tʃ','tɕ').replaceAll('t̬h','tʰ').replaceAll('k̬h','kʰ').replaceAll('t̬','t').replaceAll('ʃ','ɕ').replaceAll('̬','');
  s=s.replaceAll('ᴇ̃','ẽ').replaceAll('uᴇ','ue').replaceAll('ᴇ','ai').replaceAll('m̩','mu').replaceAll('ʔ','');
  s=s.replaceAll('iaŋ','iã').replaceAll('uaŋ','uã').replaceAll('aŋ','ã').replaceAll('ioŋ','iõ').replaceAll('oŋ','õ');
  s=s.replaceAll('ian','iã').replaceAll('uan','uã').replaceAll('yan','yã').replaceAll('an','ã');
  s=s.replaceAll('in','ĩ').replaceAll('en','ẽ').replaceAll('yn','ỹ').replaceAll('ũ','õ').replaceAll('ɯu','ʉ').replaceAll('ɯ̃','ẽ');
  s=s.replaceAll('we','ue').replaceAll('ʈ','t').replaceAll('ɖ','d').replaceAll('ɛ','e');
  s=s.replaceAll('55','T55').replaceAll('53','T53').replaceAll('51','T53').replaceAll('31','T31');
  s=s.replaceAll('T55','33').replaceAll('T53','55').replaceAll('T31','55');
 }else if(source==='zhang-jun-2006'){
  s=s.replaceAll('ˀ','').replaceAll('⁺','').replaceAll('ʔ','');
  s=s.replaceAll('yoʉ','y').replaceAll('ioʉ','iʉ').replaceAll('oʉ','ʉ').replaceAll('iaʉ','iau').replaceAll('aʉ','au');
  s=s.replaceAll('yei','y').replaceAll('ɨi','ɨ').replaceAll('ii','ɨ');
  s=s.replaceAll('yæ̃','yã').replaceAll('uæ̃','uã').replaceAll('iæ̃','iã').replaceAll('æ̃','ã').replaceAll('iũ','iõ').replaceAll('ũ','õ');
  s=s.replaceAll('vu','u').replaceAll('ɸu','fu').replaceAll('eŋ','ẽ').replaceAll('iɨ','i');
  s=s.replaceAll('53','55').replaceAll('45','35');
 }
 return s.normalize('NFC');
}
let southernDisplay='accent';
try{if(localStorage.getItem('tujia-south-spelling-v1')==='poj')southernDisplay='poj'}catch{}
function isSouthernWord(w){if(w.lexicalPrimaryVariety)return w.lexicalPrimaryVariety.kind==='south';return w.dialect==='南部'||(w.dialects||[]).includes('南部')||(w.attestations||[]).some(a=>a.dialect==='南部')}
function southNormalize(raw,source=''){
 let t=plainTones(raw).normalize('NFC').replaceAll('u̵','ʉ').replaceAll('ɡ','g').replaceAll('ɑ','a').replaceAll('ʦ','ts').replaceAll('ʣ','dz').replaceAll('ʨ','tɕ').replaceAll('ʥ','dʑ').replaceAll('t͡s','ts').replaceAll('t͡ɕ','tɕ').replaceAll('d͡ʑ','dʑ').replaceAll('d͡z','dz');
 if(source.startsWith('stedt-'))t=t.replaceAll('h̄','ħ').replaceAll('ẖ','ħ');
 return normalizeIPAAspiration(t).normalize('NFC');
}
function southMark(rime,tone,explicit=false){
 const mark=tone==='33'&&explicit?'\u0331':SOUTH_TONES[tone];
 if(mark===undefined)return null;if(!mark)return rime;
 let index=rime.indexOf('a');if(index<0)index=rime.indexOf('e');if(index<0)index=rime.indexOf('o');
 if(index<0){for(let i=rime.length-1;i>=0;i--)if('iuüı'.includes(rime[i])){index=i;break}}
 if(index<0)return null;
 return (rime.slice(0,index+1)+mark+rime.slice(index+1)).normalize('NFC');
}
// Apply before tone marking, to one syllable with a written y onset.
function southYInitialRime(onset,rime){return onset==='y'?rime.replace(/^i(?=[aeiouüêı])/,''):rime}
function southernSpellingOne(raw,source='',explicit=false){
 const book=SOUTH_BOOK_SOURCES.has(source);
 const prepared=book?prepSouthernBookReading(raw,source):raw;
 const text=southNormalize(prepared,source).trim().replace(/^\/(.*)\/$/,'$1');
 const tian=['stedt-cb523fc3dc','stedt-cb523fc3dc:south'].includes(source),luxi=source==='yubao-60824'||book;
 let pos=0,accent='',poj='',count=0,previousCore='';
 for(const m of text.matchAll(/([^0-9\s~～|｜/／,，;；()（）\[\]⁇?.。?!？！]+)([0-9]+|\?)/g)){
  const gap=text.slice(pos,m.index);
  if(!(book?/^[\s~～|｜/／,，;；()（）\[\].。?!？！-]*$/:/^[\s~～|｜/／,，;；()（）\[\]-]*$/).test(gap))return null;
  const onset=SOUTH_ORDER.find(o=>m[1].startsWith(o));let r=m[1].slice(onset.length),rime=SOUTH_RIMES[r];
  // Only the two reviewed Tian 'nasal mucus' forms use this exceptional mapping.
  if(r==='ɨ̃'&&['l','n'].includes(onset)&&source.startsWith('stedt-cb523fc3dc'))rime='en';
  if(r==='ɨ'&&['k','kʰ','g','x','ɣ','ħ','ʕ'].includes(onset))rime='i';
  const sharedRime=tian&&['i','ei','ɨ'].includes(r);
  if(sharedRime)rime=r==='ɨ'?(['k','kʰ','g','ŋ','x','ɣ'].includes(onset)?'i':'ıi'):r;
  if(luxi&&r==='ɨ'){
   if(['t','d'].includes(onset))rime='ei';
  }
  // Dental i is the source's apical-vowel notation outside Tian's separate i mapping.
  if(!tian&&r==='i'&&['ts','tsʰ','dz','s','z'].includes(onset))rime='rı';
  if(!rime||(!Object.hasOwn(SOUTH_TONES,m[2])&&m[2]!=='?'))return null;
  // Keep the vowel available for tone marking, including standalone /ɲi/.
  const nasalOverlap=['ɲ','ȵ'].includes(onset)&&rime.startsWith('i');
  const sep=count&&/^[\s-]*$/.test(gap)?'-':gap.replace(/[|｜]/g,' / ');
  let pojRime=rime;
  // The onset r and the r of the apical rime are written only once.
  if(SOUTH_ONSETS[onset][1]==='r'&&pojRime==='rı')pojRime='ı';
  let pojOnset=nasalOverlap?'n':SOUTH_ONSETS[onset][1];
  if(onset==='j'&&!sharedRime){pojOnset='';if(!/^[iıü]/.test(pojRime))pojRime='i'+pojRime;}
  if(onset==='w'&&!sharedRime){pojOnset='';if(!pojRime.startsWith('u'))pojRime='u'+pojRime;}
  pojRime=southYInitialRime(pojOnset,pojRime);
  const pojMarked=m[2]==='?'?pojRime+'⁇':southMark(pojRime,m[2],explicit);
  const rnfd=r.normalize('NFD');
  const pinyinOnset=!onset&&/^i/.test(rnfd)?'y':!onset&&/^u/.test(rnfd)?'w':book&&!onset&&/^y/.test(rnfd)?'y':nasalOverlap?'n':SOUTH_ONSETS[onset][0];
  let pinyinBaseRime=rime==='rı'?'i':rime;
  pinyinBaseRime=southYInitialRime(pinyinOnset,pinyinBaseRime);
  if(pinyinOnset==='w')pinyinBaseRime=pinyinBaseRime.replace(/^u(?=[aeiouüı])/,'');
  const core=pinyinPalatalCore(pinyinOnset+pinyinBaseRime);
  const pinyinRime=core.slice(pinyinOnset.length);
  const marked=m[2]==='?'?pinyinRime+'⁇':southMark(pinyinRime,m[2],explicit);if(marked===null)return null;
  const accentSep=sep==='-'?(/^[aeiouüı]/i.test(core)||(/n$/i.test(previousCore)&&/^g/i.test(core))?"'":''):sep;
  accent+=accentSep+pinyinOnset+marked;poj+=sep+pojOnset+pojMarked;
  previousCore=core;
  count++;pos=m.index+m[0].length;
 }
 const tail=text.slice(pos);
 if(!count||!(book?/^\s*[)）\].。?!？！]*\s*$/:/^\s*[)）\]]*\s*$/).test(tail))return null;
 return {accent:(accent+tail).normalize('NFC'),poj:(poj+tail).normalize('NFC')};
}
function southernSpelling(raw,source='',explicit=false){
 if(!SOUTH_BOOK_SOURCES.has(source))return southernSpellingOne(raw,source,explicit);
 const parts=splitSouthernBookReadings(raw);
 const items=(parts.length?parts:[raw]).map(p=>southernSpellingOne(p,source,explicit)).filter(Boolean);
 if(!items.length)return null;
 if(items.length===1)return items[0];
 const accs=[...new Set(items.map(v=>v.accent))],pojs=[...new Set(items.map(v=>v.poj))];
 return {accent:accs.join(' / '),poj:pojs.join(' / ')};
}
const southernCache=new WeakMap();
function southernNotationValues(w){
 if(southernCache.has(w))return southernCache.get(w);
 const rawResult=[];
 for(const a of w.attestations||[]){
  if(a.dialect!=='南部')continue;
  const raw=a.correctedTerm||a.term;
  const parts=SOUTH_BOOK_SOURCES.has(a.source)?splitSouthernBookReadings(raw):[raw];
  for(const part of parts){
   const r=SOUTH_BOOK_SOURCES.has(a.source)?southernSpellingOne(part,a.source):southernSpelling(part,a.source);
   if(!r)continue;
   const rawIpa=normalizeIPA(String(part).normalize('NFC').replaceAll('ʦ','ts').replaceAll('ʨ','tɕ'));
   const ipaForm=typeof displayReviewedIPA==='function'?displayReviewedIPA(w,rawIpa):rawIpa;
   const existing=rawResult.find(v=>v.accent===r.accent&&v.poj===r.poj);
   if(existing){
    if(!existing.attestationIds.includes(a.id))existing.attestationIds.push(a.id);
    if(ipaForm&&!existing._ipaForms.includes(ipaForm))existing._ipaForms.push(ipaForm);
   }else{
    rawResult.push({...r,method:a.correctedTerm?'editorial-correction':'source',profile:a.source,attestationIds:[a.id],_ipaForms:ipaForm?[ipaForm]:[],_multiPart:SOUTH_BOOK_SOURCES.has(a.source)&&parts.length>1});
   }
  }
 }
 const multi=rawResult.length>1;
 const result=rawResult.map(({_ipaForms,_multiPart,...v})=>(multi||_multiPart)&&_ipaForms.length?{...v,ipaForms:_ipaForms}:v);
 southernCache.set(w,result);return result;
}
function southernMappingHTML(){
 return `<details><summary>南部拼音对应</summary><p>调号拼音词内连写，后续音节以元音开头或 n 与 g 相接时用 ' 隔开；白话字以 - 分隔音节。韵尾 n 表示鼻化。55 ā · 33 a（明确标调时 a̱）· 35 á · 21 à · 13 ǎ。</p>`+
 mappingTable('声母',['IPA','调号拼音','白话字拼音'],Object.entries(SOUTH_ONSETS).filter(([k])=>k).map(([k,v])=>['/'+k+'/',...v]))+
 mappingTable('韵母',['IPA','调号拼音','白话字'],southernRimeRows().filter(([r])=>r!=='ɨ').map(([k,...v])=>['/'+k+'/',...v]))+
 mappingTable('分来源韵母',['来源','IPA','声母环境','调号拼音','白话字'],southernSourceRimeRows())+
 mappingTable('分来源声调与语流合并',['来源','原书记号／调值','转换处理','依据与说明'],SOUTH_BOOK_MERGE_ROWS)+
 mappingTable('南部常见声调变体与同源归并',['调型交替','音韵机制','对应词例'],SOUTH_TONE_VARIANT_ROWS)+
 '<p>'+SOUTH_PINYIN_RULES+'</p><p>'+W_INITIAL_RULES+'</p><p>'+SOUTH_SOURCE_RIME_RULES+'</p><p>'+SOUTH_BOOK_RULES+'</p><p>'+SOUTH_DOTLESS_I_RULES+'</p><p>南部白话字将 /dz, dʑ/ 写 j，/z/ 写 r；/ts, tɕ/ 统一写 c，/tsʰ, tɕʰ/ 统一写 ch，/s, ɕ/ 统一写 s。前元音 i、ü 前通常读为腭化音；这仅是正字法合并，不代表这些音在全部材料中已证明互补分布，原始 IPA 仍可在词条出处查看。</p><p>'+SOUTH_APICAL_RULES+'</p><p>田德生“鼻涕”的 /ɨ̃/ 写 en。原始音标可在词条出处中查看。</p></details>';
}
function registerSouthernProfiles(){
 if(NOTATION_CONFIG.profiles.some(p=>p.id==='yubao-60824'))return;
 for(const [id,title,count,notes] of [
 ['yubao-60824','中国语保 · 南部潭溪',2884,[]],
 ['luxi-li-2000','李敬忠（2000）《泸溪土家语》',2134,['ᴇ/iᴇ/ᴇ̃→e/ie/en，ũ→on，m̩→mu，h/ħ/ʕ→h，词首 ʔ 省略；印刷变体调 54→55、34→35、23/12→13。']],
 ['nanbu-xiang','向亮《南部土家语研究》· 南部',1312,['ᴇ→ai，混合鼻尾 -n/-ŋ 归并对应鼻化韵（oŋ/ũ→on），m̩→mu；53/51→55（ā）、31→55（ā）、55/33→33（不标调）。']],
 ['zhang-jun-2006','张军（2006）《土家语语音研究》· 婆落寨',2153,['oʉ/ioʉ→eu/ieu，aʉ/iaʉ→au/iau，yei→ü，ɨi/ii 按 /ɨ/ 分声母转写，æ̃ 组并入 ã 组，ũ/iũ→on/ion；53→55（ā），45→35（á），13 保留（ǎ）。']]
])NOTATION_CONFIG.profiles.push({id,source:id,title,kind:'south',count,dialects:['南部'],status:'南部双方案',notes});
}
if(typeof NOTATION_CONFIG!=='undefined')registerSouthernProfiles();

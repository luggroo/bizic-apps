const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../site');
const c=vm.createContext({console,document:{addEventListener(){}},localStorage:{getItem:()=>null},fetch:async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))})});
for(const f of ['ipa-normalize.js','notation-profiles.js','notation-ui.js','southern-notation.js','yubao.js','editorial-notes.js','ui-translations.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
const tian='stedt-cb523fc3dc',luxi='yubao-60824',chen='stedt-4fdbdbf516';
for(const [raw,accent,poj] of [
 ['ti33tei33tɨ33','dideidıi','ti-tei-tıi'],
 ['di33dei33dɨ33','ddiddeiddıi','di-dei-dıi'],
 ['si21ŋɨ21bie21','sìngìbbiè','sì-ngì-biè'],
 ['bɨ33','bbıi','bıi'],['bi33','bbi','bi'],
 ['tsi55','zī','cī'],['tshi35','cí','chí'],['dzi21','zzì','jì'],
 ['wei13','wěi','wěi'],['ji55','yī','yī'],
 ['ɨ13','ıǐ','ıǐ'],['ʔɨ21',"'ıì","'ıì"],['ħɨ55','hıī','hıī'],['ʕɨ55','hıī','hıī'],
 ['kɨ21','gì','kì'],['khɨ21','kì','khì'],['gɨ21','ggì','gì'],['ŋɨ21','ngì','ngì'],['xɨ21','hì','hì'],['ɣɨ21','hxì','ghì'],
 ['tɨe33','de','te'],['taɨ33','dau','tau'],['lɨ̃21','lèn','lèn']
]){const r=c.southernSpelling(raw,tian);assert.equal(r?.accent,accent,raw);assert.equal(r?.poj,poj,raw);}
assert.equal(c.southernSpelling('tɨ33',luxi).accent,'dei');assert.equal(c.southernSpelling('dɨ33',luxi).poj,'dei');
assert.equal(c.southernSpelling('tɨ33',chen).accent,'dıi');assert.equal(c.southernSpelling('tɨ33',chen).poj,'tıi');
assert.equal(c.southernSpelling('si33',luxi).poj,'srı');assert.equal(c.southernSpelling('si33',chen).poj,'srı');
assert.equal(c.southernSpelling('ŋɨ33',luxi).accent,'ngıi');assert.equal(c.southernSpelling('ŋɨ33',chen).poj,'ngıi');
assert.equal(c.convertNotation('tɨ33','stedt-cb523fc3dc:south').rows[0].poj,'tıi');
assert.equal(c.convertNotation('ŋɨ33','stedt-cb523fc3dc:south').rows[0].accent,'ngi');
assert.equal(c.surveyWordCorrection('other','60824','0363'),null);assert.equal(c.surveyWordCorrection('ɕi35di55','60757','0363'),null);
(async()=>{
 const data={words:[],wordAliases:{},sources:[],corpus:[]};await c.loadYubao(data);
 const expected=[['0363','ɕi55ti35','xīdí','sī-tí'],['0435','tia21','dià','tià'],['1287','xuei33dzẽ33','hueizzen','huei-jen'],['0502','li21tɕi21pa35','lìjìbá','lì-cì-pá'],['0751','li33ɣɨ35','lihxí','li-ghí'],['2168','li21tɕi21','lìjì','lì-cì'],['0916','kho55ji21','kōyì','khō-ì'],
  ['0027','me21su35','mèsú','mè-sú'],['0702','ku21lu21','gùlù','kù-lù'],['0788','du33','ddu','du'],['0809','ku13lu55','gǔlū','kǔ-lū'],['0812','su33lu35','sulú','su-lú'],['0847','lu13','lǔ','lǔ'],['0850','lu13','lǔ','lǔ'],['1060','tshu13','cǔ','chǔ'],['1269','tshe35su35','césú','ché-sú'],['2367','zu21ŋo35','rùngó','rù-ngó'],
  ["0637", "zu13ŋo35", "rǔngó", "rǔ-ngó"],["0090", "na13no55su21", "nǎnōsù", "nǎ-nō-sù"],["2792", "diau13tsi33bu35", "ddiǎuzibbú", "diǎu-crı-bú"],["0621", "ɡʉ33ze33", "ggeure", "geu-re"],["0148", "mu33tʉ35", "mudéu", "mu-téu"],["2692", "a33sʉ35", "aséu", "a-séu"],["1784", "ji33thʉ35", "yitéu", "i-théu"],["2669", "kʉ21dzʉ13", "gèuzzěu", "kèu-jěu"],["1492", "a33phe33phe33dzʉ55", "apepezzēu", "a-phe-phe-jēu"],["0349", "jo21si21", "yòsì", "iò-srı̀"],["0092", "lo55tie21nie33", "lōdiènie", "lō-tiè-nie"]];
 for(const [serial,raw,accent,poj] of expected){
  const id=luxi+'-v-'+serial,w=data.words.find(w=>w.attestations.some(a=>a.id===id));assert(w,id);
  const a=w.attestations.find(a=>a.id===id);assert.equal(a.correctedTerm,raw);assert.notEqual(a.term,raw);
  assert.equal(w.notations.ipa[0].text,c.surveyIPA(raw,'60824'));
  const v=c.southernNotationValues(w)[0];assert.equal(v.accent,accent,id);assert.equal(v.poj,poj,id);
  const note=c.editorialNotesFor(w).find(n=>n.id==='luxi-transcription-'+serial);assert(note,id);
  c.noteText=note.text;assert(vm.runInContext('UI_TRANSLATIONS[noteText]',c),id+' missing English note');
 }
 assert.equal(data.words.flatMap(w=>w.attestations).filter(a=>a.id.startsWith(luxi+'-v-') && a.correctedTerm).length,expected.length);
 for(const [serial,raw] of [['2470','ko21lo21lu21'],['2471','ko21lo21xɨ13'],['2747','tho55'],['1893','thu55lu21kuẽ13'],['0584','a33mo33'],['0954','su35'],['0988','su35'],["2100", "ka21bo13lo55"],["0950", "u13ji55"],["1009", "ji33jiõ21"],["1786", "lu21"],["0682", "mo55"],["1801", "tʉ21ku13"],["1802", "ly55tʉ21ku21"]]){
  const id=luxi+'-v-'+serial,w=data.words.find(w=>w.attestations.some(a=>a.id===id));assert(w,id);
  const a=w.attestations.find(a=>a.id===id);
  assert.equal(a.term,raw,id);assert(!a.correctedTerm,id);
  const verification=c.editorialNotesFor(w).find(n=>n.id==='luxi-listening-confirmed-'+serial);
  if(["2470", "2471", "2747", "1893", "2100", "0950", "1009", "1786", "0682", "1801", "1802"].includes(serial)){
   assert(verification,id);assert.equal(verification.kind,'记音核对');
   assert(verification.text.startsWith('已听辨确认：'),id);
   c.noteText=verification.text;assert(vm.runInContext('UI_TRANSLATIONS[noteText]',c),id+' missing English note');
  }else assert(!verification,id+' not explicitly confirmed by listening');

 }
 const you=data.words.find(w=>w.id===luxi+'-v-1130');assert.equal(you.attestations[0].term,'ni33');assert(!you.attestations[0].correctedTerm);
 const straw=data.words.find(w=>w.id===luxi+'-v-0182');assert(straw);
 assert.equal(straw.attestations[0].term,'ɨ21mo21kẽ55tsi21');
 const spelling=c.southernNotationValues(straw)[0];
 assert.equal(spelling.accent,'ıìmògēnzì');assert.equal(spelling.poj,'ıì-mò-kēn-crı̀');
 assert.equal(straw.notations.ipa[0].text,'ɨ²¹mo²¹kẽ⁵⁵tsi²¹');
 for(const name of ['SOUTH_SOURCE_RIME_RULES','SOUTH_DOTLESS_I_RULES','SOUTH_APICAL_RULES']){
  const translated=vm.runInContext('UI_TRANSLATIONS['+name+']',c);
  assert(translated?.includes(name==='SOUTH_APICAL_RULES'?'rı':'ıi'),name+' needs an English translation');
 }
 console.log('PASS: source-specific rimes, Tian matching romanizations, Luxi twenty-eight corrections, original forms, confirmed recordings, notes and unchanged ni.');
})().catch(e=>{console.error(e);process.exit(1)});

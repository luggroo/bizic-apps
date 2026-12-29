const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const app=fs.readFileSync(require('path').join(__dirname,'../site/app.js'),'utf8');
const source=app.slice(app.indexOf('const normalize='),app.indexOf('\n',app.indexOf('const contains=')));
const c=vm.createContext({});vm.runInContext(source,c);
for(const [text,q] of [['miē','mie'],['mié','mie'],['miě','mie'],['miè','mie'],['a̱','a'],['ǖ','v'],['ǘ','v'],['ǚ','v'],['ǜ','v'],['ü','v'],['lüè','lve'],['ǖ-ua','v-ua'],['米饭','米饭']]){c.text=text;c.q=q;assert.equal(vm.runInContext('contains(text,q)',c),true,`${text} / ${q}`)}
assert.equal(vm.runInContext("contains('lü','lu')",c),false);
assert.notEqual(vm.runInContext("normalize('miē')",c),vm.runInContext("normalize('mié')",c),'dedup keys retain tones');
console.log('PASS: toneless searches, v/ü alias, ü/u distinction and tone-sensitive identity');
vm.runInContext("const state={q:'',exact:false,searchLanguage:''};function wordForms(w){return w.forms||[]}",c);
const research=fs.readFileSync(require('path').join(__dirname,'../site/research.js'),'utf8');
vm.runInContext(research.slice(0,research.indexOf('\nfunction reconstructionTable')),c);
for(const [trad,simp] of [['貓','猫'],['頭髮','头发'],['歷史','历史'],['魚','鱼'],['藥','药'],['龍','龙']]){
 c.reconstruction={no:'',proto:'',zh:trad,en:'',reflexes:{}};c.query=simp;
 assert.equal(vm.runInContext('state.q=query;reconstructionMatches(reconstruction)',c),true,trad+' / '+simp);
 c.reconstruction.zh=simp;c.query=trad;
 assert.equal(vm.runInContext('state.q=query;reconstructionMatches(reconstruction)',c),true,simp+' / '+trad);
}
c.reconstruction={no:'',proto:'',zh:'',en:'',reflexes:{},versions:[{zh:'烏龜',reflexes:{}}]};c.query='乌龟';
assert.equal(vm.runInContext('state.q=query;reconstructionMatches(reconstruction)',c),true,'merged record variant');
assert(app.includes('const recon=D.reconstructions.filter(r=>!r.componentOf&&reconstructionMatches(r));'),'global search historical normalization');
console.log('PASS: traditional/simplified historical comparisons, merged variants, global search');
vm.runInContext(app.slice(app.indexOf('const wordSearchIndex='),app.indexOf('function wordMatches(')),c);
function score(w,q,lang='',exact=false){c.w=w;c.query=q;c.lang=lang;c.exact=exact;return vm.runInContext('state.q=query;state.searchLanguage=lang;state.exact=exact;wordSearchScore(w)',c)}
for(const en of ['first (in time)','paste / glue / stick','Miao (nationality)','mantis','reactionary','hold meeting','intestines; bowels','stir-fry'])assert.equal(score({forms:['ba'],en},'ti'),0,en);
assert.equal(score({forms:['tí'],en:'carry'},'ti'),100);
assert.equal(score({forms:['tí'],en:'carry'},'ti','en'),0);
assert(score({forms:['ba'],en:'cut; clip; trim'},'clip','en')>0);
assert.equal(score({forms:['ba'],en:'clipping'},'clip','en'),0);
assert.equal(score({forms:['ba'],en:'hold meeting'},'hold meeting','en'),100);
assert(score({forms:['lüè']},'lve','tujia')>0);
assert.equal(score({forms:['lüè']},'lue','tujia'),0);
assert.equal(score({forms:['ba'],zh:'姐姐; 堂姐'},'姐姐','zh',true),100);
assert.equal(score({forms:['tia']},'ti','tujia',true),0);
const dragonfly={forms:['jjiòniánddèu'],en:'dragonfly'};
assert(score(dragonfly,'ddeu','tujia')>0,'word-final syllable is searchable');
assert(score(dragonfly,'nian','tujia')>0,'word-medial syllable is searchable');
assert(score({forms:['ddèu']},'ddeu','tujia')>score({forms:['ddèubā']},'ddeu','tujia'));
assert(score({forms:['ddèubā']},'ddeu','tujia')>score(dragonfly,'ddeu','tujia'),'prefix precedes embedded matches');
assert.equal(score(dragonfly,'ddeu','tujia',true),0,'exact matching still requires the complete form');
assert.equal(score(dragonfly,'ddeu','en'),0,'embedded spelling matches respect the language scope');
assert.equal(score({forms:['tí']},'ti','zh'),0);
for(const q of ['ıì-mò-kēn-crı̀','ıi-mo-ken-cri','ii-mo-ken-cri','iimokencri']){
 assert.equal(score({forms:['ıì-mò-kēn-crı̀']},q,'tujia',true),100,q);
}
assert.equal(score({forms:['cıi']},'cii','tujia',true),100);
assert.equal(score({forms:['cıi']},'ci','tujia',true),0);
assert.equal(score({forms:['cıi']},'cri','tujia',true),0);
console.log('PASS: language scopes, English tokens, ti noise rejection, spelling ranking and exact sense matching');
const glottalQuotes=["'",'‘','’','ʼ','ʻ','ʹ','′','＇','ʔ'];
for(const quote of glottalQuotes){
 assert.equal(score({forms:['ʔo³⁵',"'ó"]},quote,'tujia'),80,quote+' finds the consonant');
 assert.equal(score({forms:['ʔo³⁵',"'ó"]},quote),80,quote+' works across languages');
 assert.equal(score({forms:["ma'à"],en:"father's brother"},quote),0,quote+' excludes boundaries and English punctuation');
 assert.equal(score({forms:['ʔo³⁵']},quote,'en'),0);
 assert.equal(score({forms:['ʔo³⁵']},quote,'tujia',true),0,'exact matching still means whole forms');
 assert.equal(score({forms:['ʔo³⁵',"'ó"]},quote+'o','tujia',true),100);
 assert.equal(score({forms:['ó']},quote+'o','tujia',true),0,'an explicit onset is not discarded');
 assert(score({forms:['ma³³ʔa²¹']},quote+'a','tujia')>0,'medial glottal syllables');
 assert.equal(score({forms:["'ıì-mò"]},quote+'ii-mo','tujia',true),100,'dotless and toneless spelling aliases');
}
assert.notEqual(vm.runInContext("normalize('ʔo')",c),vm.runInContext('normalize("\'o")',c),'search aliases never rewrite source identity');
console.log('PASS: apostrophe variants and IPA glottal queries, with boundary and language-scope exclusions');
for(const en of ['there','therefore','everywhere','where'])assert.equal(score({forms:['ba'],en},'here','en'),0,en);
for(const en of ["chest (English 'chest' here is the body part.)","pigweed (Original English 'pigweed' suggests a plant; here the gloss is 猪草 (grass/greens); not a species.)","time (The English 'time' denotes 时节／时间 here.)","water (Note: 'here' belongs to an editorial note (unverified).)"]){
 assert.equal(score({forms:['ba'],en},'here','en'),0,en);
}
assert(score({forms:['ba'],en:'water (hot)'},'hot','en')>0,'meaningful sense qualifiers remain searchable');
assert.equal(score({forms:['ba'],en:"pigweed (Original English 'pigweed' suggests a plant (grass/greens).); fodder"},'fodder','en'),100,'senses after nested editorial notes remain searchable');
assert.equal(score({forms:['ba'],en:'here'},'here','en'),100);
assert.equal(score({forms:['ba'],en:'come here'},'here','en'),70);
vm.runInContext(app.slice(app.indexOf('function rankedWords('),app.indexOf('\nfunction wordMatches(')),c);
c.items=[{forms:['ló'],zh:'锣'},{forms:['lǒ'],zh:'骂'},{forms:['lò'],zh:'人'},{forms:['lòbā'],zh:'同调复合词'}];
for(const q of ['lò','lo\u0300']){
 c.query=q;
 assert.equal(vm.runInContext("state.q=query;state.searchLanguage='';state.exact=false;rankedWords(items).map(w=>w.zh).join('|')",c),'人|同调复合词|锣|骂',q+' prioritizes tone-matching forms');
 assert.equal(vm.runInContext("state.searchLanguage='tujia';state.exact=true;rankedWords(items).map(w=>w.zh).join('|')",c),'人|锣|骂',q+' retains other tones in exact spelling search');
}
assert.equal(vm.runInContext("state.q='lo';state.searchLanguage='';state.exact=false;rankedWords(items).map(w=>w.zh).join('|')",c),'锣|骂|人|同调复合词','toneless queries keep existing order');
function ranked(forms,q,language='tujia'){c.items=forms.map(form=>({forms:[form]}));c.query=q;c.lang=language;return Array.from(vm.runInContext("state.q=query;state.searchLanguage=lang;state.exact=false;rankedWords(items).map(w=>w.forms[0])",c));}
assert.deepEqual(ranked(['móbā','mòbā'],'mòba'),['mòbā','móbā'],'unmarked syllables are wildcards, marked tones must match');
assert.deepEqual(ranked(['jjiòniánddéu','jjiòniánddèu'],'ddèu'),['jjiòniánddèu','jjiòniánddéu'],'tone matching works inside a longer word');
assert.deepEqual(ranked(['lǘ','lǜ'],'lv\u0300'),['lǜ','lǘ'],'v remains an alias for ü with tone marks');
assert.equal(score({forms:['lù']},'lv\u0300','tujia'),0,'tone ranking does not merge u with ü');
assert.equal(score({forms:['lò'],en:'lo'},'lò','en'),0,'tone matching does not bypass language filters');
const cachedLegacy={term:'lò',_display:{accent:[{text:'lò'}]},_search:{forms:['lo'],chinese:[],english:[],englishWords:[],hasGlottal:false}};
c.items=[{forms:['ló']},cachedLegacy];
assert.equal(vm.runInContext("state.q='lò';state.searchLanguage='tujia';state.exact=false;rankedWords(items)[0]===items[1]",c),true,'older prepared indexes use displayed toned spellings');
console.log('PASS: explicit tones rank first for full, partial, decomposed and cached spelling searches');
c.items=[{forms:['ba'],en:'there'},{forms:['da'],en:'come here'},{forms:['ga'],en:'here'}];
assert.equal(vm.runInContext("state.q='here';state.searchLanguage='zh';rankedWords(items,'').map(w=>w.en).join('|')",c),'here|come here');
assert(app.includes("const words=rankedWords(D.words,'');"));
assert.equal((app.match(/search\(\)\+languageSearchButtons\(\)/g)||[]).length,1);
assert(!app.slice(app.indexOf('function globalView()'),app.indexOf('function setView(')).includes('languageSearchButtons()'));
console.log('PASS: here excludes embedded matches, exact gloss ranks first, global search ignores dictionary language, controls confined to dictionary');
// Exercise the actual submit handler, including consecutive searches in the same language.
vm.runInContext(`const form={},input={value:''};let renders=0;
const document={querySelectorAll:()=>[]};
const $=s=>s==='#search-form:not(.academy-search)'?form:s==='#query'?input:null;
function render(){renders++}`,c);
vm.runInContext(app.slice(app.indexOf('function bindMain()'),app.indexOf('function download(')),c);
vm.runInContext("state.view='words';bindMain()",c);
for(const [lang,query] of [['en','here'],['en','there'],['zh','这里'],['tujia','nix']]){
 c.lang=lang;c.query=query;
 assert.equal(vm.runInContext("input.value=' '+query+' ';form.onsubmit({preventDefault(){},submitter:{dataset:{searchLanguage:lang}}});state.searchLanguage+'|'+state.q",c),lang+'|'+query);
}
assert.equal(vm.runInContext('renders',c),4);
// Default submissions clear the last single-language scope and preserve filters.
for(const submitter of [undefined,{dataset:{}}]){
 c.submitter=submitter;
 assert.equal(vm.runInContext("state.searchLanguage='zh';state.dialect='北部';input.value='here';form.onsubmit({preventDefault(){},submitter});state.searchLanguage+'|'+state.q+'|'+state.dialect",c),'|here|北部');
}
assert.equal(vm.runInContext('searchScopeLabel()',c),'搜索范围：土话、客话、英语');
const buttons=vm.runInContext('languageSearchButtons()',c);
assert.equal((buttons.match(/type="submit" form="search-form"/g)||[]).length,3);
assert.equal((buttons.match(/<svg /g)||[]).length,3);
assert(!buttons.includes('aria-pressed'));
assert(buttons.includes('只逻土话')&&buttons.includes('只逻客话')&&buttons.includes('只逻英语'));
console.log('PASS: three independent submit actions search current input, with icons and no selection state');

assert.equal(score({forms:['óngqìsě'],en:"snivel (The source word 'snivel' is ambiguous; here the gloss is 鼻涕 ('nasal mucus; snot').)"},'here','en'),0);

// Prepared search indexes retain their wire format and lazily construct the
// English set. Scoped and all-language scores must agree in either order.
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../site/word-index.js'),'utf8'),c);
vm.runInContext(`
const packedRow={id:'test',term:'tá',zh:'水；河',en:'water; hot water',_ipa:['ta²⁴'],
 _display:{accent:[{text:'tá'},{text:'tá'}],ye:[{text:'taf'}]},
 _search:{forms:['ta','ta24','taf','alias'],toneForms:['tá','ta24','taf'],chinese:['水','河'],english:['water','hot water'],hasGlottal:false}};
const packed=WordIndex.pack([packedRow],{old:'test'});
const decoded=WordIndex.unpack(packed).words[0];
const lazy=()=>decoded._search.englishWords===null;
`,c);
vm.runInContext(`
const web=WordIndex.pack([packedRow],{old:'test'},{web:true});
const webDecoded=WordIndex.unpack(JSON.parse(JSON.stringify(web)));
`,c);
assert.equal(vm.runInContext("JSON.stringify(webDecoded)===JSON.stringify(WordIndex.unpack(packed))",c),true);
assert.equal(vm.runInContext('web.format',c),3);
assert.equal(vm.runInContext('packed.format',c),2);
assert.throws(()=>vm.runInContext("WordIndex.unpack({...web,search:{...web.search,forms:[[-99]]}})",c),/spelling reference/);
assert(vm.runInContext('lazy()',c));
assert.equal(vm.runInContext("JSON.stringify(decoded._search.forms)",c),'["ta","ta24","taf","alias"]');
assert.equal(vm.runInContext("JSON.stringify(decoded._search.toneForms)",c),'["tá","ta24","taf"]');
assert.equal(vm.runInContext("state.q='水';state.exact=false;wordSearchScore(decoded,'')",c),100);
assert(vm.runInContext('lazy()',c),'Han query must not allocate the English token set');
assert.equal(vm.runInContext("state.q='ta';wordSearchScore(decoded,'tujia')",c),100);
assert(vm.runInContext('lazy()',c),'Tujia-only query must not allocate the English token set');
assert.equal(vm.runInContext("state.q='hot';wordSearchScore(decoded,'en')",c),70);
assert(!vm.runInContext('lazy()',c),'English token query materializes and retains the set');
assert.equal(vm.runInContext("wordSearchScore(decoded,'')",c),70);
assert.equal(vm.runInContext("state.exact=true;wordSearchScore(decoded,'')",c),0);
assert.equal(vm.runInContext("state.exact=false;wordSearchScore(decoded,'')",c),70);
assert.equal(vm.runInContext("state.q='water';wordSearchScore(decoded,'')",c),100);
assert.equal(vm.runInContext("wordSearchScore(decoded,'tujia')",c),0);
assert.equal(vm.runInContext("wordSearchScore(decoded,'en')",c),100);
assert.equal(vm.runInContext("JSON.stringify([...decoded._search.englishWords])",c),'["water","hot"]');
assert.equal(vm.runInContext("JSON.stringify(WordIndex.pack([decoded],{old:'test'}).search)===JSON.stringify(packed.search)",c),true);
vm.runInContext("const legacy=WordIndex.unpack({words:[{...decoded,_search:{...decoded._search,englishWords:['water','hot']}}]}).words[0]",c);
assert.equal(vm.runInContext("state.q='hot';wordSearchScore(legacy,'en')",c),70);
assert.equal(vm.runInContext("legacy._search.englishWords instanceof Set",c),true);
console.log('PASS: packed repeated forms and aliases, lazy English tokens, scoped and exact score cache, and offline legacy token arrays');

// A phonetic query may arrive while the remaining index is being fetched.
// It must see the complete map, including legacy sound aliases, exactly once.
{
 const ctx=vm.createContext({state:{page:1,q:'水'},E:String,spellingDisplay:'accent',southernDisplay:'accent',
  longshanDisplayIPA:require('../site/ipa-normalize.js').longshanDisplayIPA});
 for(const name of ['homophone-groups.js','homophones.js']){
  vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../site',name),'utf8'),ctx);
 }
 const sounds=vm.runInContext('Homophones',ctx);
 assert.equal(sounds.search(),'');
 let resume;
 sounds.prepareSearch((count,next)=>{
  assert(count>1);
  next();
  resume=()=>{for(let i=1;i<count;i++)next();};
 });
 ctx.state.q='suo53';
 const first=sounds.search();
 assert(first.includes('data-senses='));
 resume();
 assert.equal(sounds.search(),first);
 sounds.prepareSearch(count=>assert.equal(count,0));
 console.log('PASS: a phonetic query during background indexing sees complete, stable homophone links');
}

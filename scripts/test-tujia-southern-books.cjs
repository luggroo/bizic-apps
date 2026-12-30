'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../build/data'));
const readGZ=name=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',name+'.json.gz'))));

const core=readGZ('core');
const resolve=id=>core.wordAliases[id]||id;

// 1. Sources & citations
for(const id of ['luxi-li-2000','nanbu-xiang','zhang-jun-2006']){
 assert(core.sources.some(s=>s.id===id),'missing source '+id);
}

// 2. Converter profiles & source-specific phonological rules
const ctx=vm.createContext({console,URL,URLSearchParams,Map,Set,WeakMap,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{addEventListener(){}}});
for(const f of ['ipa-normalize.js','notation-profiles.js','notation-ui.js','southern-notation.js','yubao.js','word-classes.js','editorial-notes.js','spelling-boundaries.js','notation-pairs.js','ui-translations.js','entry-pronunciations.js','word-entry.js','app.js']){
 const code=fs.readFileSync(path.join(root,f),'utf8');
 const cut=f==='app.js'?Math.min(...["window.addEventListener('popstate'","document.addEventListener("].map(s=>code.indexOf(s)).filter(i=>i>=0)):code.length;
 vm.runInContext(code.slice(0,cut),ctx,{filename:f});
}
ctx.data=core;vm.runInContext('D=data;S=Object.fromEntries(D.sources.map(s=>[s.id,s]));WordClasses.initialize(D.words);',ctx);

// Li Jingzhong (2000): ᴇ→e, ũ→on, m̩→mu, h/ħ/ʕ→h, zero-onset /y/→yü, 54→55
for(const [raw,accent,poj] of [
 ['tsʻᴇ⁵⁵','cē','chē'],
 ['nᴇ̃³³ fũ³³','nenfon','nen-fon'],
 ['m̩²¹ dzɿ²¹','mùzzì','mù-jrı̀'],
 ['ʔu⁵⁵ ye²¹','wūyüè','ū-üè'],
 ['ʕo¹³','hǒ','hǒ'],
 ['wa⁵⁴','wā','uā']
]){
 const r=ctx.convertNotation(raw,'luxi-li-2000');
 assert(!r.error,raw+': '+r.error);
 assert.equal(r.rows[0].accent,accent,'luxi-li-2000 '+raw);
 assert.equal(r.rows[0].poj,poj,'luxi-li-2000 poj '+raw);
}

// Xiang Liang (Southern): ᴇ→ai, 53/51→55, 55→33, 31→55, -n/-ŋ→nasalized, t̬h→tʰ
for(const [raw,accent,poj] of [
 ['ħᴇ⁵³','hāi','hāi'],
 ['phᴇ⁵⁵ tɕi³⁵','paijí','phai-cí'],
 ['za³¹','rā','rā'],
 ['m̩⁵⁵tsha³⁵','mucá','mu-chá'],
 ['t̬hɯu²¹','tèu','thèu'],
 ['thian⁵⁵ ɕin³³ tsɿ⁵³','tianxinzī','thian-sin-crı̄']
]){
 const r=ctx.convertNotation(raw,'nanbu-xiang');
 assert(!r.error,raw+': '+r.error);
 assert.equal(r.rows[0].accent,accent,'nanbu-xiang '+raw);
 assert.equal(r.rows[0].poj,poj,'nanbu-xiang poj '+raw);
}

// Zhang Jun (2006) Poluozhai: oʉ/ioʉ→eu/ieu, aʉ/iaʉ→au/iau, yei→ü, ii/ɨi→ɨ, æ̃→ã, ũ/iũ→on/ion, 53→55, 45→35
for(const [raw,accent,poj] of [
 ['no⁴⁵doʉ³³','nóddeu','nó-deu'],
 ['khii⁵³','kī','khī'],
 ['dɨi²¹','ddèi','dèi'],
 ['tɕhyei³³tɕhyei³³','qüqü','chü-chü'],
 ['ɕiũ¹³','xiǒn','siǒn'],
 ['thiæ̃³³sẽ³³tsi⁵³','tiansenzī','thian-sen-crı̄']
]){
 const r=ctx.convertNotation(raw,'zhang-jun-2006');
 assert(!r.error,raw+': '+r.error);
 assert.equal(r.rows[0].accent,accent,'zhang-jun-2006 '+raw);
 assert.equal(r.rows[0].poj,poj,'zhang-jun-2006 poj '+raw);
}

// Northern monograph converter profiles
assert.equal(ctx.convertNotation('mɯe³⁵','nanbu-xiang:north').rows[0].ye,'mef');
assert.equal(ctx.convertNotation('nau²¹ tshɿ²¹','nanbu-xiang:north').rows[0].ye,'naorcir');
assert(ctx.convertNotation('ze²⁴','zhang-jun-2006:north').error);
assert(!core.words.some(w=>w.id.startsWith('zhang-jun-2006-n-')));
assert(core.words.some(w=>w.sourceIds?.includes('zhang-jun-2006')&&w.dialects?.includes('南部')));
const original=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'dictionary.json.gz'))));
assert(!JSON.stringify(original).includes('zhang-jun-2006-n-'),'raw app dictionary must exclude Northern witnesses');
const retained=readGZ('entries/'+resolve('han-tujia-171-c98a2854a6b411'));
assert(retained.attestations.some(a=>a.id==='nanbu-xiang-n-0010'),'other merged Northern source remains');
assert(!retained.attestations.some(a=>a.id.startsWith('zhang-jun-2006-n-')));
for(const f of ['history-word-links.js','pnt-data.js'])assert(!fs.readFileSync(path.join(root,f),'utf8').includes('zhang-jun-2006-n-'),'excluded links in '+f);

// 3. Expanded Southern tone-variant cognate merges & lexicalToneVariants (accent + poj)
const rainCanonical=resolve('yubao-60824-v-0009');
assert.equal(rainCanonical,'stedt-rn-289397');
const rainEntry=readGZ('entries/'+rainCanonical);
const rainSources=new Set(rainEntry.attestations.map(a=>a.source));
for(const src of ['yubao-60824','stedt-cb523fc3dc','luxi-li-2000','nanbu-xiang','zhang-jun-2006']){
 assert(rainSources.has(src),'rain 35<->13 entry should now merge all 5 sources including '+src);
}
assert(rainEntry.lexicalToneVariants?.recorded?.includes('ré')&&rainEntry.lexicalToneVariants?.recorded?.includes('rě'),'rain records both ré and rě tone variants');

// Fog 雾: 13+55 (zǎuzī) <-> 21+55 (zàuzī) merged with both accent & poj tone variants
const fogCanonical=resolve('yubao-60824-v-0017');
const fogEntry=readGZ('entries/'+fogCanonical);
const fogSources=new Set(fogEntry.attestations.map(a=>a.source));
for(const src of ['yubao-60824','stedt-cb523fc3dc','luxi-li-2000','zhang-jun-2006']){
 assert(fogSources.has(src),'fog 13+55<->21+55 entry should merge all 4 cognate sources including '+src);
}
assert(!fogSources.has('nanbu-xiang'),'non-cognate Xiang Liang fog lexeme stays separate');
ctx.entry=fogEntry;
vm.runInContext("southernDisplay='accent';",ctx);
const fogRolesAccent=vm.runInContext('wordEntryVariants(entry)',ctx);
assert(fogRolesAccent.has('zǎuzī')&&fogRolesAccent.has('zàuzī'),'fog accent variants');
vm.runInContext("southernDisplay='poj';",ctx);
const fogRolesPoj=vm.runInContext('wordEntryVariants(entry)',ctx);
assert(fogRolesPoj.has('rǎu-crı̄')||fogRolesPoj.has('cǎu-crı̄'),'fog poj variants');

// Directional sandhi: double-low 21+21 -> 21+13 (叶 àhxè -> àhxě)
const leafCanonical=resolve('yubao-60824-v-0318');
const leafEntry=readGZ('entries/'+leafCanonical);
if(leafEntry.lexicalToneVariants?.underlying){
 ctx.entry=leafEntry;
 vm.runInContext("southernDisplay='accent';",ctx);
 const leafRoles=vm.runInContext('wordEntryVariants(entry)',ctx);
 assert.equal(leafRoles.get('àhxè'),'underlying');
 assert.equal(leafRoles.get('àhxě'),'surface');
}

const snowCanonical=resolve('yubao-60824-v-0013');
const snowSources=new Set(readGZ('entries/'+snowCanonical).attestations.map(a=>a.source));
for(const src of ['yubao-60824','stedt-cb523fc3dc','luxi-li-2000','nanbu-xiang','zhang-jun-2006']){
 assert(snowSources.has(src),'snow su21su21 entry should merge all 5 sources including '+src);
}

// Homonyms remain strictly separate: 路 lo33 vs 布 lo33/lo21
assert.notEqual(resolve('yubao-60824-v-0031'),resolve('yubao-60824-v-1948'),'homonyms 路 and 布 stay separate');

// 4. Notation guide & UI translations
const guide=ctx.notationGuide();
for(const snippet of ['分来源声调与语流合并','南部常见声调变体与同源归并','向亮（龙山比较栏）','李敬忠 2000']){
 assert(guide.includes(snippet),'notationGuide missing '+snippet);
}
const ui=vm.runInContext('UI_TRANSLATIONS',ctx);
for(const key of ['分来源声调与语流合并','南部常见声调变体与同源归并','向亮（龙山比较栏）',vm.runInContext('SOUTH_BOOK_RULES',ctx)]){
 assert(ui[key],'missing English translation for '+key);
}

// 5. Southern corpus sentences
const corpus=readGZ('corpus-index').corpus;
assert.equal(corpus.filter(c=>c.source==='luxi-li-2000'&&c.bookSentence).length,285);
assert.equal(corpus.filter(c=>c.source==='nanbu-xiang'&&c.bookSentence).length,169);

console.log('PASS: 3 sources, 4 converter profiles, exact + systematic Southern tone-variant cognate merges, lexicalToneVariants (accent/poj), homonym separation, notation guide, translations, and 454 Southern sentences.');

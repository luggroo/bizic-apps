'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const lexicalFormKeys=require('./lexical-form-keys.cjs');
const root=path.resolve(__dirname,'..'),context=vm.createContext({});
for(const file of ['ipa-normalize.js','word-merge.js'])vm.runInContext(fs.readFileSync(path.join(root,'site',file),'utf8'),context,{filename:file});
const analyze=(text,sourceForms=[])=>lexicalFormKeys([{text,sourceForms}])[0];
const key=text=>analyze(text).key;
const together=[['xiex','xiev'],['hxiex','hxiev'],['niexxix','nievxiv'],['erx','erv'],
 ['tiex','tev'],['diex','dev'],['niex','nev'],['liex','lev'],['lier','ler'],
 ['bixtiex','bivtev'],['tief','tef'],['biex','biev'],['miex','miev'],[' -DIEx XIR ','dev-xir']];
for(const [a,b] of together)assert.equal(key(a),key(b),a+' / '+b);
const separate=[['biex','bev'],['piex','pev'],['miex','mev'],['fiex','fev'],['wiex','wev'],
 ['iex','ex'],['diex','dief'],['sir','sirkarcar'],['diefkaxlax','caxhox'],['tianx','tenx'],
 ['xiex','viex'],['hxiex','hviex'],['-axief','-avief']];
for(const [a,b] of separate)assert.notEqual(key(a),key(b),a+' / '+b);
assert.equal(analyze('xiex').syllables[0].onset,'x');
assert.equal(analyze('hxiex').syllables[0].onset,'hx');
assert.equal(analyze('erx').syllables[0].rime,'er');
for(const form of ['-axief','niexi','arxief','a xix','a-xix','⟦tiex⟧','tiex?']){
 assert.equal(analyze(form).syllables.length,0,form+' must retain its literal key');
 assert(key(form).startsWith('literal:'),form);
}
assert.equal(analyze('-axief',['-aɕiɛ²⁴']).syllables.length,0);
assert.equal(analyze('niernix',['ȵie²¹ȵi⁵⁵']).syllables.length,2,'linked tones resolve an untoned-prefix alternative');

// Use the actual source record whose untoned a precedes the x onset.
const dictionary=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'site/dictionary.json.gz'))));
const come=dictionary.words.find(word=>word.id==='w2779'),original=JSON.stringify(come);
assert.equal(come.term,'-axie4');
const spelling=come.notations.ye.find(value=>value.text==='-axief');
assert(spelling,'w2779 source spelling');
const sourceForms=context.lexicalFormSourceForms(come,spelling);
assert(sourceForms.includes('-aɕiɛ²⁴'));
assert.equal(context.northernLexicalForm(spelling.text,sourceForms).syllables.length,0);
assert.equal(JSON.stringify(come),original,'source evidence remains unchanged');

const word=(id,text,ipa)=>({id,notations:{ye:[{text,attestationIds:[id]}],ipa:[{text:ipa,attestationIds:[id]}]}});
const words=[word('t1','tiex','tʰie⁵⁵'),word('t2','tev','tʰe⁵³'),
 word('x1','xiex','ɕie⁵⁵'),word('x2','xiev','ɕie⁵³'),
 word('b1','biex','pie⁵⁵'),word('b2','bev','pe⁵³'),
 word('s1','sir','sɿ²¹'),word('s2','sirkarcar','sɿ²¹kʰa²¹tsʰa²¹'),
 come,word('other','-avief','a⁵³ie²⁴')];
const before=JSON.stringify(words);
assert.deepEqual(JSON.parse(JSON.stringify(context.longshanSpellingGroups(words))),[['t1','t2'],['x1','x2']]);
assert.equal(JSON.stringify(words),before,'comparison does not rewrite display or attestations');
const unrelated=word('scoped','-axief','-aɕiɛ²⁴');
unrelated.notations.ipa.push({text:'a⁵⁵ie²⁴',attestationIds:['another-source']});
assert.deepEqual(Array.from(context.lexicalFormSourceForms(unrelated,unrelated.notations.ye[0])),['-aɕiɛ²⁴']);
console.log('PASS: shared lexical keys; tone x/v; nonlabial ie/e; onset, source and long/short safeguards.');

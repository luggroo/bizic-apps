const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const path=require('node:path'),zlib=require('node:zlib');
const root=process.argv[2]||path.resolve(__dirname,'../site');
const out=process.argv[3];
const read=f=>fs.existsSync(root+'/'+f)?fs.readFileSync(root+'/'+f,'utf8'):zlib.gunzipSync(fs.readFileSync(root+'/'+f+'.gz')).toString('utf8');
const D=JSON.parse(read('data.json'));Object.assign(D,JSON.parse(read('dictionary.json')));
const preparedDictionary=fs.existsSync(path.join(root,'dictionary.json'));
const wordIds=new Set(D.words.map(word=>word.id));
const context={D,console,localStorage:{getItem(){return null}},document:{addEventListener(){}},E:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),state:{},pageHeader:()=>'',fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))})};
vm.createContext(context);
for(const f of ['ipa-normalize.js','notation-profiles.js','notation-ui.js','southern-notation.js','yubao.js','notation-pairs.js','word-merge-groups.js','lexical-reviews.js','lexical-form-reviews.js','word-merge.js','comparison-merge.js'])vm.runInContext(read(f),context,{filename:f});
(async()=>{
 await vm.runInContext('loadYubao(D)',context);
 context.S=Object.fromEntries(D.sources.map(s=>[s.id,s]));
 vm.runInContext('mergeDictionaryWords(D);mergeComparisons(D)',context);
 console.time('full-pair-audit');
 const report=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const audit=notationPairAudit(D);return Object.fromEntries([...audit.sources].map(([id,s])=>[id,{records:s.records,syllables:s.syllables,paired:s.paired,stored:s.stored,linked:s.linked,generated:s.generated,unresolved:s.unresolved,onsets:Object.fromEntries([...s.onset].map(([k,m])=>[k,[...m.keys()]])),rimes:Object.fromEntries([...s.rime].map(([k,m])=>[k,[...m.keys()]])),tones:Object.fromEntries([...s.tone].map(([k,m])=>[k,[...m.keys()]]))}]))})()`,context)));
 console.timeEnd('full-pair-audit');
 if(out)fs.writeFileSync(path.join(out,'notation-pair-audit.json'),JSON.stringify(report,null,2));
 for(const [id,s]of Object.entries(report))console.log(id,JSON.stringify({records:s.records,syllables:s.syllables,paired:s.paired,stored:s.stored,linked:s.linked,generated:s.generated,rimes:Object.fromEntries(['e','ei','en','i','ian','ang','ie'].map(k=>[k,s.rimes[k]||[]]))}));
 assert.deepEqual(report['zhou-fx'].rimes.i.sort(),['ei','i']);
 for(const value of ['ɿ','ɨ','ɯ','ɤ','ɯe','ɯi'])assert(!Object.values(report['zhou-fx'].rimes).flat().includes(value),'FX contamination: '+value);
 assert.deepEqual(report['zhou-fx'].rimes.en,['en']);
 for(const [source,record,rawCount] of [
  ['stedt-7fd6565400','stedt-rn-229677',1004],
  ['stedt-610ab69a37','stedt-rn-392976',1246]
 ]){
  assert.equal(wordIds.has(record),!preparedDictionary,record+' publication status');
  assert.equal(report[source].records,rawCount-Number(preparedDictionary));
 }
 assert.equal(report['stedt-24cc5bbb03'].records,151);
 assert.equal(report['yubao-60756'].records,2883);
 assert.equal(report['yubao-60757'].records,2008);
 assert.equal(report['yubao-60823'].records,2990);
 assert.equal(report['zhou-fx'].records,370);
 assert.equal(report['zhou-xr'].records,342);
 const tianNorth=report['stedt-cb523fc3dc:north'];
 const pojiao=report['129i49OLgzuSONFwWnK20mUjMJ5vH86FF'];
 const shilu=report['1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ'];
 assert.equal(tianNorth.records,1089);
 assert.deepEqual(tianNorth.tones['r|ǎ'],['21']);
 assert.equal(pojiao.records,22627);
 assert(pojiao.stored>50000);
 assert.deepEqual(pojiao.tones['f|á'],['35']);
 assert.deepEqual(pojiao.tones['r|ǎ'],['21']);
 assert.deepEqual(new Set(pojiao.tones['v|à']),new Set(['53','55']));
 assert(pojiao.unresolved.some(row=>row.reason==='原词表标记存疑'));
 // 熊猫 and 一件皮衣 have source IPA but no reviewed Ye spelling.
 assert.equal(shilu.records,3328);
 assert.equal(D.dictionaryImports['1oNGfCaarlgK3SAIf0Ga16fdluFNoawBZ'].articles,3330);
 assert(shilu.stored>10000);
 assert.deepEqual(shilu.tones['r|ǎ'],['21']);
 assert.deepEqual(report['yubao-60823'].tones['r|a'],['33']);
 assert.deepEqual(report['zhou-xr'].tones['r|ǎ'],['33']);
 assert.deepEqual(report['zhou-xr'].tones['v|à'],['54']);
 assert.deepEqual(report['yubao-60757'].tones['v|à'],['53']);
 assert(!report['yubao-60757'].tones['x|ā'].includes('53'));
 assert(report['yubao-60757'].rimes.an.includes('an'));
 assert(report['yubao-60757'].rimes.ang.includes('aŋ'));
 // No /n/–/ŋ/ contrast: an. The Longshan survey retains both spellings.
 for(const [id,symbol] of [
  ['zhou-ts','ã'],['zhou-fx','an'],['zhou-xr','ã'],
  ['yubao-60756','aŋ'],['yubao-60823','ã']
 ]){
  assert(report[id].rimes.an.includes(symbol),id+' should use an for '+symbol);
  assert(!Object.hasOwn(report[id].rimes,'ang'),id+' should not create an unsupported ang row');
 }
 assert.equal(vm.runInContext("northernSurveySpelling('laŋ55','60756').ye",context),'lanx');
 assert.equal(vm.runInContext("wanmipoSpelling('pã55').ye",context),'banx');
 // Each short-column vowel/consonant table has two balanced panels.
 const yangHtml=vm.runInContext("notationPairTables('yangchao',D)",context);
 const wanHtml=vm.runInContext("notationPairTables('wanmipo',D)",context);
 const longHtml=vm.runInContext("notationPairTables('longshan',D)",context);
 assert.equal((yangHtml.match(/class="np-split-host"/g)||[]).length,2);
 assert.equal((wanHtml.match(/class="np-split-host"/g)||[]).length,2);
 assert(!longHtml.includes('class="np-split-host"'));
 // The deployed route has no raw word attestations or unmerged comparison rows.
 // Its own prepared payload must preserve all source columns and their examples.
 context.prepared={notationPairs:JSON.parse(vm.runInContext('JSON.stringify(packNotationPairs(D))',context))};
 assert.equal(vm.runInContext("notationPairTables('longshan',prepared)",context),longHtml);
 assert.equal(vm.runInContext("notationPairTables('wanmipo',prepared)",context),wanHtml);
 assert(vm.runInContext("npCell('129i49OLgzuSONFwWnK20mUjMJ5vH86FF','tone','v|à',prepared).some(cell=>cell.examples.some(e=>e.raw&&e.locator))",context));
 assert(vm.runInContext("notationGuide()",context).includes('np-guide-split'));

 assert.equal(vm.runInContext("npIPASyllables('ȵie55')[0].onset",context),'ȵ');
 assert.equal(vm.runInContext("npIPASyllables('ȵie55')[0].text",context),'ȵie55');
 assert.equal(vm.runInContext("npCell('zhou-ts','onset','n',D).some(v=>v.value==='ȵ')",context),true);
 assert.equal(vm.runInContext("convertNotation('a33','zhou-xr').rows[0].ye",context),'ar');
 assert.equal(vm.runInContext("convertNotation('a54','zhou-xr').rows[0].ye",context),'av');
 assert.equal(vm.runInContext("northernSurveySpelling('laŋ53','60757').ye",context),'langv');
 assert.equal(vm.runInContext("northernSurveySpelling('lan53','60757').ye",context),'lanv');
 for(const id of ['stedt-7fd6565400','stedt-610ab69a37'])assert(!report[id].rimes.i.includes('ɨ')&&!report[id].rimes.i.includes('ɿ'));
 // Accepted-input noise must not appear unless an actual record produces that pair.
 assert.equal(vm.runInContext(`(()=>{const p=NOTATION_CONFIG.profiles.find(p=>p.id==='zhou-fx');return Object.hasOwn(p.rhymeMap,'ɯ')})()`,context),false);
 // Source IDs on a common document must not mix TS and FX.
 assert(!report['zhou-fx'].rimes.i.includes('ɨ'));
 const wordA={id:'np-synthetic',zh:'test',attestations:[{id:'np-A',source:'stedt-7fd6565400',term:'li55',dialect:'北部'}],notations:{ye:[{text:'gar',profile:'stedt-610ab69a37',attestationIds:['np-B']}]}};
 context.synthetic={words:[wordA],reconstructions:[]};
 assert.equal(vm.runInContext(`npRecords(synthetic,'stedt-7fd6565400')[0].stored.length`,context),0);
 // Stored exact pairs win over recomputation.
 wordA.notations.ye.push({text:'lif',profile:'stedt-7fd6565400',attestationIds:['np-A'],method:'user-reviewed'});
 assert.equal(vm.runInContext(`npIndexSource(synthetic,'stedt-7fd6565400').stored`,context),1);
 // No data at a different point may supply the FX column.
 context.empty={words:[],reconstructions:[{id:'synthetic-ts',dataset:'原始比较表 · all syllables',reflexes:{TS:'kɨ21'},locator:'test'}]};
 assert.equal(vm.runInContext(`npRecords(empty,'zhou-fx').length`,context),0);
 assert.equal(vm.runInContext("npSpellingSyllables('err')[0].rime",context),'er');
 assert.equal(vm.runInContext("npSpellingSyllables('jierr')[0].rime",context),'ier');
 const index=read('index.html');assert(index.includes('src="page-loader.js'));
 const loader=vm.createContext({window:{},document:{getElementById:id=>id==='main'?{innerHTML:''}:null}});
 vm.runInContext(read('page-loader.js'),loader);
 const group=vm.runInContext('SitePages.definitions.notation',loader);
 assert.deepEqual(Array.from(group.css),['notation-pairs.css']);
 assert.equal(group.files.filter(f=>f==='notation-pairs.js').length,1);
 assert(group.files.indexOf('notation-ui.js')<group.files.indexOf('notation-pairs.js'));
 let html=vm.runInContext('notationGuide()',context);
 if(out)fs.writeFileSync(path.join(out,'notation-guide.html'),html);
 assert(!html.includes('Matisoff'));
 assert(html.includes('data-pair-source="zhou-fx"'));
 const sourceReview=vm.runInContext(`sourceReviewView(NOTATION_CONFIG.profiles.find(p=>p.id==='zhou-fx'))`,context);
 assert(!sourceReview.includes('ɯi'));
 const syn=read('notation-ui.js');assert(!syn.includes('mappedSource(')&&!syn.includes('notationSourceRimeInventory'));
 assert.equal(vm.runInContext("convertNotation('kei21','zhou-fx').rows[0].ye",context),'gir');
 assert.equal(vm.runInContext("convertNotation('ei35','zhou-fx').rows[0].ye",context),'hxif');
 assert.equal(vm.runInContext("convertNotation('en35','zhou-fx').rows[0].ye",context),'enf');
 assert(vm.runInContext("!!convertNotation('kɯ21','zhou-fx').error",context));
 assert.equal(vm.runInContext("convertNotation('ʑiau55','zhou-xr').rows[0].ye",context),'yaox');
 console.log('All regression tests passed.');
})().catch(e=>{console.error(e);process.exitCode=1});

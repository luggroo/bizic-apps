// The light reader must render exactly the same cards, links and dialect tags
// as the complete reader, without the full profile, evidence or catalogue.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../site'));
const read=name=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'prepared',name+'.json.gz'))));
const home=read('home'),core=read('core'),packed=read('word-search');
assert(!Object.hasOwn(home,'editorialNotesByWordId'),'home should not include entry notes');
assert.equal(home.words.length,0);
const create=()=>vm.createContext({console,URL,URLSearchParams,document:{addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:()=>null}});
const run=(ctx,names)=>names.forEach(name=>vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:name}));
const light=create(),full=create();
const display=['ipa-normalize.js','notation-ui.js','southern-notation.js','yubao.js'];
const list=['semantic-categories.js','word-classes.js','word-index.js'];
run(light,[...display,...list,'homophone-search.js','homophones.js']);
run(full,['notation-profiles.js',...display,'notation-pairs.js',...list,'homophone-groups.js','homophones.js','entry-pronunciations.js','word-entry.js']);
const app=fs.readFileSync(path.join(root,'app.js'),'utf8').split("window.addEventListener('popstate'")[0];
for(const [ctx,data] of [[light,home],[full,core]]){
 vm.runInContext(app,ctx);
 ctx.data=data;ctx.payload=packed;
 vm.runInContext("D=data;S=Object.fromEntries([...(D.sourceVariants||[]),...D.sources].map(s=>[s.id,s]));D={...D,...WordIndex.unpack(payload)};W=Object.fromEntries(D.words.map(w=>[w.id,w]));",ctx);
}
assert.equal(vm.runInContext("typeof NOTATION_CONFIG+' '+typeof ENTRY_PHONES+' '+typeof HOMOPHONE_GROUPS",light),'undefined undefined undefined');
const plain=value=>JSON.parse(JSON.stringify(value));
assert.deepEqual(plain(vm.runInContext('HOMOPHONE_SEARCH',light)),plain(vm.runInContext('homophoneSearchData(HOMOPHONE_GROUPS,ENTRY_VARIETIES)',full)));
const words=vm.runInContext('D.words',light),complete=vm.runInContext('D.words',full);
let count=0;
for(const [i,w] of words.entries()){
 const { _cardIPA,...uncached}=complete[i];
 assert.equal(w.id,uncached.id);
 assert.deepEqual([...light.dialectTags(w)],[...full.dialectTags(uncached)],w.id+' dialect');
 for(const mode of Object.keys(w._display)){
  for(const ctx of [light,full]){ctx.mode=mode;vm.runInContext('spellingDisplay=mode;southernDisplay=mode',ctx);}
  assert.equal(light.wordCardNotation(w),full.wordCardNotation(uncached),w.id+' '+mode+' card');
  count++;
 }
}
const queries=vm.runInContext(`[...new Set(HOMOPHONE_GROUPS.flatMap(g=>g.flatMap(([p,forms])=>forms.flatMap(r=>[r[0],r[1],r[2],r[1].normalize('NFD').replace(/[\\u0300\\u0301\\u0304\\u030c\\u0331]/g,'').normalize('NFC'),longshanDisplayIPA(r[0])])))),'suo53','suɔ53','suo55']`,full);
for(const mode of ['accent','ye','poj'])for(const dialect of ['','北部','龙山','保靖碗米坡','保靖阳朝','南部']){
 for(const ctx of [light,full]){ctx.mode=mode;ctx.dialect=dialect;vm.runInContext("spellingDisplay=mode;southernDisplay=mode;state={...DEFAULT_STATE,dialect}",ctx);}
 const [a,b]=[light,full].map(ctx=>({state:vm.runInContext('state',ctx),search:vm.runInContext('Homophones.search',ctx)}));
 for(const q of queries){a.state.q=b.state.q=q;assert.equal(a.search(),b.search(),q+' '+mode+' '+dialect);}
}
// A later detail/notation route must register the identical full rule table.
run(light,['notation-profiles.js','notation-pairs.js','homophone-groups.js','entry-pronunciations.js','word-entry.js']);
assert.deepEqual(plain(vm.runInContext('NOTATION_CONFIG',light)),plain(vm.runInContext('NOTATION_CONFIG',full)));
console.log('PASS: '+count+' representative cards; '+words.length+' dialect tags; '+queries.length*18+' homophone query/mode/dialect combinations; identical deferred notation profiles.');

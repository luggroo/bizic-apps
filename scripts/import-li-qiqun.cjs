// Import the corrected Tasha dictionary transcription. The complete TSV lives outside Pages.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const vm = require('node:vm');
const formKeys = require('./lexical-form-keys.cjs');
const { senses } = require('./han-tujia-lexical-evidence.cjs');
const root = path.resolve(__dirname, '..');
const research = path.join(root, 'research/li-qiqun-2021');
const site = path.join(root, 'site');
const read = file => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
const write = (file, value) => fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(value), {level:9}));
const source = '1VDngCDDjw0JOIYIY2J0-024kzALIHJqf';
const book = '土家语汉语词典';
const location = '龙山县他砂乡齐心村';
const profile = vm.createContext({localStorage:{getItem:()=>null},document:{addEventListener(){}}});
for (const name of ['notation-profiles','ipa-normalize','notation-ui']) {
  vm.runInContext(fs.readFileSync(path.join(site, name+'.js'), 'utf8'),profile);
}

// Li et al., pp. 546–552. Keep the printed IPA separately from the site spelling.
const initials = {'tɕʰ':'q','tsʰ':'c','kʰ':'k','tʰ':'t','pʰ':'p','tɕ':'j','ts':'z',k:'g',p:'b',t:'d',s:'s',z:'r',j:'y',w:'w',m:'m',n:'n',l:'l','ŋ':'ng','ɣ':'hx',x:'h','ɕ':'x'};
const rimes = {a:'a',o:'o','ɤ':'e','ɿ':'i',i:'i',u:'u',ai:'ai',ei:'ei',au:'ao',ou:'ou',ia:'ia','iɛ':'ie',io:'io',iau:'iao',iou:'iu',ua:'ua',uai:'uai',uei:'ui','ã':'an','ẽ':'en','ĩ':'in','ũ':'ong','iã':'ian','iũ':'iong','uã':'uan','uẽ':'un'};
const tones = {'⁵⁵':'x','³⁵':'f','²¹':'r','⁵³':'v'};
function syllable(body,tone) {
  const initial = Object.keys(initials).find(key=>body.startsWith(key)) || '';
  const rime = body.slice(initial.length);
  // Appendix pp. 548–551 supplies the surface rime for these inflections.
  const inflected = {'iu':'iu','aɪ':'ai','ɿɪ':'ei','ɤɪ':'ei','oɪ':'ui','aiu':'ao','ɤu':'ao','ɿu':'ou'};
  let final = rimes[rime] || inflected[rime];
  // The two outcomes of iɛ+u are lexically conditioned. Li lists these forms.
  // Leave iɛ+u unresolved until the headword or example identifies the lexeme.
  if (rime==='ɨ' && ['p','pʰ','m'].includes(initial)) final='ii';
  if (rime==='ɨ' && ['k','kʰ','x','ɣ'].includes(initial)) final='i';
  if (!final || !tones[tone]) return '';
  let core = (initials[initial]||'')+final;
  core = profile.normalizeInitialGlides(core,body);
  return profile.pinyinPalatalCore(profile.normalizeNorthernSibilantRime(core))+tones[tone];
}
function transcribe(ipa) {
  const issues = new Set();
  const parts = ipa.normalize('NFC').match(/[\p{L}\p{M}]+[⁰¹²³⁴⁵⁶⁷⁸⁹]*|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[^\p{L}\p{M}⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu)||[];
  const ye = parts.map(part=>{
    if (/^[\s.,，。?？!！…·、；;：“”‘’（）()—\-]+$/u.test(part)) return part;
    const m = part.match(/^([\p{L}\p{M}]+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/u);
    const value = m && syllable(m[1],m[2]);
    if (!value) issues.add(part);
    return value || '';
  }).join('');
  return {ye:issues.size?'':ye,issues:[...issues]};
}
const joinedSentences = new Set(['88-27','88-30','93-27','124-31','132-19','136-28','211-26','282-33','305-29','321-29','392-28','420-8','424-31','428-17']);
const sentenceHead = r=>joinedSentences.has(r.printed_page+'-'+r.line)||(!r.pos && /\s/u.test(r.headword));

// Chinese and IPA sometimes touch. Titles in brackets and editorial cross-references
// belong to the source note. A printed dialogue can alternate languages repeatedly.
function examplePairs(raw) {
  const parts = raw.replace(/(?:又说成|现多说成|也说成|亦说成|又读成|同)\s*[［\[][^]*$/u,'')
    .replace(/^[\p{Script=Han}，]+[：:]\s*/u,'')
    .split(/[⑬-⑳㉑-㉟][^：:]*[：:]\s*|(?<=[\p{Script=Han}。？！，])\s*——\s*(?=[^\p{Script=Han}])|\s*[A-Z]\.\s*[^：:]*[：:]\s*/u);
  return parts.map(part=>{
    const index = part.search(/[\p{Script=Han}]/u);
    if (index<0) return {ipa:part.trim(),zh:''};
    const before = part.slice(0,index);
    const opener = before.match(/[（(“‘]$/u)?.[0]||'';
    return {ipa:before.slice(0,before.length-opener.length).trim(),zh:opener+part.slice(index).trim()};
  }).filter(pair=>pair.ipa||pair.zh);
}
const posNames={名:'名词',动:'动词',形:'形容词',数:'数词',量:'量词',代:'代词',副:'副词',介:'介词',助:'助词',叹:'叹词',连:'连词',语气:'语气词',拟:'拟声词',拟声:'拟声词'};
function labels(zh) {
  return new Set(zh.split(/同\s*\[|又说成|亦说成/u)[0].split(/[①-⑳；;，、。（(）)／/]/u)
    .map(s=>s.trim()).filter(s=>/^[\p{Script=Han}]{1,12}$/u.test(s)));
}
function indexTargets(core) {
  const byForm=new Map();
  for(const w of core.words){
    if(w.id.startsWith('li2021-')||w.sourceIds?.includes(source)) throw Error('Use a baseline prepared without this import');
    if(w.id.startsWith('baojing-shilu-')||w.dialect!=='北部'||(w.lexicalPrimaryVariety && w.lexicalPrimaryVariety.kind!=='longshan')||/保靖/.test(w.location||'')||['yubao-60756','yubao-60823'].includes(w.source))continue;
    const keys = new Set(w._ipa.map(s=>'ipa:'+s.replace(/\s/gu,'')));
    for(const v of w._display.ye||[]) if(!v.ambiguous) keys.add(formKeys([{text:v.text,sourceForms:v.ipaForms||w._ipa}])[0].key);
    for(const k of keys){
      if(!byForm.has(k))byForm.set(k,[]);
      byForm.get(k).push(w);
    }
  }
  return byForm;
}
function matchTargets(r,ye,index){
  const keys=['ipa:'+r.headword.replace(/\s/gu,'')];
  if(ye)keys.push(formKeys([{text:ye,sourceForms:[r.headword]}])[0].key);
  const pool=[...new Set(keys.flatMap(k=>index.get(k)||[]))];
  const glosses=labels(r.gloss);
  const equal=pool.filter(w=>[...labels(w.zh)].some(g=>glosses.has(g)));
  if(equal.length)return {matches:equal,pool,basis:'同形同义'};
  const synsets=new Set([...glosses].flatMap(g=>[...senses(g)]));
  const related=pool.filter(w=>[...labels(w.zh)].some(g=>[...senses(g)].some(s=>synsets.has(s))));
  return {matches:related,basis:'同形近义',pool};
}
function main() {
  const baseline=read(process.argv[2]||path.join(root,'build/data/prepared/core.json.gz'));
  const index=indexTargets(baseline);
  const buffer=zlib.gunzipSync(fs.readFileSync(path.join(research,'source.tsv.gz')));
  const lines=buffer.toString('utf8').replace(/\r?\n$/u,'').split(/\r?\n/u);
  const columns=lines.shift().split('\t');
  const dfile=path.join(site,'dictionary.json.gz'),mfile=path.join(site,'data.json.gz');
  const dict=read(dfile),data=read(mfile);
  dict.words=dict.words.filter(w=>w.source!==source);
  data.corpus=data.corpus.filter(c=>c.source!==source);
  const groups={},issues=[],mergeReview=[],seen=new Set();
  const withheld={words:[],corpus:[]};
  const decisions=new Map(fs.readFileSync(path.join(research,'reviewed-merges.tsv'),'utf8').trimEnd().split('\n').slice(1)
    .map(line=>{const [id,,target]=line.split('\t');return [id,target];}));
  const counts={rows:lines.length,tiers:{},publicWords:0,sentenceHeads:0,examples:0,publicExamples:0};
  function review(r,id,ipa,zh,reason){
    issues.push([r.priority_tier,r.printed_page,r.line,id,ipa,zh,reason]);
  }
  for(const line of lines){
    const fields=line.split('\t');
    if(fields.length!==columns.length)throw Error('Invalid source line '+line.slice(0,50));
    const r=Object.fromEntries(columns.map((k,i)=>[k,fields[i]]));
    const tier=r.priority_tier, id='li2021-'+r.printed_page+'-'+r.line;
    if(!/^P[0-4]$/u.test(tier)||seen.has(id))throw Error('Invalid tier or repeated ID '+id);
    seen.add(id);
    counts.tiers[tier]=(counts.tiers[tier]||0)+1;
    const visible=['P0','P1'].includes(tier)||/(?:pʰ?|m)ɨ/u.test(r.headword);
    const convert=(key,ipa,zh)=>{
      const form=transcribe(ipa);
      if(form.issues.length)review(r,key,ipa,zh,form.issues.join(' / '));
      return form.ye;
    };
    const addCorpus=(key,title,ipa,ye,original,originalIPA=ipa)=>{
      (visible?data:withheld).corpus.push({id:key,source,bookSentence:true,code:key.slice(7),genre:'例句',title,ipa,originalIPA,
        original,spellings:ye?[{ye,accent:profile.yeToAccent(ye)}]:[],annotation:ye?'':'原表标音待核',
        text:[title,ipa,ye,ye&&profile.yeToAccent(ye)].filter(Boolean).join('\n'),
        locations:[location],people:[],dialect:'北部',audio:'',page:+r.pdf_page,printedPage:+r.printed_page});
    };
    const ye=convert(id,r.headword,r.gloss);
    if(r.has_sic==='1')review(r,id,r.headword,r.gloss,'原表有校勘标记');
    const examples=[];
    for(const [gi,group] of (r.examples?r.examples.split(/\s*(?:\|\||｜｜)\s*/u):[]).entries()){
      for(const original of group.split(/\s*[|｜]\s*/u)){
        for(const pair of examplePairs(original)){
          const key=id+'-ex-'+(examples.length+1);
          const ipa=pair.ipa.replace(/[~～]/gu,r.headword);
          const spelling=convert(key,ipa,pair.zh);
          if(!ipa||!pair.zh||/[⁰¹²³⁴⁵⁶⁷⁸⁹]/u.test(pair.zh)) review(r,key,ipa,pair.zh,'例句与汉译边界');
          const form={ye:spelling,originalIPA:pair.ipa,ipa};
          examples.push({id:key,source,zh:pair.zh,forms:[form],original,page:r.printed_page,pdfPage:r.pdf_page,sourceGroup:gi+1});
          counts.examples++;
          addCorpus(key,pair.zh,ipa,spelling,original,pair.ipa);
          if(visible)counts.publicExamples++;
        }
      }
    }
    if(sentenceHead(r)){addCorpus(id,r.gloss,r.headword,ye,r.raw_entry);if(visible)counts.sentenceHeads++;continue;}
    const locator='第 '+r.printed_page+' 页', pos=r.pos.split('/').map(k=>posNames[k]||k).join('/');
    const att={id,source,term:r.headword,zh:r.gloss,pos,scheme:'IPA',locator,dialect:'北部',location,collection:book,
      originalIPA:r.headword,dictionarySource:{headword:r.headword,originalIPA:r.headword,page:r.printed_page,pdfPage:r.pdf_page,
      line:r.line,aspect:r.aspect,etymology:r.etymology_note,loanClass:r.loan_class,originalPos:r.pos,hasSic:r.has_sic==='1',text:r.raw_entry}};
    const w={id,source,sourceIds:[source],term:ye||r.headword,zh:r.gloss,en:'',pos,positions:pos?pos.split('/'):[],
      scheme:ye?'叶式拼音':'IPA',dialect:'北部',dialects:['北部'],location,locator,collection:book,collections:[book],
      attestations:[att],notations:{ipa:[{text:r.headword,method:'source',attestationIds:[id],originalTexts:[r.headword]}],
      ye:ye?[{text:ye,method:'source-converted',attestationIds:[id],ipaForms:[r.headword]}]:[]},...(examples.length?{examples}:{})};
    if(!visible){withheld.words.push(w);continue;}
    dict.words.push(w);counts.publicWords++;
    const {matches,basis,pool}=matchTargets(r,ye,index);
    const target=decisions.get(id);
    if(target){
      if(!pool.some(w=>w.id===target))throw Error('Changed reviewed form: '+id+' / '+target);
      (groups[target]??=[]).push(id);
    }
    else if(matches.length===1)(groups[matches[0].id]??=[]).push(id);
    else if(matches.length || pool?.length){
      const possible=matches.length?matches:pool;
      mergeReview.push([tier,r.printed_page,id,r.headword,ye,r.gloss,matches.length?basis+'有多个候选':'同音，核对有无引申关系',possible.map(w=>w.id+' '+w.zh).join(' | ')]);
    }
  }
  dict.sourceMergeGroups={...dict.sourceMergeGroups,[source]:Object.entries(groups).map(([id,ids])=>[id,...ids])};
  const topic='词汇与词义';
  const record={id:source,title:'《土家语汉语词典》（李启群等，2021）',mime_type:'text/tab-separated-values',size:String(buffer.length),
    url:'https://drive.google.com/file/d/'+source+'/view',originalBook:'https://drive.google.com/file/d/1-dENqCR7jWR71qgZkwn1xd84DUN5T1W9/view',
    topics:[topic],dialect:'北部',locations:[location],text:'',status:'词条已结构化',kind:'词表',grammarScope:'unassigned',
    description:'李启群、冉茂文、鲁美艳、唐生周、田洋编著。商务印书馆，2021年12月第1版。主要调查点为湖南省龙山县他砂乡齐心村。ISBN 978-7-100-16337-8。'};
  data.sources=[...data.sources.filter(s=>s.id!==source),record];
  const topicSources=data.topics.find(t=>t.name===topic).sources;
  if(!topicSources.includes(source))topicSources.push(source);
  data.dictionaryImports[source]={sha256:crypto.createHash('sha256').update(buffer).digest('hex'),...counts};
  write(dfile,dict);write(mfile,data);write(path.join(research,'withheld.json.gz'),withheld);
  for(const [name,header,rows] of [
    ['spellings','分级 页 行 编号 原记音 汉义 待核'.split(' '),issues],
    ['merges','分级 页 编号 原记音 叶式 汉义 待核 候选'.split(' '),mergeReview],
  ])fs.writeFileSync(path.join(research,name+'.tsv'),[header,...rows].map(r=>r.join('\t')).join('\n')+'\n');
  console.log({...counts,merged:Object.values(groups).flat().length,spellingReviews:issues.length,mergeReviews:mergeReview.length});
}
if(require.main===module)main();

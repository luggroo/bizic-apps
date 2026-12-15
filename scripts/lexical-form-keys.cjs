// Batch bridge for tools that use the reader's lexical comparison rules.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../site/word-merge.js'),'utf8'),context,{filename:'word-merge.js'});
function lexicalFormKeys(requests){
 return requests.map(request=>typeof request==='string'
  ?context.northernLexicalForm(request)
  :context.northernLexicalForm(request.text,request.sourceForms||[]));
}
module.exports=lexicalFormKeys;
if(require.main===module)process.stdout.write(JSON.stringify(lexicalFormKeys(JSON.parse(fs.readFileSync(0,'utf8'))))+'\n');

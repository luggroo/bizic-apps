// Development adapter for openTujiaCore(data, createBizicSession).
function createBizicSession({api,dict,withBuffers,readString},ipa=''){
  if(!api.tji_session_open)throw Error('Build the WASM reactor with --session');
  const valid=value=>typeof value==='string'&&!value.includes('\0');
  if(!valid(ipa))throw TypeError('Invalid IPA table');
  let handle=withBuffers([ipa],([s])=>api.tji_session_open(dict,s.addr));
  if(!handle)throw Error('Cannot open Bizic session');
  let menu=[];
  const outputs=['ye','marked','ipa','directIpa'];
  const intents=['mixed','lookup','reverse','handwritten','next','completion','syllable','ipaPrefix','nextGlyph'];
  return {
    query(input,{mode=0,output='marked',intent='mixed',chineseInput=0,
      handwritten=false,caret=-1,dialects=3,includeExtensions=true,learn=false}={}){
      menu=[];
      if(!handle||!valid(input)||!Number.isInteger(caret)||caret< -1||caret>input.length)return [];
      const json=withBuffers([input],([s])=>api.tji_session_query(handle,s.addr,mode,
        outputs.indexOf(output),intents.indexOf(intent),chineseInput,+handwritten,
        caret,dialects,+includeExtensions,+learn));
      if(!json)return [];
      menu=JSON.parse(readString(json)).map(Object.freeze);
      return menu.slice();
    },
    commit(choice){
      // Callers may sort or filter the menu. Never use its new index or displayed text.
      const index=menu.indexOf(choice);
      if(index<0||!api.tji_session_commit(handle,index))return false;
      menu=[];
      return true;
    },
    get history(){return handle?readString(api.tji_session_history(handle)):''},
    reset(history=''){
      menu=[];
      return !!handle&&valid(history)&&withBuffers([history],([h])=>!!api.tji_session_reset(handle,h.addr));
    },
    addPhrase(key,text){
      menu=[];
      return !!handle&&valid(key)&&valid(text)&&withBuffers([key,text],([k,t])=>
        !!api.tji_session_add_phrase(handle,k.addr,t.addr));
    },
    close(){
      if(handle)api.tji_session_close(handle);
      menu=[];handle=0;
    }
  };
}

// Isolated development copy of the website. The editor still owns its cursor,
// undo and persistent history, so import the actual ID history on each lookup.
function openSessionKeyboard(data) {
  const engine=openTujiaCore(data,createBizicSession);
  const session=engine.openSession();
  function query(input,mode,style,intent,history='',handwritten=false,chineseInput=0){
    if(!session.reset(history))return [];
    return session.query(input,{mode,output:style===1?'marked':'ye',intent,handwritten,chineseInput})
      .map(c=>({
        form:c.text,meaning:c.meaning,short:(c.phraseGloss||c.shortMeaning)+(c.composed?'‹组›':'')+
          (c.phraseGloss&&c.source==='suffix'?' · '+c.shortMeaning:''),
        ids:c.lexemeIds,sound:c.lastSyllable,hanSenseId:c.hanSenseId,kind:c.kind,
        syllable:c.syllableOnly,loan:c.plainHanLoan,length:c.consumed,
        ranges:c.joinedHanRanges,sessionChoice:c
      }));
  }
  return {...engine,
    lookup:(input,mode,style)=>query(input,mode,style,'lookup'),
    reverseChinese:(input,mode,style,...rest)=>query(input,mode,style,'reverse',...rest)
  };
}

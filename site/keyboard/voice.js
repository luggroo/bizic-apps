(() => {
  const asr='https://tujianlp-tujia-asr-demo.ms.show/gradio_api/call/transcribe';
  const tts='https://tujianlp-tujia-tts-demo.ms.show/gradio_api/call/synthesize';
  let pendingAudio=null,preview,capture=null,recognizing=false;
  const status=$('voiceStatus'),run=$('voiceRun'),record=$('voiceRecord'),upload=$('voiceFile'),recordLabel=$('voiceRecordLabel');
  const undo=$('voiceUndo'),cancel=$('voiceCancel'),retry=$('voiceRetry');
  let lastReading=null;
  function tell(message){status.textContent=message}
  function showMic(state,label){record.dataset.state=state;recordLabel.textContent=label}
  function syncActions(){
    record.disabled=recognizing||busy;
    cancel.hidden=!capture;
    speechState();
    upload.disabled=Boolean(capture)||recognizing;
    run.hidden=!pendingAudio;
    run.disabled=upload.disabled||!pendingAudio;
  }
  function previewAudio(file){
    if(preview)URL.revokeObjectURL(preview);
    preview=URL.createObjectURL(file);
    $('voiceAudio').src=preview;
    $('voiceAudio').hidden=false;
  }
  function stopTracks(stream){stream?.getTracks().forEach(track=>track.stop())}
  function releaseMic(current){
    clearTimeout(current.timer);
    stopTracks(current.stream);
    current.stream=null;
  }
  function clearCapture(current){
    capture=null;
    releaseMic(current);
    showMic('idle','语音输入');
    syncActions();
  }
  function transcribeCapture(current){
    clearCapture(current);
    if(!current.file.size){tell('没有录到声音，请重试。');return}
    previewAudio(current.file);
    recognize(current.file);
  }
  async function beginCapture(control){
    if(capture||recognizing||busy)return;
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){tell('浏览器无法录音，请上传音频。');return}
    stopSpeech();undo.hidden=true;retry.hidden=true;
    const current={control};
    capture=current;
    showMic('waiting','正在打开麦克风');
    tell(control==='activation'?'麦克风打开后开始录音。':'请保持按住，麦克风打开后开始录音。');
    syncActions();
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(capture!==current){stopTracks(stream);return}
      current.stream=stream;
      const type=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
      const recorder=type?new MediaRecorder(stream,{mimeType:type}):new MediaRecorder(stream);
      const chunks=[];
      current.recorder=recorder;
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onerror=()=>{
        if(capture!==current)return;
        clearCapture(current);
        tell('录音中断，请重试。');
      };
      recorder.onstop=()=>{
        if(capture!==current)return;
        releaseMic(current);
        current.file=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});
        if(current.released){transcribeCapture(current);return}
        showMic('ready','录音已满 30 秒');
        tell(control==='activation'?'再按一次麦克风开始识别。':'松开麦克风开始识别。');
      };
      recorder.start();
      showMic('recording','停止录音');
      tell('再点停止，长按可松手识别。');
      current.timer=setTimeout(()=>endCapture(current.control),30000);
    }catch{
      if(capture!==current)return;
      clearCapture(current);
      tell('无法访问麦克风，请检查权限或上传音频。');
    }
  }
  function endCapture(control,discard=false){
    const current=capture;
    if(!current||current.control!==control||current.released)return;
    if(discard||!current.recorder){
      clearCapture(current);
      tell(discard?'录音已取消。':'请按住麦克风，等录音开始后再松手。');
      return;
    }
    current.released=true;
    if(current.file)transcribeCapture(current);
    else if(current.recorder.state==='recording')current.recorder.stop();
  }
  let touch;
  cancel.onclick=()=>{if(capture)endCapture(capture.control,true)};
  record.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    event.preventDefault();
    if(capture){endCapture(capture.control);return}
    record.setPointerCapture(event.pointerId);
    touch={time:performance.now(),y:event.clientY};
    beginCapture(event.pointerId);
  });
  record.addEventListener('pointermove',event=>{
    if(capture?.control===event.pointerId&&touch)tell(touch.y-event.clientY>55?'松手取消':'上滑松开可取消。');
  });
  record.addEventListener('pointerup',event=>{
    if(capture?.control!==event.pointerId||!touch)return;
    const discard=touch.y-event.clientY>55;
    if(!discard&&performance.now()-touch.time<320)capture.control='activation';
    else endCapture(event.pointerId,discard);
    touch=null;
  });
  record.addEventListener('pointercancel',event=>endCapture(event.pointerId,true));
  record.addEventListener('lostpointercapture',event=>{if(capture?.control===event.pointerId&&!capture.released)endCapture(event.pointerId,true)});
  record.addEventListener('contextmenu',event=>event.preventDefault());
  record.addEventListener('keydown',event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();
    if(!event.repeat)beginCapture(event.key);
  });
  record.addEventListener('keyup',event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();
    endCapture(event.key);
  });
  record.addEventListener('blur',()=>{
    if(capture?.control===' '||capture?.control==='Enter')endCapture(capture.control,true);
  });
  record.addEventListener('click',event=>{
    if(event.detail!==0)return;
    if(capture?.control==='activation')endCapture('activation');
    else beginCapture('activation');
  });
  upload.onchange=e=>{
    const file=e.target.files[0];
    if(file){retry.hidden=true;pendingAudio=file;previewAudio(file);syncActions();tell('音频已准备好，可以开始识别。')}
    e.target.value='';
  };
  const dataUrl=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('无法读取音频'));reader.readAsDataURL(file)});
  async function gradio(endpoint,values){
    const signal=AbortSignal.timeout?.(90000);
    const response=await fetch(endpoint,{signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:values})});
    if(!response.ok){const detail=(await response.text()).slice(0,250);throw Error('服务连接失败（'+response.status+'）'+(detail.includes('SDK Token')?'：服务拒绝了浏览器请求':''));}const first=await response.json();
    if(!first.event_id)throw Error(first.error||'服务没有返回任务编号');
    const events=await fetch(endpoint+'/'+encodeURIComponent(first.event_id),{signal});if(!events.ok)throw Error('获取识别结果失败');
    const reader=events.body.getReader(),decoder=new TextDecoder();let pending='';
    while(true){const {value,done}=await reader.read();pending+=decoder.decode(value||new Uint8Array(),{stream:!done});
      let boundary;while((boundary=pending.search(/\r?\n\r?\n/))>=0){const chunk=pending.slice(0,boundary);pending=pending.slice(boundary).replace(/^\r?\n\r?\n/,'');
        const event=chunk.match(/^event:\s*(.+)$/m)?.[1],data=chunk.match(/^data:\s*(.+)$/m)?.[1];
        if(event==='error')throw Error('服务处理失败，请重试');if(event==='complete'&&data)return JSON.parse(data);
      }if(done)break;
    }throw Error('服务未返回结果');
  }
  const key=(s,toned=false)=>s.toLowerCase().normalize('NFD').replace(/[1-5]/g,c=>'¹²³⁴⁵'[+c-1]).replace(toned?/[^\p{L}\p{M}¹²³⁴⁵]/gu:/[^\p{L}\p{M}]/gu,'').replace(/g/g,'ɡ');
  const tones=s=>(s.replace(/[1-5]/g,c=>'¹²³⁴⁵'[+c-1]).match(/[¹²³⁴⁵]+/g)||[]).join('/');
  function dist(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(q[j-1]+1,p[j]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]}
  function matches(text){const h=key(text),t=tones(text),full=key(text,true);if(h.length<2||h.length>32||text.trim().split(/\s+/).length>5)return[];const max=h.length<5?0:h.length<9?1:2,out=[],seen=new Set();
    for(const entry of window.tujiaIpaEntries||[]){if(!(entry.mask&1)||entry.ipa.startsWith('-'))continue;const c=key(entry.ipa),ct=tones(entry.ipa);if(Math.abs(c.length-h.length)>max||t&&ct&&t.split('/').length!==ct.split('/').length)continue;const d=dist(h,c);if(d>max||d>0&&t!==ct)continue;out.push({...entry,d,tone:key(entry.ipa,true)===full})}
    out.sort((a,b)=>a.d-b.d||Number(b.tone)-Number(a.tone));return out.filter(e=>{if(seen.has(e.ipa))return false;seen.add(e.ipa);return true}).slice(0,12)
  }
  let resultText='';
  function result(text){resultText=text;$('voiceRaw').textContent=text;$('voiceResult').hidden=false;const list=$('voiceMatches');list.replaceChildren();
    for(const e of matches(text)){const b=button('',()=>insertVoice(e.ipa));b.append(node('b',e.ipa),node('span',e.meaning));list.append(b)}
    if(!list.childNodes.length)list.textContent='没有足够接近的词，可以使用原始结果。';
  }
  function insertVoice(value){if(draft.value)submit(draft.value);submit(value)}
  $('voiceInsert').onclick=()=>{if(resultText)insertVoice(resultText)};
  async function recognize(file){
    if(recognizing)return;
    pendingAudio=null;
    if(file.size>5*1024*1024){syncActions();tell('音频超过 5 MB，请缩短后重试。');return}
    const initial=editRevision;
    stopSpeech();undo.hidden=true;retry.hidden=true;
    recognizing=true;
    showMic('recognizing','正在识别');
    syncActions();
    tell('正在联网识别，可能需要几十秒…');
    try{const data=await gradio(asr,[await dataUrl(file),0,true,30,'v0.4']);const obj=typeof data[0]==='string'?JSON.parse(data[0]):data[0];if(!obj?.ok)throw Error(obj?.error||'识别失败');if(!obj.text_sup)throw Error('没有识别到音节，请重试');result(obj.text_sup);insertTranscript(obj.text_sup,initial)}
    catch(e){pendingAudio=file;retry.hidden=false;tell(e.message||'识别失败，请检查网络。')}
    finally{recognizing=false;showMic('idle','语音输入');syncActions()}
  }
  retry.onclick=()=>run.click();
  run.onclick=()=>{if(pendingAudio)recognize(pendingAudio)};
  // Northern IPA -> Ye from BaiBing's tujia-nlp 0.4.0 north.json (licenses/tujia-nlp-MIT.txt).
  const northern=new Map(Object.entries({"a":"a","ai":"ai","au":"ao","aŋ":"ang","ei":"ei","eŋ":"eng","i":"i","iɛ":"ie","ja":"ya","jau":"yao","ji":"yi","jiŋ":"ying","jo":"yo","jou":"you","joŋ":"yong","ju":"yu","juã":"yuan","jã":"yan","jũ":"yun","jɤ":"ye","ka":"ga","kai":"gai","kau":"gao","kaŋ":"gang","kei":"gei","keŋ":"geng","ki":"gi","ko":"go","koŋ":"gong","ku":"gu","kua":"gua","kuai":"guai","kuei":"gui","kuo":"guo","kuã":"guan","kã":"gan","kũ":"gun","kɤ":"ge","kʰa":"ka","kʰai":"kai","kʰau":"kao","kʰaŋ":"kang","kʰei":"kei","kʰi":"ki","kʰo":"ko","kʰou":"kou","kʰoŋ":"kong","kʰu":"ku","kʰua":"kua","kʰuai":"kuai","kʰuei":"kui","kʰuo":"kuo","kʰuã":"kuan","kʰũ":"kun","kʰɤ":"ke","la":"la","lai":"lai","lau":"lao","laŋ":"lang","lei":"lei","leŋ":"leng","li":"li","liau":"liao","liu":"liu","liã":"lian","liŋ":"ling","liɛ":"lie","lo":"lo","loŋ":"long","lu":"lu","luo":"luo","luã":"luan","lũ":"lun","lɤ":"le","ma":"ma","mau":"mao","maŋ":"mang","mei":"mei","meŋ":"meng","mi":"mi","miau":"miao","miã":"mian","miŋ":"ming","miɛ":"mie","mo":"mo","moŋ":"mong","mu":"mu","mũ":"mun","mɤ":"me","na":"na","neŋ":"neng","ni":"ni","niau":"niao","niã":"nian","niɛ":"nie","nã":"nan","o":"o","oŋ":"ong","pa":"ba","pai":"bai","pau":"bao","paŋ":"bang","pei":"bei","peŋ":"beng","pi":"bi","piau":"biao","piu":"biu","piã":"bian","piŋ":"bing","piɛ":"bie","po":"bo","poŋ":"bong","pu":"bu","pɤ":"be","pʰa":"pa","pʰai":"pai","pʰau":"pao","pʰaŋ":"pang","pʰei":"pei","pʰeŋ":"peng","pʰi":"pi","pʰia":"pia","pʰiã":"pian","pʰiŋ":"ping","pʰiɛ":"pie","pʰo":"po","pʰoŋ":"pong","pʰu":"pu","pʰũ":"pun","pʰɤ":"pe","sa":"sa","sai":"sai","sau":"sao","saŋ":"sang","sei":"sei","seŋ":"seng","si":"si","so":"so","sou":"sou","soŋ":"song","su":"su","suai":"suai","suei":"sui","suo":"suo","suã":"suan","sũ":"sun","sɤ":"se","ta":"da","tai":"dai","tau":"dao","taŋ":"dang","tei":"dei","teŋ":"deng","ti":"di","tiau":"diao","tiu":"diu","tiã":"dian","tiɛ":"die","to":"do","tou":"dou","toŋ":"dong","tsa":"za","tsai":"zai","tsau":"zao","tsaŋ":"zang","tsei":"zei","tseŋ":"zeng","tsi":"zi","tso":"zo","tsou":"zou","tsoŋ":"zong","tsu":"zu","tsua":"zua","tsuei":"zui","tsuo":"zuo","tsuã":"zuan","tsũ":"zun","tsɤ":"ze","tsʰa":"ca","tsʰai":"cai","tsʰau":"cao","tsʰaŋ":"cang","tsʰei":"cei","tsʰeŋ":"ceng","tsʰi":"ci","tsʰo":"co","tsʰoŋ":"cong","tsʰu":"cu","tsʰuei":"cui","tsʰuo":"cuo","tsʰuã":"cuan","tsʰũ":"cun","tsʰɤ":"ce","tu":"du","tuei":"dui","tuo":"duo","tuã":"duan","tũ":"dun","tɕi":"ji","tɕia":"jia","tɕiau":"jiao","tɕiu":"jiu","tɕiã":"jian","tɕiŋ":"jing","tɕiɛ":"jie","tɕʰi":"qi","tɕʰia":"qia","tɕʰiau":"qiao","tɕʰiu":"qiu","tɕʰiã":"qian","tɕʰiøŋ":"qiong","tɕʰiŋ":"qing","tɕʰiɛ":"qie","tɕʰu":"qu","tɤ":"de","tʰa":"ta","tʰai":"tai","tʰau":"tao","tʰaŋ":"tang","tʰeŋ":"teng","tʰi":"ti","tʰiau":"tiao","tʰiu":"tiu","tʰiã":"tian","tʰiŋ":"ting","tʰiɛ":"tie","tʰou":"tou","tʰoŋ":"tong","tʰu":"tu","tʰuei":"tui","tʰuo":"tuo","tʰuã":"tuan","tʰũ":"tun","wa":"wa","wai":"wai","wei":"wei","weŋ":"weng","wo":"wo","wu":"wu","wua":"wua","wã":"wan","wũ":"wun","xa":"ha","xai":"hai","xau":"hao","xaŋ":"hang","xei":"hei","xeŋ":"heng","xi":"hi","xo":"ho","xou":"hou","xoŋ":"hong","xu":"hu","xua":"hua","xuai":"huai","xuei":"hui","xuo":"huo","xuã":"huan","xũ":"hun","xɤ":"he","zo":"ro","zũ":"run","ŋa":"nga","ŋai":"ngai","ŋau":"ngao","ŋaŋ":"ngang","ŋeŋ":"ngeng","ŋo":"ngo","ũ":"un","ɕi":"i","ɕia":"ia","ɕiau":"iao","ɕiu":"iu","ɕiã":"ian","ɕiøŋ":"iong","ɕiŋ":"ing","ɕiɛ":"ie","ɣi":"hxi","ɣɤ":"hxe","ɤ":"e","ʐa":"ra","ʐaŋ":"rang","ʐeŋ":"reng","ʐi":"ri","ʐou":"rou","ʐoŋ":"rong","ʐu":"ru","ʐua":"rua","ʐuo":"ruo","ʐuã":"ruan","ʐɤ":"re"}));
  const toneLetters={'55':'x','35':'f','21':'r','53':'v'};
  const marked=new Map(),yeByMarked=new Map();
  for(const [base,...tones] of earlySyllables){
    tones.forEach((t,i)=>{const ye=base+'xfrv'[i];marked.set(ye,t);yeByMarked.set(t,ye)});
  }
  function fromIPA(token){
    const value=token.replace(/[¹²³⁴⁵]/g,c=>String('¹²³⁴⁵'.indexOf(c)+1));
    const parts=value.match(/^(.+?)(55|35|21|53)$/u);
    if(!parts)return;
    const shape=parts[1].normalize('NFC').replace(/ɡ/g,'g');
    const base=northern.get(shape)||northern.get(shape.replace(/ɿ/g,'i').replace(/ə/g,'ɤ'))
      ||northern.get(shape.replace(/ɲ/g,'ȵ').replace(/ĩ/g,'iŋ').replace(/ã/g,'aŋ').replace(/ẽ/g,'eŋ').replace(/ũ/g,'oŋ'));
    if(base)return base+toneLetters[parts[2]];
  }
  function convertTranscript(text){
    if(mode===3)return {value:text};
    const han=compositionMode()===1,ye=text.trim().split(/\s+/).map(raw=>({raw,word:fromIPA(raw)}));
    const lexicon=new Map();
    for(const entry of allWords){
      const prior=lexicon.get(entry.word);
      if(!prior||entry.frequency>prior.frequency)lexicon.set(entry.word,entry);
    }
    const forms=[],readings=[];
    let fallback=false;
    for(let i=0;i<ye.length;){
      const first=ye[i];
      let size=1,word=first.word,entry;
      if(word){
        let key='';
        for(let j=i;j<Math.min(i+8,ye.length)&&ye[j].word;j++){
          key+=ye[j].word;
          if(lexicon.has(key)){entry=lexicon.get(key);size=j-i+1;word=key}
        }
      }
      const form=han?(entry?.recommended||earlyHan[word]?.[2]||earlyHan[word]?.[0])
        :orthography==='ye'?word:(entry?.diacritic||marked.get(word));
      if(!form)fallback=true;
      forms.push(form||first.raw);
      readings.push(word||first.raw);
      i+=form?size:1;
    }
    return {value:forms.join(han?'':' '),reading:readings.join(' '),fallback};
  }
  function speechText(text){
    if(lastReading?.text===text)return lastReading.reading;
    if(/\p{Script=Han}/u.test(text)){
      const possible=new Set(allWords.filter(e=>e.recommended===text).map(e=>e.word));
      if(possible.size!==1)throw Error('请使用拼音或音标朗读。');
      return [...possible][0];
    }
    if(/[¹²³⁴⁵1-5]/u.test(text))return text;
    return text.normalize('NFC').toLowerCase().replace(/[\p{L}\p{M}]+/gu,word=>{
      if(!/\p{M}/u.test(word.normalize('NFD')))return word;
      // Match whole words first: húnī is huf+nix, not hunf+ix.
      const known=allWords.find(e=>e.diacritic===word);
      if(known)return known.word;
      const parts=[''];
      for(let i=0;i<word.length;i++){
        if(parts[i]===undefined)continue;
        for(let j=i+1;j<=Math.min(i+10,word.length);j++){
          const ye=yeByMarked.get(word.slice(i,j));
          if(ye&&parts[j]===undefined)parts[j]=parts[i]+ye;
        }
      }
      if(!parts[word.length])throw Error('请使用拼音或音标朗读。');
      return parts[word.length];
    });
  }
  function insertTranscript(raw,initial){
    const {value,reading,fallback}=convertTranscript(raw);
    if(initial!==editRevision||draft.value||output.selectionStart!==output.selectionEnd){
      $('voiceMore').open=true;tell('识别期间内容已改变，结果见详情。');return;
    }
    const before=output.value,groups=output.noteGroups(),start=output.selectionStart,end=output.selectionEnd;
    insertVoice(value);
    if(reading&&/\p{Script=Han}/u.test(value))lastReading={text:value,reading};
    const revision=editRevision;
    undo.hidden=false;
    undo.onclick=()=>{
      undo.hidden=true;
      if(revision!==editRevision)return;
      output.value=before;output.restoreGroups(groups);output.setSelectionRange(start,end);
      output.oninput();tell('已撤销');
    };
    tell(fallback?'未能转换的音节保留为音标。':'已插入');
    const undoAction=undo.onclick;
    setTimeout(()=>{if(undo.onclick===undoAction)undo.hidden=true},10000);
  }
  const NAME_BYTES=60;
  const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
  function audioFilename(value){
   const prefix='生成语音-',ext='.wav';
   const text=value.normalize('NFC').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,'')
     .replace(/[<>:"/\\|?*\p{Cc}\s]+/gu,' ').trim();
   const encoder=new TextEncoder();
   let available=NAME_BYTES-encoder.encode(prefix+ext).length,stem='';
   const parts=graphemes?graphemes.segment(text):(text.match(/\P{M}\p{M}*|\p{M}+/gu)||[]);
   for(const part of parts){
    const glyph=part.segment??part,bytes=encoder.encode(glyph).length;
    if(bytes>available)break;
    stem+=glyph;available-=bytes;
   }
   return prefix+(stem.trimEnd()||'朗读')+ext;
  }
  const speak=$('voiceSpeak'),label=$('speechLabel'),player=$('voiceSpeechAudio'),sample=new Audio();
  let busy=false,active=null;
  function selection(){
    const a=output.selectionStart,b=output.selectionEnd;
    return a!==b&&(a!==0||b!==output.value.length)?output.value.slice(a,b):'';
  }
  function speechState(){
    speak.disabled=busy||!!capture||recognizing||(!active&&!output.value.trim());
    const caption=busy?'正在生成语音…':active?'停止朗读':selection()?'朗读选段':'朗读全文';
    if(label.dataset.caption!==caption){label.dataset.caption=caption;label.textContent=caption}
  }
  function stopSpeech(){
    if(active){active.pause();active.currentTime=0;active=null}
    speechState();
  }
  for(const el of [player,sample]){
    el.onplay=()=>{if(active&&active!==el)active.pause();active=el;speechState()};
    el.onpause=()=>{if(active===el){active=null;speechState()}};
  }
  document.addEventListener('selectionchange',speechState);
  new MutationObserver(speechState).observe(output,{childList:true,subtree:true,characterData:true});
  speechState();
  speak.onclick=async()=>{
    if(active){stopSpeech();return}
    const part=selection(),text=(part||output.value).trim();
    if(!text||busy)return;
    busy=true;record.disabled=true;upload.disabled=true;run.disabled=true;speechState();
    try{
      const data=await gradio(tts,[speechText(text),'auto',1.0,'v0.5']);
      const link=data?.[0]?.url;
      if(!link||new URL(link).origin!==new URL(tts).origin)throw Error('没有生成音频');
      const response=await fetch(link,{redirect:'error'});
      if(!response.ok)throw Error('没有生成音频');
      const blob=await response.blob();
      const header=await blob.slice(0,12).text();
      if(!header.startsWith('RIFF')||!header.endsWith('WAVE'))throw Error('没有生成音频');
      const el=part?sample:player;
      if(el.src)URL.revokeObjectURL(el.src);
      el.src=URL.createObjectURL(blob);
      if(!part){
        const name=audioFilename(text);
        $('voiceSave').href=el.src;$('voiceSave').download=name;$('speechName').textContent=name;
        $('speechFile').hidden=false;
      }
      tell('语音已生成。');
      try{await el.play()}catch{tell(part?'无法播放':'自动播放失败，请点播放器上的播放按钮。')}
    }catch(e){tell(e.message||'语音生成失败，请重试。')}
    finally{busy=false;syncActions();speechState()}
  };
  window.addEventListener('pagehide',()=>{if(capture)clearCapture(capture)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&capture)endCapture(capture.control,true)});
  function resize(){window.parent.postMessage({type:'keyboard-height',height:Math.ceil($('play').getBoundingClientRect().bottom+window.scrollY+12)},location.origin)}
  new ResizeObserver(resize).observe($('play'));window.addEventListener('load',resize);
})();

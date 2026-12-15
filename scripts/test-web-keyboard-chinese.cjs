const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../site');
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+(pathname==='/keyboard/'?pathname+'index.html':pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try {
    const data=fs.existsSync(file)?fs.readFileSync(file):zlib.gunzipSync(fs.readFileSync(file+'.gz'));
    res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/octet-stream'}).end(data);
  }catch{return res.writeHead(404).end();}
});
async function testEmbeddedKeyboard(browser){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  try{
    const host='http://127.0.0.1:'+server.address().port+'/host';
    await page.route(host,route=>route.fulfill({contentType:'text/html',body:
      '<!doctype html><iframe width="800" height="1500" src="/keyboard/"></iframe>'}));
    let attempts=0;
    await page.route('**/engine-data.js*',async route=>{
      if(++attempts===1)return route.fulfill({status:503,body:''});
      await gate;
      await route.continue();
    });
    await page.goto(host);
    const frame=page.frameLocator('iframe');
    const click=id=>frame.locator('#'+id).click({timeout:5000});
    const switchTo=async (id,panel)=>{
      await click(id);
      assert.equal(await frame.locator('#'+id).getAttribute('aria-pressed'),'true');
      assert(await frame.locator('#'+panel).isVisible());
    };
    const wheel=async selector=>{
      await frame.locator(selector).hover();
      const before=await page.evaluate(()=>scrollY);
      await page.mouse.wheel(0,95);
      await page.waitForFunction(y=>scrollY>y,before,{timeout:3000});
    };
    await frame.locator('#retryEngine').waitFor();
    await switchTo('ipaMode','ipaKeys');
    await page.keyboard.type('p');
    await frame.locator('#ipaKeys [data-symbol="i"]').click();
    await frame.locator('#ipaKeys [data-symbol="³⁵"]').click();
    assert.equal(await frame.locator('#draft').inputValue(),'pi³⁵');
    await wheel('#ipaKeys [data-symbol="p"]');
    await switchTo('typeMode','keys');
    await page.keyboard.type('ga');
    assert.equal(await frame.locator('#draft').inputValue(),'ga');
    await wheel('#keys [data-letter="a"]');
    await switchTo('handMode','hand');
    await click('retryEngine');
    await wheel('#canvas');
    const pad=frame.locator('#canvas');
    await pad.scrollIntoViewIfNeeded();
    const {x,y,width,height}=await pad.boundingBox();
    await page.mouse.move(x+width*.2,y+height*.5);
    await page.mouse.down();
    await page.mouse.move(x+width*.8,y+height*.5,{steps:5});
    await page.mouse.up();
    assert.equal(await frame.locator('#han button').count(),0);
    release();
    await frame.locator('#engineLoad').waitFor({state:'hidden'});
    const match=frame.locator('#han button').filter({hasText:'一'}).first();
    await match.waitFor({timeout:5000});
    await match.click();
    assert.equal(await frame.locator('#result').textContent(),'一');
    await switchTo('ipaMode','ipaKeys');
    assert.equal(await frame.locator('#draft').inputValue(),'pi³⁵');
    await switchTo('typeMode','keys');
    assert.equal(await frame.locator('#draft').inputValue(),'ga');
    await wheel('#candidates');
    assert.deepEqual(errors,[]);
    console.log('PASS: embedded mode switching, keyboard focus, wheel scrolling, stroke and draft recovery');
  }finally{release();await page.close()}
}
async function run(browser,mobile){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    await page.route('**/engine-data.js*',async route=>{await gate;await route.continue()},{times:1});
    await page.goto('http://127.0.0.1:'+server.address().port+'/keyboard/',{waitUntil:'domcontentloaded'});
    const progress=page.locator('#inputSettings #engineLoad');
    const positions=()=>page.evaluate(()=>['inputDock','keyboardPanel','keys'].map(id=>document.getElementById(id).getBoundingClientRect().top));
    await page.locator('#keys button').first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert(await progress.isVisible());
    const before=await positions();
    await progress.evaluate(el=>{el.dataset.percent='99%';el.querySelector('progress').value=99});
    assert.deepEqual(await positions(),before,'progress label must not move the keyboard');
    const early=page.locator('#draft');
    const forms=()=>page.evaluate(()=>candidateItems.map(c=>c.form));
    await early.fill('ga');
    assert.deepEqual((await forms()).slice(0,5),['ga','gā','gá','gǎ','gà']);
    await page.locator('#candidates .word').nth(2).click();
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá');
    await page.locator('#menuSpell').click();
    await early.fill('ga');
    assert.deepEqual((await forms()).slice(0,5),['ga','gax','gaf','gar','gav']);
    await early.press('3');
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá gaf');
    await page.locator('#menuHan').click();
    await early.fill('ga');
    assert.equal((await forms())[1],'架');
    assert.deepEqual(await positions(),before);
    await page.locator('#menuSpell').click();
    await early.fill('zzzz');
    assert.deepEqual(await forms(),['zzzz']);
    await page.locator('#menuMarked').click();
    await early.fill('gaf');
    assert.deepEqual(await forms(),['gaf','gá']);
    await early.fill('ga');
    await early.evaluate(e=>e.setSelectionRange(1,1));
    release();
    await progress.waitFor({state:'hidden'});
    await page.evaluate(()=>document.fonts.ready);
    assert.deepEqual(await positions(),before,'finishing startup must not move the keyboard');
    assert.deepEqual(await early.evaluate(e=>[e.value,e.selectionStart,e.selectionEnd]),['ga',1,1]);
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá gaf');
    assert(await page.evaluate(()=>candidateItems.some(c=>c.short?.includes('吃'))));
    await early.fill('');
    await page.locator('#result').evaluate(e=>{e.value='';e.dispatchEvent(new Event('input'))});
    const calls=[];
    await page.route('https://tujianlp-*.ms.show/**',async route=>{
      const req=route.request(),url=req.url();
      const headers={'Access-Control-Allow-Origin':'*'};
      if(req.method()==='POST'){
        calls.push([url.split('/').at(-1),req.postDataJSON().data]);
        return route.fulfill({headers,json:{event_id:'test'}});
      }
      if(url.endsWith('/test')){
        const result=url.includes('/transcribe/')?[JSON.stringify({ok:true,text_sup:'pi³⁵ tsi⁵⁵ kʰa²¹'})]:
          [{url:'https://tujianlp-tujia-tts-demo.ms.show/gradio_api/file=sample.wav'}];
        return route.fulfill({headers,contentType:'text/event-stream',body:'event: complete\ndata: '+JSON.stringify(result)+'\n\n'});
      }
      return route.fulfill({headers,contentType:'audio/wav',body:'RIFF0000WAVE'});
    });
    await page.locator('#voiceMore summary').click();
    for(const [id,expected] of [['menuSpell','bifzixkar'],['menuHan','秘兹佧'],['menuMarked','bízīkǎ']]){
      await page.locator('#'+id).click();
      await page.setInputFiles('#voiceFile',{name:'test.wav',mimeType:'audio/wav',buffer:Buffer.from('test')});
      await page.locator('#voiceRun').click();
      await page.locator('#voiceUndo').waitFor();
      assert.equal(calls.at(-1)[0],'transcribe');
      assert.deepEqual(calls.at(-1)[1].slice(1),[0,true,30,'v0.4']);
      assert.equal(await page.evaluate(()=>output.value),expected);
      await page.locator('#voiceUndo').click();
      assert.equal(await page.evaluate(()=>output.value),'');
    }
    await page.locator('#voiceMore summary').click();
    assert(!(await page.locator('#speechFile').isVisible()));
    await page.evaluate(()=>{output.value='húnī dàhǎ niè cái kā '.repeat(4).trim();output.oninput()});
    await page.locator('#voiceSpeak').click();
    await page.locator('#voiceSave').waitFor();
    assert(await page.locator('#voiceSpeechAudio').isVisible());
    assert(await page.locator('.voice-bar + #speechFile + #voiceMore:not([open])').isVisible(),
      'generated speech is directly below the speech controls and visible with upload details closed');
    assert.deepEqual(calls.at(-1),['synthesize',['hufnix davhar niev caif kax '.repeat(4).trim(),'auto',1,'v0.5']]);
    const name=await page.locator('#voiceSave').getAttribute('download');
    assert(name.startsWith('生成语音-húnī dàhǎ')&&name.endsWith('.wav')&&Buffer.byteLength(name)<=60);
    assert.equal(await page.locator('.voice-credits a[href*="TujiaNLP"]').count(),2);
    await page.evaluate(()=>{output.value='';output.oninput()});
    await page.locator('#result').click();
    const draft=page.locator('#draft');
    const choices=()=>page.evaluate(()=>candidateItems.map(c=>({form:c.form,short:c.short,source:c.source})));
    const fill=async value=>{await draft.fill(value);return choices()};
    const choose=async (form,gloss)=>{
      for(let pageNo=0;pageNo<50;pageNo++){
        const cards=page.locator('#candidates button.word').filter({has:page.locator('strong').getByText(form,{exact:true})});
        const matched=gloss?cards.filter({hasText:gloss}):cards;
        if(await matched.count()){await matched.first().click();return;}
        const next=page.locator('#nextCandidates');if(await next.isDisabled())break;await next.click();
      }
      throw Error('Candidate unavailable: '+form+' / '+gloss);
    };
    // A primary meaning of a multi-sense word outranks a single-sense word
    // for the same displayed gloss. Distinct glosses get one representative
    // before any gloss gets a second one.
    const diversity=await page.evaluate(()=>{
      const card=(form,short,meaning,source='reverse',consumed=2)=>({form,short,meaning,source,consumed,kind:0});
      const raw={form:'raw',source:'verbatim',kind:0};
      const a=card('A','走','走'), b=card('B','走','走；离开；出发');
      const c=card('C','走','跑；走；逃'), d=card('D','吃','吃'), e=card('E','看','看');
      const f=card('F','走','走');
      const list=[raw,a,c,b,f,d,e];
      const ordered=diversifyCandidateMeanings(list);
      return {
        first:ordered.map(x=>x.form),
        unchanged: list.map(x=>x.form),
        exact:diversifyCandidateMeanings([
          card('exact','走','走','exact'),card('weak','走','走；离开','completion'),d
        ]).map(x=>x.form),
        qualified:diversifyCandidateMeanings([
          card('clothes','穿（衣服）','穿（衣服）'),card('hole','穿（孔）','穿（孔）'),card('again','穿（衣服）','穿（衣服）')
        ]).map(x=>x.form),
        parts:candidateGlossParts('走；跑（奔跑、逃跑）；走；逃')
      };
    });
    assert.deepEqual(diversity.first,['raw','B','D','E','A','F','C']);
    assert.deepEqual(diversity.unchanged,['raw','A','C','B','F','D','E']);
    assert.deepEqual(diversity.exact,['exact','D','weak']);
    assert.deepEqual(diversity.qualified,['clothes','hole','again']);
    assert.deepEqual(diversity.parts,['走','跑(奔跑、逃跑)','逃']);
    for(const query of ['yiqi','chang','quan','hang','yue','chong']){
      const ranked=await fill(query);
      console.log('RANK '+(mobile?'mobile':'desktop')+' '+query+' '+JSON.stringify(ranked.slice(0,12)));
      if(query==='yiqi'){
        const reverse=ranked.filter(c=>c.source==='reverse');
        assert(reverse.some(c=>['dàhǎ','dāhǎ','dáhā'].includes(c.form)&&c.short==='一起'),'daha is available');
        assert(['dàhǎ','dāhǎ','dáhā'].includes(reverse.find(c=>c.short==='一起')?.form),'daha leads 一起');
      }
      if(query==='chang'){
        assert(ranked.some(c=>c.form==='长'),'polyphonic fallback 长');
        assert(ranked.some(c=>c.source==='reverse'&&c.short==='长'),'polyphonic reverse 长');
      }
    }
    const rankingCheck=await page.evaluate(()=>{
      const native={form:'甲',source:'reverse',kind:0,consumed:4,short:'圈',meaning:'圈'};
      const loan={form:'权',source:'reverse',kind:0,consumed:4,short:'权',rankingLoan:true};
      const rare={form:'龘',source:'exact',kind:1,consumed:4};
      const common={form:'全',source:'exact',kind:1,consumed:4};
      return webCandidatePolicy.sort([loan,rare,common,native],4).map(c=>c.form);
    });
    assert.deepEqual(rankingCheck,['甲','全','权','龘']);
    let cs=await fill('keai');assert(cs.some(c=>c.form==='rè'),'可爱');
    const toggle=page.locator('#chineseLookup');
    assert(await toggle.isVisible());
    assert(await page.locator('#rememberWords').isVisible());
    const wordSettingsRight=await page.locator('#wordOptions').evaluate(el=>
      el.getBoundingClientRect().right-el.querySelector('#clearRememberedWords').getBoundingClientRect().right);
    assert(Math.abs(wordSettingsRight)<1,'remembered word controls are right-aligned: '+wordSettingsRight);
    assert.equal(await page.locator('#inputSettings').evaluate(el=>el.getBoundingClientRect().bottom<=document.getElementById('result').getBoundingClientRect().top),true);
    assert.equal(await page.locator('#menuMarked').getAttribute('aria-pressed'),'true');
    await page.locator('#menuSpell').click();
    assert.equal(await page.locator('#menuSpell').getAttribute('aria-pressed'),'true');
    await page.locator('#menuMarked').click();
    const learning=page.locator('#rememberWords');
    await learning.uncheck();
    assert.equal(await page.evaluate(()=>localStorage.getItem('tujia-site-learning')),'off');
    await learning.check();
    assert.equal(await page.evaluate(()=>localStorage.getItem('tujia-site-learning')),'on');
    await toggle.uncheck();cs=await choices();assert(!cs.some(c=>c.form==='rè'));
    await toggle.check();
    const chineseSettings=page.getByRole('button',{name:'汉语输入设置',exact:true});
    const dialog=page.getByRole('dialog',{name:'汉语输入设置',exact:true});
    const mandarin=dialog.getByRole('checkbox',{name:'普通话',exact:true});
    const southwestern=dialog.getByRole('checkbox',{name:'西南官话',exact:true});
    const open=()=>chineseSettings.click();
    const close=()=>dialog.getByRole('button',{name:'完成'}).click();
    const meal=(items)=>items.some(c=>c.source==='reverse'&&c.short==='吃饭'&&c.form==='zǐ gá');
    assert(!(await dialog.isVisible()),'settings start closed');
    assert(meal(await fill('chifan')),'standard Mandarin phrase');
    assert(meal(await fill('qihuan')),'regional phrase is enabled by default');
    await open();
    assert(await mandarin.isChecked() && await southwestern.isChecked(),'both varieties are checked');
    const labials=dialog.getByRole('checkbox',{name:'f / hu',exact:true});
    const retroflex=dialog.getByRole('checkbox',{name:'z / c / s = zh / ch / sh',exact:true});
    for(const pair of ['f / hu','z / c / s = zh / ch / sh','n / l','an / ang','en / eng','in / ing']){
      assert(await dialog.getByRole('checkbox',{name:pair,exact:true}).isChecked(),pair+' is enabled by default');
    }
    await southwestern.uncheck();
    await close();
    assert.equal(await draft.inputValue(),'qihuan','opening and closing settings preserves the draft');
    assert(meal(await fill('chihuan')),'f / hu recognizes a full phrase');
    await open();
    await labials.uncheck();
    assert(!meal(await choices()),'removing f / hu refreshes the current draft');
    await labials.check();
    await retroflex.uncheck();
    await close();
    assert(!meal(await fill('cihuan')),'turning off the grouped pair removes ch / c matches');
    await open();
    await retroflex.check();
    assert(meal(await choices()),'a phrase may use two selected pairs');
    await southwestern.check();
    await close();
    assert(meal(await fill('qihuan')),'Southwestern Mandarin phrase');
    assert(meal(await fill("qi'huan")),'regional phrase with an explicit syllable break');
    await open();
    await southwestern.uncheck();
    await close();
    assert(!meal(await fill('qihuan')),'regional matches turn off independently');
    assert(meal(await fill('chifan')),'Mandarin stays enabled');
    await open();
    await southwestern.check();
    await mandarin.uncheck();
    assert(await labials.isDisabled(),'fuzzy pairs depend on Mandarin');
    await close();
    assert(!meal(await fill('chifan')),'Mandarin matches turn off independently');
    assert(meal(await fill('qihuan')),'regional matches stay enabled');
    await open();
    await southwestern.uncheck();
    await close();
    assert(!meal(await fill('qihuan')) && !meal(await fill('chifan')),'disabling both turns off Chinese reverse lookup');
    await open();
    await mandarin.check();
    await southwestern.check();
    await dialog.getByRole('checkbox',{name:'n / l',exact:true}).uncheck();
    await close();
    await toggle.uncheck();
    assert(!(await chineseSettings.isVisible()));
    assert(!meal(await choices()),'Chinese lookup switch disables both varieties');
    await toggle.check();
    await page.reload();
    await open();
    assert(await mandarin.isChecked() && await southwestern.isChecked(),'both settings are saved');
    assert(await dialog.getByRole('checkbox',{name:'z / c / s = zh / ch / sh',exact:true}).isChecked(),'fuzzy switches are saved');
    assert(!(await dialog.getByRole('checkbox',{name:'n / l',exact:true}).isChecked()),'a disabled fuzzy pair stays disabled after reload');
    await close();
    assert(meal(await fill('qihuan')),'saved regional setting applies after reload');
    await choose('zǐ gá','吃饭');
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'zǐ gá');
    await page.locator('#result').evaluate(e=>{e.value='';e.setSelectionRange(0,0);e.dispatchEvent(new Event('input',{bubbles:true}))});
    await open();
    await labials.uncheck();
    await dialog.getByRole('checkbox',{name:'z / c / s = zh / ch / sh',exact:true}).uncheck();
    await page.keyboard.press('Escape');
    assert(!(await dialog.isVisible()),'Escape closes the settings dialog');
    for(const [input,form,gloss] of [
      ['chile','gá-lie','吃了'],['yaochile','gá-hu','要吃了'],
      ['zhengzaichi','gá-la','正在吃'],['zaichi','gá-la','在吃'],
      ['chizhe','gá-bo','吃着'],['chidao','gá-bo','吃倒'],['chiguo','gá-bola','吃过'],
      ['yaole','gá-liao','咬过了'],['yaoguole','gá-bolu','咬过了']]){
      cs=await fill(input);assert(cs.some(c=>c.form===form&&c.short===gloss),input+' '+form);
    }
    cs=await fill('chiguole');
    for(const form of ['gá-liao','gá-bolu'])assert(cs.some(c=>c.form===form&&c.short==='吃过了'),form);
    await choose('gá-bolu','吃过了');
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá-bolu');
    cs=await choices();assert(cs.some(c=>c.form==='~xi'&&c.short==='的、得'));
    await choose('~xi');assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá-bolu-xi');
    await page.locator('#result').evaluate(e=>{e.value='';e.setSelectionRange(0,0);e.dispatchEvent(new Event('input',{bubbles:true}))});
    cs=await fill('chi');assert(cs.some(c=>c.form==='gá'&&c.source==='reverse'));
    await choose('gá');cs=await choices();assert(cs.some(c=>c.form==='~la'&&c.short==='正在'));
    assert(cs.some(c=>c.form==='~mǒ')&&cs.some(c=>c.form==='~lǔ'));
    assert(!cs.some(c=>c.form==='~duohu'));
    cs=await fill('d');assert(cs.some(c=>c.form==='~duohu'&&c.short==='可以……了'));
    await fill('');await choose('~la');assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá-la');
    const frequencies=await page.evaluate(()=>JSON.parse(localStorage.getItem('tujia-site-ending-frequency-v1')||'{}'));
    assert(Object.entries(frequencies).some(([key,count])=>key.endsWith('//la')&&count===1),'suffix selection is learned');
    const yeForms=await page.evaluate(()=>verbEndings.options('',0,'la',{},'test',1,true).map(x=>x.form));
    assert(yeForms.includes('~lax')&&yeForms.includes('~lar'),'Ye spelling offers both tones');
    const yeFixed=await page.evaluate(()=>verbEndings.options('',0,'mo',{},'test',1,true).map(x=>x.form));
    assert.deepEqual(yeFixed,['~mor'],'fixed tone has one form');
    await page.locator('#result').evaluate(e=>{e.value='';e.focus();e.setSelectionRange(0,0);e.dispatchEvent(new Event('input',{bubbles:true}))});
    await page.locator('#handMode').click();
    for(const glyph of ['吃','过','了'])await page.evaluate(g=>acceptGlyph(g),glyph);
    assert.equal(await page.locator('#result').evaluate(e=>e.value),'吃过了');cs=await choices();
    for(const form of ['gá-liao','gá-bolu'])assert(cs.some(c=>c.form===form&&c.short==='吃过了'),'hand '+form);
    await choose('gá-bolu','吃过了');assert.equal(await page.locator('#result').evaluate(e=>e.value),'gá-bolu');
    assert.deepEqual(errors,[]);console.log('PASS: '+(mobile?'mobile':'desktop')+' Chinese lookup, settings, suffixes and handwriting');
  }finally{await context.close()}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{await testEmbeddedKeyboard(browser);await run(browser,false);await run(browser,true)}finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);server.close();process.exitCode=1});

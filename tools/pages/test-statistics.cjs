// Exercise the packaged JS on the real origin with every request fulfilled locally.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = process.argv[2];
const origin = 'https://www.tujia.biz';
const file = name => fs.readFileSync(path.join(root,name),'utf8');
const pattern = /<script defer src="\/(site-statistics-[a-f0-9]+\.js)"><\/script>/g;
const script = [...file('index.html').matchAll(pattern)][0][1];
for (const page of ['index.html','en/index.html','words.html','entry/index.html','keyboard/index.html']) {
  assert.deepEqual([...file(page).matchAll(pattern)].map(m => m[1]),[script],page);
  assert.doesNotMatch(fs.readFileSync(path.join(process.argv[3] || 'site',page),'utf8'),pattern);
}
assert.equal(file('google84a8104b434e4b7d.html').trim(),'google-site-verification: google84a8104b434e4b7d.html');
const fixture = `<!doctype html><html lang="zh-CN"><title>private-title</title>
<body><main id="main"></main><dialog id="detail"><div id="detail-body"></div></dialog>
<script>
let state={view:'home',q:''}, currentDetail=null, partial=true;
const wordIndexPartial=()=>partial, W={known:{id:'known'}};
function wordVarietyInfo(){return {kind:'longshan'}}
function visit(view,html=''){
  state.view=view;
  history.pushState({},'', '#'+view+'?q=private-query');
  document.querySelector('#main').innerHTML=html;
}
</script><script defer src="/${script}"></script></body></html>`;
async function testDictionary(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [], tags = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      if (url.hostname === 'www.googletagmanager.com') tags.push(url.href);
      return route.abort();
    }
    const name = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
    const resolved = path.resolve(root,name);
    if (!resolved.startsWith(path.resolve(root)+path.sep) || !fs.existsSync(resolved)
        || !fs.statSync(resolved).isFile()) return route.fulfill({status:404,body:''});
    return route.fulfill({path:resolved});
  });
  try {
    await page.goto(origin+'/#words');
    await page.waitForFunction(()=>window.fastReady && !SitePages.pending && !wordIndexPartial()
      && document.querySelector('#word-results .word-card'),null,{timeout:90000});
    const ui = page.locator('#site-statistics');
    assert.equal(tags.length,0);
    await ui.getByRole('button',{name:'允许'}).click();
    await page.waitForFunction(()=>document.querySelector('iframe[src="/statistics-frame.html"]')?.contentWindow.gtag);
    const query = page.locator('#query');
    for (const term of ['no-such-private-query-90283','水']) {
      await query.fill(term);
      await query.press('Enter');
      await page.waitForFunction(term=>state.q===term && !SitePages.pending,term);
    }
    await page.locator('#word-results .word-card-content').first().click();
    await page.waitForFunction(()=>document.querySelector('#detail[open]') && currentDetail && W[currentDetail]);
    const calls = await page.evaluate(()=>document.querySelector('iframe[src="/statistics-frame.html"]')
      .contentWindow.dataLayer.map(a=>Array.from(a)));
    const parameters = event=>calls.filter(a=>a[0]==='event' && a[1]===event).map(a=>a[2]);
    assert.deepEqual(parameters('dictionary_search').map(e=>e.result_status),['empty','found']);
    assert.deepEqual(parameters('page_view').map(e=>e.page_title),['words']);
    assert.deepEqual(parameters('entry_view').map(e=>e.entry_id),[await page.evaluate(()=>W[currentDetail].id)]);
    assert.doesNotMatch(JSON.stringify(calls),/private-query|水|%E6%B0%B4|[?#]/i);
    assert.equal(tags.length,1);
    assert.deepEqual(errors,[]);
    console.log('PASS: real mobile dictionary, full results and entry with Google blocked');
  } finally { await page.close(); }
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
  try {
    const page = await browser.newPage({viewport:{width:360,height:760}});
    const errors = [], requests = [];
    page.on('pageerror', err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url = new URL(route.request().url()), name = url.pathname.slice(1);
      if (url.hostname === 'www.googletagmanager.com') {
        requests.push([url.href,route.request().headers().referer]);
        return route.abort();
      }
      if (![origin,'https://appassets.androidplatform.net','https://preview.invalid'].includes(url.origin)) {
        errors.push(url.origin); return route.abort();
      }
      if (name === script) return route.fulfill({contentType:'application/javascript',body:file(script)});
      return route.fulfill({contentType:'text/html',body:name==='statistics-frame.html'?file(name):fixture});
    });
    for (const host of ['https://appassets.androidplatform.net','https://preview.invalid']) {
      await page.goto(host+'/');
      assert.equal(await page.locator('#site-statistics').count(),0);
    }
    await page.goto(origin+'/?q=private-input');
    const ui = page.locator('#site-statistics');
    await ui.getByRole('button',{name:'拒绝',exact:true}).click();
    await page.goto(origin+'/?q=private-input',{referer:'https://www.google.com/search?q=private-referral'});
    assert.equal(requests.length,0);
    assert.equal(page.frames().length,1);
    await ui.locator('button').click();
    await ui.getByRole('button',{name:'允许',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('iframe[src="/statistics-frame.html"]')?.contentWindow?.gtag);
    const queue = ()=>page.evaluate(()=>document.querySelector('iframe[src="/statistics-frame.html"]').contentWindow.dataLayer.map(a=>Array.from(a)));
    const events = async name=>(await queue()).filter(a=>a[0]==='event'&&a[1]===name).map(a=>a[2]);
    await page.evaluate(()=>{
      state.q='private-word';
      visit('words','<div id="word-results"></div>');
    });
    assert.equal((await events('dictionary_search')).length,0);
    await page.evaluate(()=>{
      partial=false;
      document.querySelector('#word-results').innerHTML='<button class="word-card-content" data-open="known"></button>';
    });
    await page.evaluate(()=>{
      currentDetail='known';
      document.querySelector('dialog').show();
      history.replaceState({scrollY:230},'',location.href);
    });
    await page.evaluate(()=>{
      document.title='private-redraw';
      document.querySelector('dialog').close();
      state.q='private-other';
      visit('words','<div id="word-results"></div>');
    });
    assert.deepEqual((await events('dictionary_search')).map(x=>x.result_status),['found','empty']);
    assert.deepEqual(await events('entry_view'),[{entry_id:'known',dialect:'longshan'}]);
    await page.evaluate(()=>{
      Object.assign(state,{grammarDialect:'north',chapter:'2'});
      visit('grammar');
    });
    await page.evaluate(()=>visit('mobile','<a href="https://gitee.com/luggroo/bizic-dictionary/releases/download/v0.5.0/abc.apk">APK</a>'));
    await page.evaluate(()=>{
      const a=document.querySelector('a');
      a.onclick=e=>e.preventDefault();
      a.click();
    });
    assert.deepEqual(await events('apk_click'),[{platform:'gitee.com',app_version:'0.5.0'}]);
    await page.evaluate(()=>visit('keyboard','<iframe class="keyboard-frame" srcdoc="<input>"></iframe>'));
    await page.frameLocator('.keyboard-frame').locator('input').pressSequentially('private-text');
    assert.equal((await events('keyboard_use')).length,1);
    const calls=await queue();
    assert.equal(calls.find(a=>a[0]==='config')[2].send_page_view,false);
    assert.doesNotMatch(JSON.stringify(calls),/private-/);
    assert.equal((await events('page_view'))[0].page_referrer,'https://google.com/');
    assert.deepEqual((await events('page_view')).map(x=>x.page_title),['home','words','grammar/north/2','mobile','keyboard']);
    assert.deepEqual(requests,[['https://www.googletagmanager.com/gtag/js?id=G-Z6QPP69J5S',undefined]]);
    await page.evaluate(()=>document.documentElement.lang='en');
    await ui.locator('button').click();
    await ui.getByRole('button',{name:'Decline',exact:true}).click();
    assert.equal(await page.locator('iframe[src="/statistics-frame.html"]').count(),0);
    await page.reload();
    assert.equal(requests.length,1);
    assert.deepEqual(errors,[]);
    await testDictionary(browser);
    console.log('PASS: isolated production HTML, consent, virtual views, events, privacy and blocked Google');
  } finally { await browser.close(); }
}
run().catch(err=>{console.error(err);process.exitCode=1;});

// Exercise a project Pages mount with all external network access blocked.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2] || 'build/web');
const prefix = '/bizic-apps/';
const mime = {'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if (!url.pathname.startsWith(prefix)) return res.writeHead(404).end();
  const file = path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length))+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep)) return res.writeHead(403).end();
  fs.readFile(file,(err,data)=>{
    if(err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'public, max-age=600'}).end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port, base=origin+prefix;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
  try {
    for (const width of [1280,390]) {
      const page=await browser.newPage({viewport:{width,height:850}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{
        if(r.status()>=400 && r.request().method()!=='HEAD') errors.push(r.status()+' '+r.url());
      });
      await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
      await page.goto(base);
      assert.match(await page.locator('meta[name=robots]').first().getAttribute('content'),/noindex/);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://www.tujia.biz/');
      await page.waitForFunction(()=>window.fastReady && window.TujiaUI);
      await page.selectOption('#ui-language','en');
      await page.waitForFunction(()=>TujiaUI.language==='en');
      await page.goto(base+'en/#words?q='+encodeURIComponent('吃'));
      await page.waitForSelector('.word-card');
      const first=await page.locator('.word-card').first().innerText();
      assert.ok(first.trim());
      await page.goto(base+'entry/?id=w687');
      await page.waitForFunction(()=>window.currentDetail==='w687' || document.body.dataset.documentTitle);
      assert.match(await page.locator('#detail-body').innerText(),/干|渴|dry|thirst/i);
      await page.goto(base+'translation.html');
      assert.ok((await page.locator('body').innerText()).length>100);
      await page.goto(base+'text/');
      assert.ok(await page.locator('a[href^="/bizic-apps/text/"]').count());
      await page.goto(base+'en/#words?q='+encodeURIComponent('吃'));
      await page.waitForSelector('.word-card');
      assert.equal(await page.locator('.word-card').first().innerText(),first);
      assert.deepEqual(errors,[]);
      console.log(width,'px: search, language, entry, translation and text routes passed with external requests blocked');
      await page.close();
    }
    // Playwright routing disables the HTTP cache. Use a separate page for
    // warm navigation and keep outbound traffic blocked at the CDP layer.
    const warm=await browser.newPage();
    const cdp=await warm.context().newCDPSession(warm);
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs',{urls:['https://*','http://github.com/*']});
    const seen=new Set();
    cdp.on('Network.requestServedFromCache',event=>seen.add(event.requestId));
    cdp.on('Network.responseReceived',event=>{if(event.response.fromDiskCache)seen.add(event.requestId);});
    for (let i=0;i<2;i++) {
      await warm.goto(base+'entry/?id=w687');
      await warm.waitForFunction(()=>document.body.dataset.documentTitle);
      await warm.goto(base);
      await warm.waitForFunction(()=>window.fastReady);
      if(i===0)seen.clear();
    }
    assert.ok(seen.size,'expected warm navigation to reuse cached resources');
    console.log('Cached requests on repeat navigation:',seen.size);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());

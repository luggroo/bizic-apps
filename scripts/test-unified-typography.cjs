// Check the font roles on the prepared Pages site, including actual glyph fonts
// on Chromium CI with fonts-noto-cjk installed. No external service is needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../site'));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json','.gz':'application/gzip','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
const song = /Songti|STSong|Source Han Serif|Noto Serif CJK|SimSun/i;
const ui = /Bizic Songti/;
const spelling = /Gentium Plus/;
const ipa = /Charis SIL/;
async function computed(page, selector, expected) {
  const node = page.locator(selector).first();
  const value = await node.evaluate(el=>getComputedStyle(el).fontFamily);
  assert.match(value,expected,selector+' font stack on '+page.url());
}
async function platformFonts(cdp,selector) {
  const {root:doc}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  return fonts.filter(f=>f.glyphCount>0).map(f=>f.familyName);
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({headless:true, ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    for(const route of ['', 'en/', 'keyboard/', 'translation.html','translation-runs.html','demo/yuntu/','text/all/north.html']){
      await page.goto(base+route,{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>document.fonts.ready);
      if(route.startsWith('text/')){
        await computed(page,'body',/^H,/);
        continue;
      }
      await computed(page,'body',ui);
      if(route==='translation.html'||route==='translation-runs.html'){
        await computed(page,'tr.pinyin td',spelling);
        await computed(page,'tr.ipa td',ipa);
        await computed(page,'.source',ui);
      }
      if(route==='demo/yuntu/') await computed(page,'body',/Rimes Supplement/);
      if(route==='keyboard/'){
        assert.match(await page.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--tujia-font')),spelling);
        assert.match(await page.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--ipa-font')),ipa);
      }
      if(route===''){
        await computed(page,'.tujia-ui',spelling);
        // Check actual glyphs in a mixed UI stack. Restrict the probe to one
        // script per node so any accidental serif Latin is easy to detect.
        await page.evaluate(()=>{
          const container=document.createElement('div');
          container.style.cssText='position:fixed;top:0;left:0;z-index:100000;background:white;font:400 24px var(--ui-font)';
          for(const [id,text,font] of [
            ['type-en','Dictionary','var(--ui-font)'],['type-han','土家语词典','var(--ui-font)'],
            ['type-pinyin','bízīsǎ','var(--tujia-font)'],['type-ipa','ȵi⁵³','var(--ipa-font)']
          ]){
            const node=document.createElement('span');node.id=id;node.textContent=text;node.style.fontFamily=font;container.append(node);
          }
          document.body.append(container);
        });
        await page.evaluate(()=>document.fonts.ready);
        const cdp=await page.context().newCDPSession(page);
        await cdp.send('DOM.enable');await cdp.send('CSS.enable');
        const english=await platformFonts(cdp,'#type-en');
        const han=await platformFonts(cdp,'#type-han');
        const pinyin=await platformFonts(cdp,'#type-pinyin');
        const phonetic=await platformFonts(cdp,'#type-ipa');
        assert.ok(english.length&&!english.some(f=>song.test(f)||/Gentium|Charis|Times New Roman|Georgia/i.test(f)),english.join(', '));
        // CI installs Noto CJK. On a manual run without any local Song font,
        // the normal CJK fallback remains valid, so make this opt-in there.
        if(process.env.REQUIRE_LOCAL_SONGTI==='1') assert.ok(han.some(f=>song.test(f)),han.join(', '));
        assert.ok(pinyin.some(f=>/Gentium Plus/i.test(f)),pinyin.join(', '));
        assert.ok(phonetic.some(f=>/Charis/i.test(f)),phonetic.join(', '));
        console.log('Actual mixed-script rendering', {english,han,pinyin,phonetic});
        await cdp.detach();
      }
      console.log('PASS font roles',route||'/');
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());

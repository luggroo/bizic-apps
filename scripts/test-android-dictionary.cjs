// Exercise the release reader with Android's local origin and native gzip handling.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {serveSnapshot, checkTonedSearch} = require('./test-offline-mobile.cjs');

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE});
  try {
    const context = await browser.newContext({offline: true, isMobile: true, hasTouch: true,
      viewport: {width: 390, height: 844}, locale: 'zh-CN', reducedMotion: 'reduce'});
    const log = {requests: new Set(), foreign: new Set(), missing: new Set(), nativeJson: new Set()};
    await serveSnapshot(context, path.resolve(process.argv[2]), log);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const start = 'https://appassets.androidplatform.net/index.html';
    await checkTonedSearch(page);
    await page.goto(start + '#words?q=Go');
    const groups = page.locator('#word-results .match-languages>section');
    await groups.first().waitFor();
    assert.deepEqual(await groups.locator('header a').allTextContents(), ['只逻土话', '只逻英语']);
    for (const [index, language] of ['tujia', 'en'].entries()) {
      await groups.nth(index).locator('header a').click();
      await page.waitForFunction(lang => state.searchLanguage === lang && !SitePages.pending, language);
      assert.equal(await page.inputValue('#query'), 'Go');
      assert.equal(await groups.count(), 0);
      await page.goBack();
      await groups.first().waitFor();
    }
    await page.goto(start + '?id=w323#words?q=船');
    const summary = page.locator('#detail[open] .all-meanings summary');
    await summary.locator('.gloss-preview').waitFor();
    await summary.click();
    await summary.locator('.gloss-complete').waitFor();
    assert.match(await summary.innerText(), /船舶.*舟楫/);
    assert.equal(await summary.locator('.gloss-preview').isVisible(), false);
    await summary.click();
    await summary.locator('.gloss-preview').waitFor();
    assert.deepEqual([...log.foreign, ...log.missing, ...errors], []);
    console.log('PASS Android dictionary tones, mixed results, scoped links and inline meanings');
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});

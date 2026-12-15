const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const executablePath = process.env.CHROMIUM_EXECUTABLE ||
    ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(file => fs.existsSync(file));
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent('<main></main>');
    for (const file of ['rules.js', 'engine.js', 'ui.js']) {
      await page.addScriptTag({ path: path.join(__dirname, '../site/spelling-converter', file) });
    }
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async text => { globalThis.copiedText = text; } }
      });
      BizicConverter.mount(document.querySelector('main'), () => 'zh');
    });
    const source = page.locator('#spl-input');
    const copy = page.locator('[data-copy]');
    assert.equal(await copy.isDisabled(), true);
    for (const [input, expected] of [
      ['huf', 'ɸu³⁵'],
      ['ngaf bav', 'ŋa³⁵ pa⁵³'],
      ['gaf-lie', 'ka³⁵liɛ⁵⁵'],
      ['gaf-liex', 'ka³⁵liɛ⁵⁵'],
      ['huf\nrie!', 'ɸu³⁵\nrie!'],
      ['rie\n?!', 'rie\n?!']
    ]) {
      await source.fill(input);
      assert.equal(await copy.isEnabled(), true);
      await copy.click();
      assert.equal(await page.evaluate(() => globalThis.copiedText), expected);
    }
    await source.fill('');
    assert.equal(await copy.isDisabled(), true);
    // Exercise both entry points. Android loads the web assets with its own
    // page and controller and requires an explicit Convert tap.
    for (const android of [false, true]) {
      if (android) {
        const controller = path.resolve(__dirname, '../keyboard/app/src/main/assets/spelling-converter');
        const shared = path.resolve(__dirname, '../site/spelling-converter');
        await page.route('https://offline.test/**', route => {
          const name = path.basename(new URL(route.request().url()).pathname);
          const folder = ['index.html','android.js'].includes(name) ? controller : shared;
          return route.fulfill({path: path.join(folder, name)});
        });
        await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async text => { globalThis.copiedText = text; } }
        }));
        await page.goto('https://offline.test/index.html');
      }
      const submit = page.locator('[data-convert]');
      assert.equal(await submit.isVisible(), android);
      assert.match(await page.locator('[data-label="tones"]').textContent(), /55、35、21、53/);
      assert.match(await page.locator('[data-label="details"]').textContent(), /ka³⁵liɛ⁵⁵/);
      await source.fill('bav');
      if (android) await submit.click();
      assert.equal(await page.locator('.spl-output').textContent(), 'pa⁵³');
      await copy.click();
      assert.equal(await page.evaluate(() => globalThis.copiedText), 'pa⁵³');
      for (const [scheme, text] of [['ye','gaf-lie'], ['accent','gá-lie'], ['brassett','ga2-lie1']]) {
        await page.locator('[data-from]').selectOption(scheme);
        await source.fill(text);
        if (android) await submit.click();
        assert.equal(await page.locator('.spl-output').textContent(), 'ka³⁵liɛ⁵⁵');
        await page.evaluate(() => { globalThis.copiedText = null; });
        await copy.click();
        assert.equal(await page.evaluate(() => globalThis.copiedText), 'ka³⁵liɛ⁵⁵');
      }
      await page.locator('[data-swap]').click();
      if (android) await submit.click();
      assert.equal(await source.inputValue(), 'ka³⁵liɛ⁵⁵');
      assert.equal(await page.locator('.spl-output').textContent(), 'ga2lie1');
    }
    console.log('PASS: live web and offline Android converter display, clipboard, exchange and unresolved text');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

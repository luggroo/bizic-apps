// Browser regression for the reviewed grass and bad lexical families.
// Usage: node scripts/test-lexical-forms-browser.cjs [site-directory]
// CHROMIUM_EXECUTABLE selects Chromium; screenshots default to build/lexical-form-qa.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const { chromium } = require('playwright');
// Only the generated Longshan representatives follow the default profile.
// Literal witness readings below must retain their published values.
const { longshanDisplayIPA: representative } = require('../site/ipa-normalize.js');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../site'));
const output = path.resolve(process.env.LEXICAL_FORM_QA_DIR || path.join(__dirname, '../build/lexical-form-qa'));
const mount = '/bizic-dictionary/';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json'
};
const badId = 'han-tujia-50-687921d332ba95';
const entries = [
  {
    id: 'w2060', canonical: 'w2060', query: '草', related: 'w2092',
    accent: ['sǐ'], ye: ['sir'], ipa: ['sɿ²¹', 'si²¹']
  },
  {
    id: 'w2092', canonical: 'w2092', query: '草', related: 'w2060',
    accent: ['sǐkǎcǎ'], ye: ['sirkarcar'], ipa: ['sɿ²¹kʰa²¹tsʰa²¹', 'si²¹kʰa²¹tsʰa²¹']
  },
  {
    id: 'w617', canonical: 'w617', query: '坏', related: badId,
    accent: ['diékālā', 'dékálà', 'dékàlà', 'dékálá', 'diékálá'],
    ye: ['diefkaxlax', 'defkaflav', 'defkavlav', 'defkaflaf', 'diefkaflaf'],
    main: representative('tiɛ³⁵kʰa⁵⁵la⁵⁵'),
    ipa: [
      ...['tiɛ³⁵kʰa⁵⁵la⁵⁵', 'tiɛ³⁵kʰa³⁵la³⁵', 'tɤ³⁵kʰa³⁵la³⁵', 'tɤ³⁵kʰa³⁵la⁵³', 'tɤ³⁵kʰa⁵³la⁵³'].map(representative),
      'tiɛ²⁴kʰa⁵⁵la⁵⁵', 'tie³⁵kʰa⁵⁵la⁵⁵', 'te³⁵kʰa³⁵la⁵³', 'te³⁵kʰa³⁵la³⁵', 'te³⁵kʰa⁵³la⁵³'
    ]
  },
  {
    id: 'w369', canonical: badId, query: '坏', related: 'w617',
    accent: ['càhuò', 'cāhò', 'cāhō'], ye: ['cavhuov', 'caxhov', 'caxhox'],
    main: representative('tsʰa⁵³ɸuɔ⁵³'),
    ipa: [
      ...['tsʰa⁵³ɸuɔ⁵³', 'tsʰa⁵⁵ɸuɔ⁵⁵', 'tsʰa⁵⁵ɸuɔ⁵³'].map(representative),
      'tsʰa⁵³xo⁵³', 'tsʰa⁵⁵ɸuɔ⁵¹', 'tsʰa³³xuo⁵³', 'tsʰa⁵⁵xo⁵⁵'
    ]
  }
];
const byCanonical = new Map(entries.map(entry => [entry.canonical, entry]));
const devices = [
  { name: 'desktop', options: { viewport: { width: 1280, height: 900 } } },
  { name: 'mobile', options: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
];
const unique = values => [...new Set(values.map(value => value.normalize('NFC')))].sort();
const checks = [], screenshots = [], errors = [];
const optionalMediaProbes = [], optionalMediaProbeURLs = new Set();
let server, browser, activePage, activeDevice;

function collectHTTPFailure(response, device, base) {
  const status = response.status();
  if (status < 400) return;
  const url = response.url(), method = response.request().method();
  const address = new URL(url), media = new URL('media/', base);
  const failure = { device, type: 'response', method, status, url };
  // mediaAvailable() probes optional recordings with HEAD and hides absent media.
  // Keep GET failures and every non-probe HTTP error as independent failures.
  if (status === 404 && method === 'HEAD' && address.origin === media.origin && address.pathname.startsWith(media.pathname)) {
    optionalMediaProbes.push(failure);
    optionalMediaProbeURLs.add(device + '\n' + url);
  } else errors.push(failure);
}

function unexpectedBrowserErrors() {
  return errors.filter(error => !(error.type === 'console' &&
    error.message === 'Failed to load resource: the server responded with a status of 404 (Not Found)' &&
    optionalMediaProbeURLs.has(error.device + '\n' + error.location?.url)));
}

async function serve() {
  assert(fs.existsSync(path.join(root, 'index.html')), 'site directory contains index.html: ' + root);
  server = http.createServer((request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      if (!pathname.startsWith(mount)) { response.writeHead(404).end(); return; }
      let name = decodeURIComponent(pathname.slice(mount.length));
      if (!name || name.endsWith('/')) name += 'index.html';
      const file = path.resolve(root, name);
      if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
      response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      // .json.gz is served as bytes: the application owns decompression.
      const body = fs.existsSync(file) ? fs.readFileSync(file) : zlib.gunzipSync(fs.readFileSync(file + '.gz'));
      response.end(body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return 'http://127.0.0.1:' + server.address().port + mount;
}

async function ready(page, canonical) {
  await page.waitForFunction(id => {
    if (typeof currentDetail === 'undefined' || typeof W === 'undefined') return false;
    const dialog = document.querySelector('#detail'), word = W[id];
    return window.fastReady && navigationReady && !SitePages.pending &&
      SitePages.isReady(state, currentDetail) && currentDetail === id && dialog?.open &&
      word && word._chunk === undefined && word._entry === undefined && Array.isArray(word.attestations) &&
      !!document.querySelector('#detail-body .word-entry-definition h2');
  }, canonical, { timeout: 90000 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function checkEntry(page, entry, mode, label) {
  await ready(page, entry.canonical);
  const observed = await page.locator('#detail-body .word-entry-form').evaluate(form => {
    const heading = form.querySelector('h1.word').textContent.trim();
    const spellings = [heading, ...[...form.querySelectorAll('.notation-form')].map(node => node.textContent.trim())];
    const ipa = [...form.querySelectorAll('.word-ipa')].flatMap(node => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('.word-form-lexeme').forEach(element => element.remove());
      return copy.textContent.split('·').map(text => text.trim().replace(/^\/|\/$/g, '')).filter(Boolean);
    });
    const main = form.querySelector('.entry-main-ipa')?.textContent.trim().replace(/^\/|\/$/g, '');
    return { heading, spellings, ipa, main };
  });
  assert.equal(observed.heading.normalize('NFC'), entry[mode][0].normalize('NFC'), label + ': primary title');
  assert.deepEqual(unique(observed.spellings), unique(entry[mode]), label + ': only this lexical family supplies spellings');
  if (entry.main) assert.equal(observed.main, entry.main, label + ': representative IPA follows the Longshan profile');
  assert.deepEqual(unique(observed.ipa), unique(entry.ipa), label + ': only this lexical family supplies displayed IPA');
  assert.equal(await page.locator('#detail-spelling-control [data-spelling-display="north"]').inputValue(), mode, label + ': selected display');
  const dimensions = await page.evaluate(() => {
    const dialog = document.querySelector('#detail'), rect = dialog.getBoundingClientRect();
    return {
      viewport: innerWidth, document: document.documentElement.scrollWidth,
      dialogWidth: dialog.clientWidth, dialogScroll: dialog.scrollWidth,
      left: rect.left, right: rect.right,
      presentation: dialog.dataset.presentation
    };
  });
  assert(dimensions.document <= dimensions.viewport + 1, label + ': document horizontal overflow ' + JSON.stringify(dimensions));
  assert(dimensions.dialogScroll <= dimensions.dialogWidth + 1, label + ': dialog horizontal overflow ' + JSON.stringify(dimensions));
  assert(dimensions.left >= -1 && dimensions.right <= dimensions.viewport + 1, label + ': dialog fits viewport');
  assert.equal(dimensions.presentation, dimensions.viewport >= 1180 ? 'docked' : 'modal', label + ': responsive detail presentation');
  checks.push(label);
}

async function chooseMode(page, entry, mode, label) {
  await page.locator('#detail-spelling-control [data-spelling-display="north"]').selectOption(mode);
  await checkEntry(page, entry, mode, label);
}

async function relatedLink(page, entry, mode, language, label) {
  const details = page.locator('#detail-body [data-relation-kind="near-synonyms"]');
  await details.waitFor({ state: 'visible' });
  const summary = details.locator('> summary');
  assert((await summary.innerText()).includes(language === 'en' ? 'Similar entries' : '近义词条'), label + ': near-synonym summary label');
  if (!(await details.evaluate(el => el.open))) await summary.click();
  const link = details.locator('[data-open="' + entry.related + '"]');
  assert.equal(await link.count(), 1, label + ': related entry link');
  await link.click();
  await checkEntry(page, byCanonical.get(entry.related), mode, label);
  assert.equal(new URL(page.url()).searchParams.get('id'), entry.related, label + ': related entry URL');
}

async function screenshot(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const dialog = document.querySelector('#detail');
    if (dialog) dialog.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  const file = path.join(output, name + '.png');
  await page.screenshot({ path: file, fullPage: false });
  screenshots.push(file);
}

async function compareSharedEntry(context, sidebar, base) {
  const shared = await context.newPage(), requested = [];
  shared.on('request', request => requested.push(request.url()));
  try {
    await Promise.all([
      sidebar.goto(base + '?id=w2087#words'),
      shared.goto(base + 'entry/?id=w2087')
    ]);
    await ready(sidebar, 'w2087');
    await sidebar.waitForFunction(() => !wordIndexPartial());
    await shared.locator('.entry-heading').waitFor();
    if (await shared.locator('[data-word-history-section]').count()) await sidebar.locator('[data-word-history-section]').waitFor();
    if (await shared.locator('link[href*="desktop/theme.css"]').count()) {
      assert.match(await shared.locator('#detail').evaluate(el => getComputedStyle(el).borderImageSource), /taitai\.webp/);
    }
    for (const mode of ['accent', 'ye']) {
      for (const page of [sidebar, shared]) {
        await page.locator('#detail-spelling-control select').selectOption(mode);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      }
      assert.equal(await shared.locator('#detail-body').innerHTML(), await sidebar.locator('#detail-body').innerHTML(), 'complete shared entry markup in ' + mode);
      assert.equal(await shared.locator('#detail-spelling-control').innerHTML(), await sidebar.locator('#detail-spelling-control').innerHTML());
    }
    for (const page of [sidebar, shared]) {
      const toolbar = page.locator('.dialog-head');
      assert.equal(await toolbar.getByRole('button', {name: '复制词条'}).getAttribute('data-copy'), 'w2087');
      const share = toolbar.getByRole('link', {name: '分享词条'});
      assert.equal(new URL(await share.evaluate(link => link.href)).searchParams.get('id'), 'w2087');
      assert.equal(await page.locator('#detail-body [data-copy], #detail-body [data-share-entry]').count(), 0);
    }
    if (await shared.evaluate(() => innerWidth >= 1180)) {
      const sense = await shared.locator('#detail-body .sense-link').first().boundingBox();
      assert(sense.width < shared.viewportSize().width / 2, 'homophone link fits its contents');
    }
    assert.deepEqual(requested.filter(url => url.includes('/prepared/')).map(url => new URL(url).pathname), [mount + 'prepared/entries/w2087.json.gz']);
    assert(await shared.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await shared.locator('#entry-return').click();
    await shared.waitForURL(url => url.hash === '#words' && url.pathname === mount);
  } finally {
    await shared.close();
  }
}

async function compareHistoricalEntry(context, sidebar, base, device) {
  const id = 'yubao-60757-v-2081';
  const shared = await context.newPage(), requests = [], pageErrors = [];
  shared.on('request', request => requests.push(request.url()));
  shared.on('pageerror', error => pageErrors.push(error.message));
  const section = '[data-word-history-section="' + id + '"]';
  try {
    for (const language of ['zh', 'en']) {
      requests.length = 0;
      await Promise.all([
        sidebar.goto(base + '?id=' + id + '&lang=' + language + '#words'),
        shared.goto(base + 'entry/?id=' + id + '&lang=' + language)
      ]);
      await ready(sidebar, id);
      for (const page of [sidebar, shared]) {
        await page.locator(section).waitFor();
        await page.waitForFunction(lang => TujiaUI.language === lang, language);
        assert.equal(await page.locator(section + ' [data-h-wmode="flow"]').getAttribute('aria-selected'), 'true');
      }
      for (const mode of ['flow', 'table', 'flow']) {
        for (const page of [sidebar, shared]) {
          await page.locator(section + ' [data-h-wmode="' + mode + '"]').click();
          await page.locator(section + (mode === 'flow' ? ' .history-flow-wrap' : ' .history-dtable')).waitFor();
          if (mode === 'table') assert.equal(await page.locator(section + ' [data-h-copy-table]').count(), 1);
        }
        assert.equal(await shared.locator(section).innerHTML(), await sidebar.locator(section).innerHTML(), device + ': ' + language + ' ' + mode + ' history parity');
      }
      assert.deepEqual(requests.filter(url => url.includes('/prepared/')).map(url => new URL(url).pathname), [mount + 'prepared/entries/' + id + '.json.gz'], 'standalone history needs no whole dictionary or history bundle');
      assert(await shared.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    // An old witness ID redirects to the merged canonical historical entry.
    await shared.goto(base + 'entry/?id=w1552&lang=zh');
    await shared.locator(section).waitFor();
    assert.equal(await shared.evaluate(() => currentDetail), id);
    // Reconstruction links in the diagram must navigate to the main history view.
    await shared.locator(section + ' .history-flow-wrap g[data-open="pbz-all-199"]').click();
    await shared.waitForURL(url => url.hash === '#history' && url.searchParams.get('id') === 'pbz-all-199');
    await shared.locator('#detail-body .history-flow-wrap').waitFor();
    assert.deepEqual(pageErrors, [], 'no shared history render or navigation errors');
    console.log('PASS: ' + device + ' shared and sidebar blood history, both languages, flow/table and legacy alias.');
  } finally {
    await shared.close();
  }
}

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const base = await serve();
  browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  for (const device of devices) {
    activeDevice = device.name;
    const context = await browser.newContext({ ...device.options, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = activePage = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', error => errors.push({ device: device.name, type: 'pageerror', message: error.message }));
    page.on('console', message => {
      if (message.type() === 'error') errors.push({ device: device.name, type: 'console', message: message.text(), location: message.location() });
    });
    page.on('response', response => collectHTTPFailure(response, device.name, base));
    await compareSharedEntry(context, page, base);
    await compareHistoricalEntry(context, page, base, device.name);
    for (const entry of entries) {
      await page.goto(base + '?id=' + entry.id + '#words?q=' + encodeURIComponent(entry.query));
      await ready(page, entry.canonical);
      for (const mode of ['accent', 'ye']) {
        await chooseMode(page, entry, mode, device.name + ': ' + entry.id + ' ' + mode);
        if (mode === 'accent' && ['w2060', 'w617'].includes(entry.id)) await screenshot(page, device.name + '-' + entry.id + '-accent');
      }
      if (entry.id === 'w369') {
        await page.reload();
        await checkEntry(page, entry, 'ye', device.name + ': legacy w369 reload');
      }
      await relatedLink(page, entry, 'ye', 'zh', device.name + ': ' + entry.id + ' related link');
    }
    // The corrected spelling and IPA of 漫长 both differ from the old row.
    // Neither a guessed Longshan vowel nor a spelling between slashes is evidence.
    await page.goto(base + 'entry/?id=han-tujia-360-967778bb863c0e&lang=zh');
    const head = page.locator('.entry-heading .entry-main-ipa');
    await head.waitFor();
    assert.equal((await head.textContent()).trim(), '/ɣie²¹ti⁵³ɣie²¹ka³⁵/');
    await page.locator('.reading-evidence > summary').click();
    const readings = await page.locator('[data-records="ipa"]').innerText();
    assert(readings.includes('hxier div hxier gaf /ɣie²¹ ti⁵³ ɣie²¹ ka³⁵/'));
    assert(readings.includes('hxir div hxir gaf /rie²¹ ti⁵³ rie²¹ ka³⁵/'));
    // The scan, pre-correction TSV and corrected entry are three separate readings.
    assert(readings.includes('原书与原表') && readings.includes('坡脚'));
    await page.goto(base + 'entry/?id=han-tujia-29-60d5e4e05b1dbb&lang=zh');
    await page.locator('.reading-evidence > summary').click();
    const verified = await page.locator('[data-records="ipa"]').innerText();
    assert(verified.includes('hxief mor zif /ɣe³⁵ mo²¹ tsi³⁵/'));
    assert(/原书.*nxief mor zif/u.test(verified) && /原表.*hxef mor zif/u.test(verified));
    assert(!verified.includes('待核'));
    await page.goto(base + 'entry/?id=han-tujia-554-c06e3ffab03fc0&lang=en');
    await page.locator('.reading-evidence > summary').click();
    const night = await page.locator('[data-records="ipa"]').innerText();
    assert(night.includes('peiv /phei⁵³/') && night.includes('Printed edition') && night.includes('pev /phei⁵³/'));
    assert(!night.includes('phe⁵³'));
    // 把子 shares its corrected form with a later, uncorrected record.
    await page.goto(base + 'entry/?id=han-tujia-11-ef15ea5acf5ef6&lang=en');
    await page.locator('.reading-evidence > summary').click();
    const shared = await page.locator('[data-records="ipa"]').innerText();
    assert(shared.includes('av pav /a⁵³ pha⁵³/'));
    assert(shared.includes('Previous transcription') && shared.includes('av pav /a⁵³ phe⁵³/'));
    await page.goto(base + 'en/?id=w2060#words?q=' + encodeURIComponent('草'));
    await ready(page, 'w2060');
    assert.equal(await page.evaluate(() => TujiaUI.language), 'en', device.name + ': explicit English entry');
    await chooseMode(page, entries[0], 'accent', device.name + ': English w2060 accent');
    await relatedLink(page, entries[0], 'accent', 'en', device.name + ': English Related entries link');
    await context.close();
    activePage = null;
    console.log('PASS: ' + device.name + ' lexical-family titles, IPA, display modes, related links, alias reload and English labels');
  }
  const unexpected = unexpectedBrowserErrors();
  const summary = { root, checks: checks.length, errors: unexpected, optionalMediaProbes, screenshots };
  fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  assert.deepEqual(unexpected, [], 'no unexpected HTTP failures, browser console errors or uncaught exceptions');
  console.log('PASS: ' + checks.length + ' browser entry checks; ' + screenshots.length + ' screenshots in ' + output);
}

main().catch(async error => {
  if (activePage && !activePage.isClosed()) {
    try { await activePage.screenshot({ path: path.join(output, 'failure-' + activeDevice + '.png'), fullPage: false }); } catch {}
  }
  console.error(error);
  const unexpected = unexpectedBrowserErrors();
  if (unexpected.length) console.error(JSON.stringify(unexpected, null, 2));
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium, webkit } = require('playwright');

const root = path.resolve(__dirname, '../site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.tsv': 'text/plain', '.woff2': 'font/woff2' };

function serveKeyboard() {
  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + (pathname === '/keyboard/' ? pathname + 'index.html' : pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const data = fs.existsSync(file) ? fs.readFileSync(file) : zlib.gunzipSync(fs.readFileSync(file + '.gz'));
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
}

async function exercise(browser, url, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(30000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  const note = page.locator('#result');
  const draft = page.locator('#draft');
  const preview = page.locator('#preeditPreview');
  const candidates = page.locator('#candidates .word');
  const activate = locator => mobile ? locator.tap() : locator.click();
  const click = selector => activate(page.locator(selector));
  const back = () => click('#noteBackspace');
  const physical = () => page.keyboard.press('Backspace');
  const virtualLetter = letter => click(`#keys [data-letter="${letter}"]`);
  const sound = symbol => click(`#ipaKeys [data-symbol="${symbol}"]`);
  const activateCandidate = async text => {
    await candidates.first().waitFor({ state: 'visible' });
    for (let number = 0; number < 50; number++) {
      const match = candidates.filter({ has: page.getByText(text, { exact: true }) }).first();
      if (await match.count()) return activate(match);
      const next = page.locator('#nextCandidates');
      if (await next.isDisabled()) break;
      await activate(next);
    }
    throw new Error(`Candidate not found on any page: ${text}`);
  };
  const place = (locator, from, to = from) => locator.evaluate((el, [start, end]) => {
    el.focus();
    el.setSelectionRange(start, end);
  }, [from, to]);
  // Set up text and caret fixtures, then edit through the page's real controls.
  const seed = async (value, from = value.length, to = from) => {
    await note.evaluate((el, text) => {
      el.value = text;
      el.dispatchEvent(new Event('input'));
    }, value);
    await place(note, from, to);
  };
  const expectNote = async (text, start = text.length, end = start) => {
    assert.deepEqual(await note.evaluate(el => [el.value, el.textContent, el.selectionStart, el.selectionEnd]),
      [text, text, start, end]);
    assert.equal(await page.locator('#count').textContent(), `${Array.from(text).length} 字符`);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('tujia-site-note')), text);
  };
  const expectDraft = async (value, shown = value) => {
    assert.equal(await draft.inputValue(), value);
    if (shown) assert.equal(await preview.locator('.pending-text').textContent(), shown);
    else assert.equal(await preview.isVisible(), false);
  };

  // DOMContentLoaded precedes the asynchronous download and synchronous WASM
  // initialization. Use the same readiness check for every reload, including recovery.
  const reloadKeyboard = async () => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#engineLoad').waitFor({state:'hidden',timeout:30000});
  };

  const cases = [
    ['candidate pages fit the available width, preserve order on resize, and support keys 1–8', async () => {
      const original = page.viewportSize();
      try {
        await seed('');
        await draft.focus();
        await page.evaluate(() => {
          draft.value = 'x';
          window.pickedCandidateFixture = null;
          candidateItems = Array.from({length: 19}, (_, i) => ({
            form: String.fromCharCode(97 + i), short: '词', kind: 0, consumed: 1,
            commit: () => { window.pickedCandidateFixture = i; }
          }));
          showCandidatePage(0);
        });
        const snapshot = () => page.evaluate(() => ({
          width: $('candidates').clientWidth, font: candidateLayoutFont,
          page: candidatePage, pages: candidatePages.map(p => ({start: p.start, widths: p.widths})),
          visible: $('candidates').querySelectorAll('.word').length
        }));
        const resized = async width => {
          await page.setViewportSize({...original, width});
          await page.waitForFunction(() => {
            const width = $('candidates').clientWidth;
            return width > 0 && candidateLayoutWidth === width;
          });
          return snapshot();
        };
        const verify = state => {
          let offset = 0;
          for (const p of state.pages) {
            assert.equal(p.start, offset, 'candidate indices remain contiguous');
            assert.ok(p.widths.length >= 1 && p.widths.length <= 8);
            assert.ok(p.widths.reduce((sum, width) => sum + width, 0) <= state.width + .011);
            offset += p.widths.length;
          }
          assert.equal(offset, 19);
          assert.equal(state.visible, state.pages[state.page].widths.length);
        };
        const narrow = await resized(320);
        verify(narrow);
        assert.ok(narrow.pages[0].widths.length < 8);
        const wide = await resized(1280);
        verify(wide);
        assert.equal(wide.pages[0].widths.length, 8);
        await page.locator('#nextCandidates').click();
        await draft.focus();
        await page.keyboard.press('8');
        assert.equal(await page.evaluate(() => window.pickedCandidateFixture), 15);
        const anchored = await resized(320);
        verify(anchored);
        const p = anchored.pages[anchored.page];
        assert.ok(p.start <= 8 && 8 < p.start + p.widths.length, 'old first item remains visible');
        const outOfRange = await page.evaluate(() => {
          window.pickedCandidateFixture = null;
          return draft.dispatchEvent(new KeyboardEvent('keydown', {key:'8', bubbles:true, cancelable:true}));
        });
        assert.equal(outOfRange, true, 'an unavailable shortcut is not intercepted');
        assert.equal(await page.evaluate(() => window.pickedCandidateFixture), null);
        await page.evaluate(() => {
          candidateItems[0].form = 'a'.repeat(80);
          showCandidatePage(0);
        });
        const long = await snapshot();
        verify(long);
        assert.equal(long.pages[0].widths.length, 1, 'long forms may occupy the full strip');
        assert.equal(await page.locator('#previousCandidates').isDisabled(), true);
        assert.equal(await page.locator('#nextCandidates').isEnabled(), true);
      } finally {
        await page.setViewportSize(original);
      }
    }],
    ['red follows the original input across pages in spelling and IPA modes', async () => {
      await seed('');
      const red = 'rgb(145, 49, 31)', green = 'rgb(36, 104, 62)';
      const colors = () => candidates.locator('strong').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).color));
      for (const mode of ['#typeMode', '#ipaMode']) {
        await click(mode);
        await draft.fill('k');
        await page.locator('#nextCandidates:enabled').waitFor();
        assert.equal(await candidates.first().locator('strong').textContent(), 'k');
        const first = await colors();
        assert.equal(first[0], red);
        assert.ok(!first.slice(1).includes(red));
        await click('#nextCandidates');
        assert.ok(!(await colors()).includes(red), mode + ' page two has no original input');
        await click('#previousCandidates');
        assert.equal((await colors())[0], red);
        await draft.fill('');
      }
      await draft.fill('kʰo⁵⁵pa⁵⁵');
      assert.equal((await colors())[0], green, 'a dictionary match keeps its own highlight');
    }],
    ['desktop candidate numbers match physical shortcuts and arrows turn pages', async () => {
      await seed('');
      await click('#typeMode');
      await draft.focus();
      await page.evaluate(() => {
        draft.value='x';
        window.shortcutChoice=null;
        candidateItems=Array.from({length:24},(_,i)=>({
          form:String.fromCharCode(97+i),short:'词',kind:0,consumed:1,
          commit:()=>{window.shortcutChoice=i;}
        }));
        showCandidatePage(0);
      });
      const snapshot = () => page.evaluate(()=>({
        page:candidatePage,start:candidatePages[candidatePage].start,
        count:candidatePages[candidatePage].widths.length,
        labels:[...$('candidates').querySelectorAll('.candidate-number')].map(el=>el.textContent)
      }));
      const verify = async () => {
        const s=await snapshot();
        assert.deepEqual(s.labels,Array.from({length:s.count},(_,i)=>String(i+1)));
        const visible=await candidates.first().locator('.candidate-number').isVisible();
        assert.equal(visible,!mobile);
        return s;
      };
      const first=await verify();
      assert.equal(first.page,0);
      await page.keyboard.press('ArrowRight');
      const second=await verify();
      assert.equal(second.page,1);
      await page.keyboard.press(String(second.count));
      assert.equal(await page.evaluate(()=>window.shortcutChoice),second.start+second.count-1);
      await page.keyboard.press('ArrowLeft');
      assert.equal((await verify()).page,0);
      await page.keyboard.press('1');
      assert.equal(await page.evaluate(()=>window.shortcutChoice),0);
      await page.keyboard.press('Shift+ArrowRight');
      assert.equal((await snapshot()).page,0);
      await page.evaluate(()=>{candidateItems=[];showCandidatePage(0);});
      await place(draft,1);
      await page.keyboard.press('ArrowLeft');
      assert.equal(await draft.evaluate(el=>el.selectionStart),0);
    }],
    ['candidate content and raw spelling never shift the keyboard vertically', async () => {
      await seed('');
      await click('#typeMode');
      const stable = async (selector, expected) => {
        const actual = await page.locator(selector).evaluate(el => el.getBoundingClientRect().top + window.scrollY);
        assert.ok(Math.abs(actual - expected) <= 1, selector + ' moved from ' + expected + ' to ' + actual);
      };
      const top = selector => page.locator(selector).evaluate(el => el.getBoundingClientRect().top + window.scrollY);
      const key = '#keys [data-letter="a"]';
      const base = await top(key);
      await virtualLetter('a');
      await stable(key, base);
      await virtualLetter('b');
      await stable(key, base);
      await back();
      await back();
      await stable(key, base);
      const fixture = async items => page.evaluate(items => {
        candidateItems = items.map(item => ({...item, kind:0, consumed:1, commit:()=>{}}));
        showCandidatePage(0);
      }, items);
      await fixture([{form:'a', short:'一'}]);
      await stable(key, base);
      await fixture(Array.from({length:16}, (_,i)=>({form:'tujia'.repeat(8)+i, short:'长释义'.repeat(12), shortParts:['第一释义'.repeat(4),'第二释义'.repeat(4)]})));
      await stable(key, base);
      await click('#nextCandidates');
      await stable(key, base);
      await fixture([]);
      await stable(key, base);
      await click('#ipaMode');
      const ipaKey = '#ipaKeys [data-symbol="ɤ"]';
      const ipaBase = await top(ipaKey);
      await sound('ɤ');
      await stable(ipaKey, ipaBase);
      await back();
      await stable(ipaKey, ipaBase);
      await fixture([{form:'tʰa⁵⁵'.repeat(10),short:'长释义'.repeat(10)}]);
      await stable(ipaKey, ipaBase);
      await fixture([]);
      await stable(ipaKey, ipaBase);
    }],
    ['the writing pad is square and pen coordinates match after resizing', async () => {
      await activate(note);
      await click('#handMode');
      const pad = page.locator('#canvas');
      const original = page.viewportSize();
      const pixel = (canvas, [x, y]) => canvas.getContext('2d').getImageData(
        Math.floor(canvas.width * x), Math.floor(canvas.height * y), 1, 1).data[3];
      for (const width of mobile ? [320, 402] : [original.width]) {
        await page.setViewportSize({ ...original, width });
        await pad.scrollIntoViewIfNeeded();
        const rect = await pad.boundingBox();
        assert.ok(rect.width >= 180 && Math.abs(rect.height - rect.width) <= 1, JSON.stringify(rect));
        const tools = await page.locator('#hand .tools').boundingBox();
        assert.ok(tools.x >= rect.x + rect.width);
        assert.ok(tools.x + tools.width <= width);
        const y = rect.y + rect.height * .5;
        if (mobile && !process.env.BROWSER?.includes('webkit')) {
          const touch = await context.newCDPSession(page);
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width * .25, y }] });
          await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: rect.x + rect.width * .75, y }] });
          assert.ok(await pad.evaluate(pixel, [.5, .5]));
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await touch.detach();
        } else {
          await page.mouse.move(rect.x + rect.width * .25, y);
          await page.mouse.down();
          await page.mouse.move(rect.x + rect.width * .75, y, { steps: 3 });
          assert.ok(await pad.evaluate(pixel, [.5, .5]));
          await page.mouse.up();
        }
        await page.locator('#reset').evaluate(button => button.click());
        assert.equal(await pad.evaluate(pixel, [.5, .5]), 0);
      }
      await page.setViewportSize(original);
    }],
    ['copy includes unselected spelling at the caret without changing the note or draft', async () => {
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
          writeText: async value => { window.copiedKeyboardText = value; }
        }});
      });
      await seed('甲乙', 1);
      await page.keyboard.type('bizi');
      await expectDraft('bizi');
      await click('#copyNote');
      assert.equal(await page.evaluate(() => window.copiedKeyboardText), '甲bizi乙');
      await expectNote('甲乙', 1);
      await expectDraft('bizi');
    }],

    ['typing-mode candidates update as physical and screen Backspace edit a draft', async () => {
      await seed('左边');
      await page.keyboard.type('bizika');
      assert(await candidates.filter({ hasText: '土家族' }).count());
      await back();
      await expectDraft('bizik');
      assert.equal(await candidates.first().locator('strong').textContent(), 'bizik');
      await physical();
      await expectDraft('bizi');
      await expectNote('左边');
    }],
    ['physical Backspace still edits the draft after moving the note caret', async () => {
      await seed('甲乙');
      await page.keyboard.type('go');
      await place(note, 1);
      await physical();
      await expectDraft('g');
      await expectNote('甲乙', 1);
      await physical();
      await expectDraft('');
      await physical();
      await expectNote('乙', 0);
    }],
    ['a selected range in the draft is deleted and the caret stays in place', async () => {
      await seed('甲');
      await page.keyboard.type('abcd');
      await place(draft, 1, 3);
      await back();
      await expectDraft('ad');
      assert.equal(await draft.evaluate(el => el.selectionStart), 1);
      await physical();
      await expectDraft('d');
      await physical();
      await expectDraft('d');
      await expectNote('甲');
    }],
    ['the empty draft passes physical Backspace through after a number-key commit', async () => {
      await seed('');
      await page.keyboard.type('go');
      await page.keyboard.press('1');
      await expectNote('go');
      await physical();
      await expectNote('g');
      await physical();
      await expectNote('');
    }],
    ['clicking or tapping a candidate leaves Backspace ready to edit the committed note', async () => {
      await seed('');
      await page.keyboard.type('go');
      await activate(candidates.first());
      await expectNote('go');
      await physical();
      await expectNote('g');
    }],
    ['a physical Backspace on the empty draft can edit a selected range in the note', async () => {
      await seed('甲乙丙丁', 1, 3);
      await draft.focus();
      await physical();
      await expectNote('甲丁', 1);
    }],
    ['screen Backspace uses the note caret after a mid-note draft is committed', async () => {
      await seed('甲乙甲乙', 2);
      await virtualLetter('a');
      await page.keyboard.press('1');
      await expectNote('甲乙a甲乙', 3);
      await back();
      await expectNote('甲乙甲乙', 2);
      await back();
      await expectNote('甲甲乙', 1);
    }],
    ['screen Backspace removes only selected note text and is a no-op at its start', async () => {
      await seed('甲乙丙丁', 1, 3);
      await back();
      await expectNote('甲丁', 1);
      await place(note, 0);
      await back();
      await physical();
      await expectNote('甲丁', 0);
    }],
    ['plain note edits retain the caret across repeated text and newlines', async () => {
      await seed('甲甲\n甲甲', 3);
      await physical();
      await expectNote('甲甲甲甲', 2);
      await back();
      await expectNote('甲甲甲', 1);
      await page.keyboard.press('Enter');
      await expectNote('甲\n甲甲', 2);
      await physical();
      await expectNote('甲甲甲', 1);
    }],
    ['pinyin tone marks stay with the vowel, including decomposed accents', async () => {
      await seed('甲');
      await page.keyboard.type('ba');
      await activate(page.locator('#toneKeys button').nth(1));
      await expectDraft('bá');
      await back();
      await expectDraft('b');
      await page.keyboard.insertText('a\u0304');
      await physical();
      await expectDraft('b');
      await expectNote('甲');
    }],
    ['Han output supports deleting a partial draft and then committed characters', async () => {
      await seed('');
      await click('#menuHan');
      for (const letter of 'bizikaa') await virtualLetter(letter);
      await back();
      await expectDraft('bizika');
      await activate(candidates.filter({ hasText: '土家族' }).first());
      await expectNote('秘兹佧');
      await physical();
      await expectNote('秘兹');
    }],
    ['committing a prefix leaves the suffix ready for Backspace', async () => {
      await seed('');
      await click('#menuHan');
      await draft.fill('marmardiexhxif');
      await activate(candidates.filter({ hasText: '麻麻爹' }).first());
      await expectNote('麻麻爹');
      await expectDraft('hxif');
      await physical();
      await expectDraft('hxi');
      await expectNote('麻麻爹');
      await back();
      await back();
      await back();
      await physical();
      await expectNote('麻麻');
    }],
    ['Ye spelling accepts alternating Backspace controls after candidate commit', async () => {
      await seed('');
      await click('#menuSpell');
      await draft.fill('bizika');
      await activate(candidates.filter({ hasText: '土家族' }).first());
      await expectNote('bifzixkar');
      await back();
      await physical();
      await expectNote('bifzixk');
    }],
    ['a bracketed two-character spelling deletes as one syllable', async () => {
      await seed('甲乙', 1);
      await click('#menuHan');
      await draft.fill('kir');
      await activateCandidate('˻克移˼');
      await expectNote('甲˻克移˼乙', 5);
      assert.equal(await note.locator('.joined-han').textContent(), '克移');
      await physical();
      await expectNote('甲乙', 1);
      await seed('甲˻克移˼乙', 4);
      await back();
      await expectNote('甲乙', 1);
      await seed('甲˻克移˼乙', 3, 4);
      await physical();
      await expectNote('甲乙', 1);
    }],
    ['tone and nasal combining marks and emoji sequences stay intact in the note', async () => {
      await seed('甲a\u0301ɤ\u0303👨‍👩‍👧‍👦🇺🇸');
      await back();
      await expectNote('甲a\u0301ɤ\u0303👨‍👩‍👧‍👦');
      await physical();
      await expectNote('甲a\u0301ɤ\u0303');
      await back();
      await expectNote('甲a\u0301');
      await physical();
      await expectNote('甲');
    }],
    ['IPA chart handles a two-digit tone and a decomposed nasal vowel', async () => {
      await seed('');
      await click('#ipaMode');
      await sound('ɤ');
      await click('#ipa-nasal');
      await sound('⁵⁵');
      await expectDraft('ɤ̃⁵⁵');
      await physical();
      await expectDraft('ɤ̃');
      await back();
      await expectDraft('');
    }],
    ['IPA shortcuts remove one complete screen key and keep manual codes editable', async () => {
      await seed('');
      await click('#ipaMode');
      await click('#ipa-shortcuts');
      await sound('kʰ');
      await sound('ɤ');
      await click('#ipa-nasal');
      await sound('⁵⁵');
      await expectDraft('kh|eo|~|:55|', 'kʰɤ̃⁵⁵');
      await physical();
      await expectDraft('kh|eo|~|', 'kʰɤ̃');
      await back();
      await expectDraft('kh|eo|', 'kʰɤ');
      await physical();
      await expectDraft('kh|', 'kʰ');
      await back();
      await expectDraft('');
      await draft.focus();
      await page.keyboard.type('kh');
      await physical();
      await expectDraft('k');
    }],
    ['IPA question keys, literal punctuation and keyboard-specific tone entry', async () => {
      await seed('');
      await click('#ipaMode');
      await draft.fill('?');
      await expectDraft('?');
      await draft.fill('');
      await click('#ipa-shortcuts');
      for (const [symbol, code] of [['ʔ','?'],['ʕ','?h'],['æ','ae'],['ŋ̍','ng:']]) {
        assert.equal(await page.locator(`#ipaKeys [data-symbol="${symbol}"] kbd`).textContent(), code);
        await sound(symbol);
        await expectDraft(code+'|', symbol);
        await back();
        await expectDraft('');
      }
      await note.focus();
      await page.keyboard.type('?');
      await expectDraft('?', 'ʔ');
      await page.keyboard.type('h');
      await expectDraft('?h', 'ʕ');
      await physical();
      await expectDraft('?', 'ʔ');
      await page.keyboard.type('|ha:53');
      await expectDraft('?|ha:53', 'ʔha⁵³');
      await draft.fill('');
      await note.focus();
      await page.keyboard.type('CSTUZ');
      await expectDraft('CSTUZ', 'ɕʂʈʊʐ');
      await draft.fill('qq qh B D L');
      await expectDraft('qq qh B D L');
      await draft.fill('');
      await draft.pressSequentially('nga:35pa:53');
      await expectDraft('nga:35pa:53', 'ŋa³⁵pa⁵³');
      await draft.press('1');
      await expectNote('ŋa³⁵pa⁵³');
    }],
    ['IPA shortcuts use the same token boundaries for conversion and deletion', async () => {
      await seed('');
      await click('#ipaMode');
      await click('#ipa-shortcuts');
      await draft.focus();
      await page.keyboard.type('gng|a');
      await place(draft, 4);
      await back();
      await expectDraft('ga', 'ɡa');
      await place(draft, 0);
      await page.keyboard.type('ngh|');
      await physical();
      await expectDraft('ngga', 'ŋɡa');
    }],
    ['switching modes preserves and deletes only the active draft', async () => {
      await seed('甲');
      await virtualLetter('a');
      await click('#ipaMode');
      await sound('ɤ');
      await back();
      await expectDraft('');
      await click('#typeMode');
      await expectDraft('a');
      await back();
      await expectNote('甲');
    }],
    ['backward beforeinput deletes without a physical keydown', async () => {
      await seed('甲乙', 1);
      const nativeDelete = locator => locator.evaluate(el => !el.dispatchEvent(new InputEvent('beforeinput', {
        cancelable: true, bubbles: true, inputType: 'deleteContentBackward'
      })));
      assert.equal(await nativeDelete(note), true);
      await expectNote('乙', 0);
      await virtualLetter('a');
      assert.equal(await nativeDelete(draft), true);
      await expectDraft('');
    }],
    ['system composition and unrelated controls are left to the browser', async () => {
      await seed('甲乙');
      const outcome = await note.evaluate(el => el.dispatchEvent(new InputEvent('beforeinput', {
        cancelable: true, bubbles: true, isComposing: true, inputType: 'deleteContentBackward'
      })));
      assert.equal(outcome, true);
      await expectNote('甲乙');
      const copy = page.locator('#copyNote');
      await copy.focus();
      await physical();
      assert.equal(await copy.evaluate(el => el === document.activeElement), true);
      await expectNote('甲乙');
    }],
    ['reloading retains only the updated note', async () => {
      await seed('甲乙');
      await back();
      await reloadKeyboard();
      assert.equal(await note.textContent(), '甲');
      await expectDraft('');
    }]
  ];

  const failures = [];
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    for (const [name, run] of cases) {
      await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
      await reloadKeyboard();
      try {
        await run();
        console.log(`PASS [${mobile ? 'touch' : 'desktop'}] ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`FAIL [${mobile ? 'touch' : 'desktop'}] ${name}\n${error.message}`);
      }
    }
    assert.deepEqual(errors, [], 'unexpected page errors');
    return failures.length;
  } finally {
    await context.close();
  }
}

async function main() {
  const engine = process.env.BROWSER || 'chromium';
  const executablePath = process.env.CHROMIUM_EXECUTABLE ||
    ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(file => fs.existsSync(file));
  const browser = await (engine === 'webkit' ? webkit : chromium).launch(
    engine === 'webkit' ? {} : { executablePath, args: ['--no-sandbox'] });
  const server = process.env.BASE_URL ? null : serveKeyboard();
  try {
    if (server) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = process.env.BASE_URL || 'http://127.0.0.1:' + server.address().port + '/';
    const url = new URL('keyboard/', base).href;
    const results = await Promise.all([exercise(browser, url, false), exercise(browser, url, true)]);
    console.log(`${engine}: ${results[0] + results[1]} failures`);
    process.exitCode = results.some(Boolean) ? 1 : 0;
  } finally {
    await browser.close();
    if (server) server.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

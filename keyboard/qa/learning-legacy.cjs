// Android 7's stock Chromium 51/52 predates the Playwright protocol. Exercise its
// real WebView using the DevTools commands it implements. Requires Node 22+.
// Set BIZIC_PROFILE_GZIP=1 to time the original decoder on the same APK index.
'use strict';
const assert = require('node:assert/strict');
const {setTimeout: delay} = require('node:timers/promises');
const {execFileSync} = require('node:child_process');

const origin = 'https://appassets.androidplatform.net';
const start = origin + '/index.html';

// Serialized into the stock Chromium 51/52 page for a real Android touch.
function touchPoint(element) {
  function visiblePoint() {
    var rectangles = element.getClientRects();
    for (var i = 0; i < rectangles.length; i++) {
      var r = rectangles[i];
      var left = Math.max(0, r.left), top = Math.max(0, r.top);
      var right = Math.min(innerWidth, r.right), bottom = Math.min(innerHeight, r.bottom);
      if (left >= right || top >= bottom) continue;
      var x = (left + right) / 2, y = (top + bottom) / 2;
      if (element.contains(document.elementFromPoint(x, y))) return {x: x, y: y, viewport: innerWidth};
    }
    return null;
  }
  var point = visiblePoint();
  if (point) return point;
  // Center the target inside each nested scroller so its sticky header cannot cover it.
  for (var parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(parent).overflowY)) {
      var target = element.getBoundingClientRect(), box = parent.getBoundingClientRect();
      parent.scrollTop += (target.top + target.bottom - box.top - box.bottom) / 2;
    }
  }
  point = visiblePoint();
  if (point) return point;
  var rect = element.getBoundingClientRect();
  window.scrollBy(0, (rect.top + rect.bottom - innerHeight) / 2);
  return visiblePoint();
}

async function exerciseLegacyUI({adb, shell, socket, info, capture, keyboardRoundTrip, returnFromPrivacy, cancelExternal, apk}) {
  const port = (await adb('forward', 'tcp:0', 'localabstract:' + socket)).toString().trim();
  let ws;
  try {
    const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    const target = targets.find(item => item.type === 'page' && item.url.startsWith(origin));
    assert(target, 'The local WebView page is missing');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, {once: true});
      ws.addEventListener('error', reject, {once: true});
    });
    const pending = new Map();
    let sequence = 0;
    ws.addEventListener('close', () => {
      for (const done of pending.values()) done({error: {message: 'WebView debugger disconnected'}});
    });
    info.consoleErrors = [];
    ws.addEventListener('message', ({data}) => {
      const message = JSON.parse(data);
      if (pending.has(message.id)) {
        pending.get(message.id)(message);
        return;
      }
      if (message.method === 'Network.requestWillBeSent') {
        const url = message.params.request.url;
        if (/^https?:/.test(url) && new URL(url).origin !== origin) info.externalRequests.push(url);
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails || message.params;
        info.pageErrors.push(details.exception?.description || details.text || JSON.stringify(details));
      }
      if (message.method === 'Console.messageAdded') {
        const item = message.params.message;
        if (item.level === 'error') info.consoleErrors.push({text: item.text, url: item.url});
      }
    });
    function call(method, params = {}) {
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(Error('Timed out: ' + method + ' ' + String(params.expression || '').slice(0, 120)));
        }, 240000);
        pending.set(id, message => {
          clearTimeout(timer);
          pending.delete(id);
          if (message.error) reject(Error(method + ': ' + message.error.message));
          else resolve(message.result);
        });
        ws.send(JSON.stringify({id, method, params}));
      });
    }
    async function value(expression) {
      const answer = await call('Runtime.evaluate', {expression, returnByValue: true});
      if (answer.wasThrown || answer.exceptionDetails) throw Error(answer.result?.description || expression);
      return answer.result.value;
    }
    async function wait(expression, description) {
      const until = Date.now() + 180000;
      let actual;
      do {
        actual = await value(expression);
        if (actual) return actual;
        await delay(400);
      } while (Date.now() < until);
      throw Error('Timed out waiting for ' + description + '; page errors: ' + JSON.stringify(info.pageErrors));
    }
    async function ready(view) {
      await wait('window.fastReady && typeof navigationReady !== "undefined" && navigationReady && ' +
        'typeof state !== "undefined" && state.view === ' + JSON.stringify(view) +
        ' && !SitePages.pending && SitePages.isReady(state, currentDetail) && !!document.querySelector("#main h1")', view);
    }
    async function visit(route, view) {
      await call('Page.navigate', {url: start + route});
      await ready(view);
    }
    async function click(selector, trusted = false) {
      const query = 'Array.prototype.find.call(document.querySelectorAll(' + JSON.stringify(selector)
        + '), function(node){return node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0})';
      await wait('!!' + query, selector);
      if (!trusted) { await value(query + '.click()'); return; }
      const point = await wait('(' + touchPoint.toString() + ')(' + query + ')', 'unobstructed ' + selector);
      // Android can advertise the debugging socket before laying out its first frame.
      const frame = await (async () => {
        const end = Date.now() + 20000;
        do {
          const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
          const current = pages.find(item => item.id === target.id);
          const box = current && JSON.parse(current.description);
          if (box && box.width > 0 && box.height > 0) return box;
          await delay(250);
        } while (Date.now() < end);
        throw Error('The foreground Android WebView did not report its laid-out bounds');
      })();
      const scale = frame.width / point.viewport;
      assert(scale > 0, 'The Android WebView has no visible viewport');
      await shell('input', 'tap', String(Math.round(frame.screenX + scale * point.x)),
        String(Math.round(frame.screenY + scale * point.y)));
    }
    function passed(message) { info.checks.push(message); console.log(message); }
    info.layoutSamples = [];
    async function captureLayout(name) {
      await delay(1050);
      const metrics = await value('(function(){var de=document.documentElement,b=document.body,h=document.querySelector("#main h1, #academy-home h1");return {viewport:innerWidth, height:innerHeight, rootScrollWidth:de.scrollWidth, bodyScrollWidth:b.scrollWidth, heading:h?{text:h.textContent.trim().slice(0,80),font:getComputedStyle(h).fontSize,width:h.getBoundingClientRect().width}:null, view:typeof state!=="undefined"?state.view:null, scrollY:window.scrollY};}())');
      metrics.name=name; metrics.pageOverflow=Math.max(0,metrics.rootScrollWidth-metrics.viewport,metrics.bodyScrollWidth-metrics.viewport);
      info.layoutSamples.push(metrics);
      console.log('140% reader layout',JSON.stringify(metrics));
      await capture(name);
    }
    await call('Network.enable');
    await call('Runtime.enable');
    await call('Console.enable');
    await call('Page.enable');
    info.agent = await value('navigator.userAgent');
    info.navigatorOnline = await value('navigator.onLine');
    await wait('document.documentElement && document.documentElement.getAttribute("data-edition") === "offline"', 'packaged document');
    await wait('window.fastReady && typeof navigationReady !== "undefined" && navigationReady', 'offline first launch');
    info.domContentLoadedMs = await value('performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart');
    info.launchToReadyUpperBoundMs = Date.now() - info.launchStartedAt;
    console.log('Cold reader DOMContentLoaded', info.domContentLoadedMs, 'ms; ADB launch to observed reader readiness', info.launchToReadyUpperBoundMs, 'ms');
    // Focused screenshot session for the same application build at Android 140%.
    await visit('#history', 'history');
    await wait('!!document.querySelector(".history-phon-chart")', 'normal history diagram');
    info.historyTextLayout = await value('document.documentElement.getAttribute("data-history-text-layout")');
    info.historyProbeFont = await value('getComputedStyle(document.querySelector("[data-history-text-probe]")).fontSize');
    assert.equal(info.historyTextLayout, 'diagram');
    assert(Math.abs(parseFloat(info.historyProbeFont) - 22.4) < .15);
    assert(await value('!!document.querySelector(".history-phylo svg")'));
    await captureLayout('history-overview-140');
    const screen = await capture('history-start-140');
    // Real touch swipes ensure Android's visible compositor follows the scroll.
    async function show(selector, targetTop = 155) {
      for(let n=0;n<7;n++){
        const rect = await value('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {top:r.top,height:r.height,vh:innerHeight,vw:innerWidth,scrollY:window.scrollY}})()');
        const delta = rect.top-targetTop;
        if(Math.abs(delta)<65 || (delta<0 && rect.scrollY===0)) break;
        const scale = screen.width/rect.vw;
        const offset = Math.round(Math.max(-screen.height*.45, Math.min(screen.height*.45, delta*scale)));
        const x = String(Math.round(screen.width*.53));
        const from = Math.round(screen.height*(offset>0?.78:.29));
        const to = from-offset;
        await shell('input','swipe',x,String(from),x,String(to),'550');
        await delay(900);
      }
    }
    info.chart140 = [];
    for(const tab of ['rhyme','tone','init']){
      await click('[data-h-phon="'+tab+'"]');
      await wait('!!document.querySelector(".history-phon-chart.chart-'+tab+'")','normal '+tab+' diagram');
      await show('.history-phon-chart', 165);
      const metrics = await value(`(()=>{const chart=document.querySelector(".history-phon-chart"), rect=chart.getBoundingClientRect();
        const overlap=[];
        const columns=Array.from(chart.querySelectorAll(".phon-column")).map(col=>{
          const h=col.querySelector(".phon-heading"), range=document.createRange();range.selectNodeContents(h);
          const text=range.getBoundingClientRect();
          const groups=Array.from(col.querySelectorAll(".phon-group")).map(g=>{const r=g.getBoundingClientRect();return {top:r.top,bottom:r.bottom}});
          groups.sort((a,b)=>a.top-b.top);
          if(groups[0] && text.bottom>groups[0].top) overlap.push({label:h.innerText,type:"heading",px:Math.round((text.bottom-groups[0].top)*10)/10});
          for(let i=1;i<groups.length;i++) if(groups[i-1].bottom>groups[i].top+.5)overlap.push({label:h.innerText,type:"nodes",px:Math.round((groups[i-1].bottom-groups[i].top)*10)/10});
          return {name:h.innerText,font:getComputedStyle(h).fontSize,topGroup:groups[0]?.top,textBottom:text.bottom,groupCount:groups.length};
        });
        return {tab:chart.className,top:rect.top,height:rect.height,viewport:innerHeight,scrollY:window.scrollY,columns,overlap};
      })()`);
      info.chart140.push(metrics);
      console.log('140% chart metrics',JSON.stringify(metrics));
      await captureLayout('history-'+tab+'-140');
    }
    await click('#history-lexicon .h-gloss-btn');
    await wait('!!document.querySelector("dialog[open] .history-flow-wrap")','history detail flow diagram at 140%');
    assert(await value('!!document.querySelector("dialog[open] [data-h-dmode=flow]")'));
    await captureLayout('history-detail-flow-140');
    await click('dialog[open] [data-h-dmode=table]');
    await wait('!!document.querySelector("dialog[open] .history-dtable")','tabular history comparison');
    await captureLayout('history-detail-table-140');
    await shell('input','keyevent','KEYCODE_BACK');
    await wait('!document.querySelector("#detail[open]")','back from normal history comparison');
    passed('140% font: overview tree, three sound-flow diagrams, and word-detail flow/table modes available');
    if (process.env.BIZIC_PROFILE_GZIP === '1') {
      // Compare native streaming above with the original fallback on the same
      // index. Decode base64 before starting the timer; only public APK bytes
      // cross the test debugger. The WebView's file-access policy stays active.
      const gzip = execFileSync('python3', ['-c',
        'import sys, zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("assets/learning/prepared/word-search.json.gz"))',
        apk], {maxBuffer: 16 * 1024 * 1024}).toString('base64');
      // Old DevTools sockets impose a frame-size limit below the complete
      // index. Transfer the fixture outside the measured interval.
      await value('window.readerGzipChunks = []; true');
      for (let offset = 0; offset < gzip.length; offset += 32768) {
        await value('window.readerGzipChunks.push(' + JSON.stringify(gzip.slice(offset, offset + 32768)) + ');true');
      }
      await value(`(function (encoded) {
        var text=atob(encoded), bytes=new Uint8Array(text.length);
        for (var n=0; n<text.length; n++) bytes[n]=text.charCodeAt(n);
        var response=new Response(bytes), began=performance.now();
        preparedJSON(response).then(function () { window.readerRawDecode=performance.now()-began; },
          function (error) { window.readerRawDecode=String(error); });
        return true;
      }(window.readerGzipChunks.join(''))); delete window.readerGzipChunks; true`);
      await wait('typeof window.readerRawDecode !== "undefined"', 'raw gzip comparison');
      info.wordIndex.rawGzipDecodeMs = await value('window.readerRawDecode');
      assert.equal(typeof info.wordIndex.rawGzipDecodeMs, 'number');
      console.log('Original gzip fallback on the same APK index', info.wordIndex.rawGzipDecodeMs, 'ms');
    }
  } finally {
    if (ws) ws.close();
    await adb('forward', '--remove', 'tcp:' + port);
  }
}
module.exports = {exerciseLegacyUI};

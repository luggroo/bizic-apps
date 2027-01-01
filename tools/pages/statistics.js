// Loaded only in production Pages HTML. Never add this to shared reader inputs.
(() => {
  'use strict';
  const origin = 'https://www.tujia.biz';
  if (location.origin !== origin || top !== self || document.documentElement.dataset.edition === 'offline') return;
  const id = 'G-Z6QPP69J5S';
  const key = 'bizic-statistics-v1';
  const $ = selector => document.querySelector(selector);
  const ui = document.createElement('div');
  ui.id = 'site-statistics';
  if ($('#site-statistics')) return;
  const shadow = ui.attachShadow({mode: 'open'});
  ($('body > .shell') || document.body).append(ui);
  let choice = null;
  try { choice = localStorage.getItem(key); } catch {}
  let editing = !choice;

  function show() {
    const en = document.documentElement.lang.startsWith('en');
    const enabled = choice === 'yes';
    const label = en ? 'Website statistics' : '网站统计';
    const summary = en
      ? 'Allow Google Analytics cookies to help us understand which pages and tools people use?'
      : '是否允许使用 Google Analytics Cookie，帮助我们了解哪些页面和工具常用？';
    const detail = en
      ? 'Google receives device and visit data, including referral sources, pages, dictionary entry IDs, search result status, keyboard use and download clicks. We omit search terms, typed text and handwriting. You can change your choice here at any time.'
      : 'Google 会收到设备和访问数据，包括访问来源、浏览的栏目、词条编号、检索有无结果、输入法使用次数和下载点击。搜索词、输入文字和手写内容不会发送。可随时在这里更改选择。';
    shadow.innerHTML = `<style>
      :host{display:block;box-sizing:border-box;text-align:center;padding:6px 16px 16px;
        color:var(--muted,#555);font:14px/1.6 var(--ui-font,system-ui,sans-serif)}
      section{margin:auto;max-width:54em}
      button,summary,a{color:inherit;font:inherit;cursor:pointer;text-underline-offset:3px}
      button{padding:5px 18px;margin:5px;border:1px solid currentColor;background:transparent;border-radius:5px}
      .change{border:0;margin:0;padding:3px;text-decoration:underline;font-size:13px}
      details{margin:4px auto}p{margin:4px auto;max-width:44em;text-align:start}
      </style><section aria-label="${label}">${editing ?
        `${summary}<details><summary>${en ? 'Privacy details' : '隐私说明'}</summary>
         <p>${detail} <a href="https://policies.google.com/technologies/partner-sites" rel="noreferrer" target="_blank">${en ? 'How Google uses data' : 'Google 如何使用数据'}</a></p></details>
         <button value="no">${en ? 'Decline' : '拒绝'}</button><button value="yes">${en ? 'Allow' : '允许'}</button>`
        : `<button class="change">${label} · ${enabled ? (en ? 'On' : '已开启') : (en ? 'Off' : '已关闭')}</button>`}
        </section>`;
  }
  shadow.addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') return;
    if (!editing) { editing = true; show(); }
    else {
      choice = e.target.value;
      try { localStorage.setItem(key, choice); } catch {}
      editing = false;
      sync();
    }
    shadow.querySelector('button').focus({preventScroll:true});
  });
  let lang = document.documentElement.lang;
  new MutationObserver(() => {
    if (lang !== document.documentElement.lang) {
      lang = document.documentElement.lang;
      show();
      update();
    }
  }).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});

  // Run the Google tag in a separate document with no forms, route history or
  // referrer. The only page information passed in is constructed below.
  let frame, previous, lastEntry, lastSearch, keyboardUsed;
  const observed = new Set();
  const keyboards = new WeakSet();
  function start() {
    const child = document.createElement('iframe');
    frame = child;
    child.hidden = true;
    child.referrerPolicy = 'no-referrer';
    child.src = '/statistics-frame.html';
    child.onload = () => {
      if (child !== frame || child.contentWindow.location.href !== child.src) return;
      const win = child.contentWindow;
      win.dataLayer = [];
      function tag() { win.dataLayer.push(arguments); }
      tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',
        ad_personalization:'denied',ad_user_data:'denied'});
      tag('js',new Date());
      tag('config',id,{send_page_view:false,allow_google_signals:false,
        allow_ad_personalization_signals:false,page_referrer:'',cookie_domain:'www.tujia.biz'});
      win.gtag = tag;
      const script = win.document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      win.document.head.append(script);
      observe();
      update();
    };
    document.body.append(child);
  }
  function sync() {
    show();
    if (choice === 'yes') {
      if (!frame) start();
      return;
    }
    observer.disconnect();
    observed.clear();
    if (frame) {
      frame.onload = null;
      frame.contentWindow['ga-disable-' + id] = true;
      frame.remove();
      frame = null;
    }
    previous = lastEntry = lastSearch = keyboardUsed = null;
    if (choice !== 'no') return;
    for (const name of ['_ga','_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Path=/; Domain=www.tujia.biz; Max-Age=0; Secure';
    }
  }
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    choice = e.newValue;
    editing = !choice;
    sync();
  });
  // A frozen page can miss a preference change in another tab.
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { choice = localStorage.getItem(key); } catch { choice = null; }
    editing = !choice;
    sync();
  });
  function send(event, params = {}) {
    frame?.contentWindow?.gtag?.('event',event,params);
  }

  const observer = new MutationObserver(update);
  function observe() {
    for (const selector of ['#main','#detail-body','title','#word-results','#global-words','#keyboard-typing']) {
      const element = $(selector);
      if (element && !observed.has(element)) {
        observer.observe(element,{childList:true});
        observed.add(element);
      }
    }
    const detail = $('#detail');
    if (detail) observer.observe(detail,{attributes:true,attributeFilter:['open']});
  }
  const sections = ['home','words','knowledge','grammar','notation','history','corpus','keyboard','mobile'];
  const dialects = new Map([['北部','north'],['龙山','longshan'],['保靖碗米坡','wanmipo'],['保靖阳朝','yangchao'],['南部','south']]);
  function referral() {
    if (!document.referrer) return '';
    const host = new URL(document.referrer).hostname;
    const sources = ['google.com','baidu.com','bing.com','sogou.com','duckduckgo.com',
      'github.com','gitee.com','zhihu.com','weixin.qq.com','wikipedia.org'];
    const source = sources.find(domain => host === domain || host.endsWith('.' + domain));
    return source ? 'https://' + source + '/' : '';
  }
  function pagePath() {
    if (document.body.hasAttribute('data-entry-page')) return 'entry';
    if ($('#main') && typeof state !== 'undefined' && sections.includes(state.view)) {
      if (state.view === 'grammar' && ['north','xiaren','south'].includes(state.grammarDialect)
          && /^\d{1,3}$/.test(state.chapter)) return 'grammar/' + state.grammarDialect + '/' + state.chapter;
      return state.view;
    }
    if (location.pathname.startsWith('/keyboard/')) return 'keyboard';
    if (location.pathname.startsWith('/translation')) return 'translation';
    if (location.pathname.startsWith('/text/')) {
      const group = location.pathname.split('/')[2];
      return ['entry','lookup','source','corpus','all','browse'].includes(group) ? 'text/' + group : 'text';
    }
    return 'reading';
  }
  function update() {
    const tag = frame?.contentWindow?.gtag;
    if (!tag || window.SitePages?.pending || ($('#main') && window.SitePages && !window.fastReady)) return;
    // Result containers are replaced on each route, including Back/Forward.
    for (const node of observed) if (!node.isConnected) observed.delete(node);
    observe();
    const path = pagePath();
    const language = document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
    const url = origin + '/' + (language === 'en' ? 'en/' : '') + (path === 'home' ? '' : path);
    if (url !== previous) {
      const fields = {page_location:url,page_title:path,page_referrer:previous || referral(),ui_language:language};
      tag('set',fields);
      send('page_view',fields);
      previous = url;
      keyboardUsed = false;
    }
    const detail = path === 'entry' || $('#detail[open]');
    const word = detail && typeof W !== 'undefined' && W && typeof currentDetail === 'string'
      && Object.hasOwn(W,currentDetail) ? W[currentDetail] : null;
    if (word && word.id !== lastEntry && /^[a-zA-Z0-9_-]{1,100}$/.test(word.id)) {
      const kind = typeof wordVarietyInfo === 'function' ? wordVarietyInfo(word).kind : '';
      const point = ['longshan','wanmipo','yangchao','south'].includes(kind) ? kind : 'other';
      send('entry_view',{entry_id:word.id,dialect:point});
    }
    lastEntry = word?.id;
    // A partial index can still gain matches. Count one completed result set
    // per query and scope, independent of pagination or display changes.
    const results = path === 'words' ? $('#word-results') : path === 'home' ? $('#global-words') : null;
    if (!results || typeof state === 'undefined' || !state.q) lastSearch = null;
    else if (typeof wordIndexPartial === 'function' && !wordIndexPartial()) {
      const search = [path,state.q,state.searchLanguage,state.dialect];
      if (!lastSearch || search.some((field,i) => field !== lastSearch[i])) {
        const hit = results.querySelector('.word-card-content[data-open]');
        send('dictionary_search',{result_status:hit ? 'found' : 'empty',
          dialect:dialects.get(state.dialect) || 'all'});
        lastSearch = search;
      }
    }
    if (path === 'keyboard') {
      const keyboard = $('.keyboard-frame');
      if (keyboard && !keyboards.has(keyboard)) {
        keyboards.add(keyboard);
        keyboard.addEventListener('load', () => watchKeyboard(keyboard.contentDocument));
        watchKeyboard(keyboard.contentDocument);
      }
    }
  }
  function useKeyboard() {
    if (!keyboardUsed && frame?.contentWindow?.gtag) {
      send('keyboard_use');
      keyboardUsed = true;
    }
  }
  function watchKeyboard(doc) {
    doc?.addEventListener('pointerdown',useKeyboard,true);
    doc?.addEventListener('keydown',useKeyboard,true);
  }
  if (location.pathname.startsWith('/keyboard/')) watchKeyboard(document);
  document.addEventListener('click', e => {
    if (!frame || !e.target.closest) return;
    const link = e.target.closest('a[href]');
    if (!link || !['github.com','gitee.com'].includes(link.hostname)) return;
    const match = link.pathname.match(/^\/luggroo\/bizic-(?:apps|dictionary)\/releases\/download\/v(\d+\.\d+\.\d+)\/[^/]+\.apk$/i);
    if (match) send('apk_click',{platform:link.hostname,app_version:match[1]});
  },true);
  sync();
})();

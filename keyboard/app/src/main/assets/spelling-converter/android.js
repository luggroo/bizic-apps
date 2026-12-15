'use strict';
const appearance = new URLSearchParams(location.search);
const language = appearance.get('lang') === 'en' ? 'en' : 'zh';
document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
document.documentElement.dataset.theme = appearance.get('theme') === 'dark' ? 'dark' : 'light';
if (language === 'en') document.title = 'Spelling converter';
// Some system WebViews support the converter syntax but predate replaceChildren.
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function (...nodes) {
    this.textContent = '';
    this.append(...nodes);
  };
}
BizicConverter.mount(document.getElementById('converter'), () => language, true);

function setTrialSource(text) {
  const source = document.getElementById('spl-input');
  source.value = text;
  source.dispatchEvent(new Event('input', { bubbles: true }));
}

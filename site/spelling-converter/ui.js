'use strict';
globalThis.BizicConverter = (() => {
  const engine = globalThis.BizicSpelling;
  const schemes = {
    ye: ['叶氏拼音', 'Ye Pinyin'], accent: ['调号拼音', 'Pinyin with tone marks'],
    ipa: ['国际音标 IPA', 'IPA'], brassett: ['Brassett 数字拼音', 'Brassett romanization']
  };
  const tones = 'xfrv'.split('').map(t => globalThis.BizicDefaultIPA.tones[t][0]);
  const examples = { ye: 'bifzixkax', accent: 'bízīkā', brassett: 'bi2zi1ka1' };
  const asIPA = ye => engine.convert(ye, 'ye', 'ipa').map(p => p.value ?? p.literal ?? p.source).join('');
  examples.ipa = asIPA(examples.ye);
  const suffixExample = asIPA('gaf-lie');
  const copy = {
    manualDescription: ['选择格式，输入原文后点「转换」。', 'Choose the formats, enter the source text, then tap Convert.'],
    convert: ['转换', 'Convert'],
    heading: ['拼音互转', 'Spelling converter'],
    description: ['按 Brassett 的龙山土家语记音实时转换。', 'Live conversion using Brassett’s Longshan Tujia notation.'],
    from: ['原文方案', 'From'], to: ['目标方案', 'To'],
    inputFormat: ['输入格式', 'Input format'], outputFormat: ['输出格式', 'Output format'],
    swap: ['交换方案', 'Swap'],
    clear: ['清空', 'Clear'], undo: ['撤销', 'Undo'], paste: ['粘贴', 'Paste'],
    copy: ['复制结果', 'Copy result'], copySource: ['复制原文', 'Copy source'], copied: ['已复制', 'Copied'], input: ['原文', 'Source text'], output: ['转换结果', 'Result'],
    resultEmpty: ['转换结果显示在这里', 'Your conversion appears here'],
    example: ['试用示例', 'Try example'], replaceExample: ['用示例替换原文', 'Replace source with example'],
    insert: ['插入字符', 'Insert characters'], check: ['需要核对', 'Review'],
    pasteHint: ['请长按原文框粘贴，或使用系统粘贴快捷键。', 'Touch and hold the source field or use your device’s paste shortcut.'],
    copyHint: ['已选中结果，请用系统菜单复制。', 'Result selected. Use your device’s Copy command.'],
    unknown: ['无法识别。点击返回原文检查拼写。', 'Unrecognized. Select to check the spelling in the source.'],
    unresolvedHint: ['无法转换的片段保留原样，也会一并复制。', 'Unconverted text is carried through and included when copied.'],
    noMatch: ['请输入带声调的土家语音节。', 'Enter Tujia syllables with tones.'],
    about: ['转换规则', 'Conversion rules'],
    details: [`可用空格、连字符或撇号分隔音节。IPA 中词内连写，词间留空格。已收录的动词后，简写后缀用输入法的首选读音，gaf-lie 转为 ${suffixExample}。要指定另一声调，可写 gaf-lier。IPA 可输入普通数字或上标数字。`, `Separate syllables with spaces, hyphens or apostrophes. IPA joins syllables within words and keeps spaces between words. After a known verb, an unmarked suffix uses the keyboard’s first reading. For example, gaf-lie becomes ${suffixExample}. Write gaf-lier to specify the other tone. IPA tones accept regular or superscript digits.`],
    tones: [`叶氏 x、f、r、v 对应 Brassett 1、2、3、4。IPA 默认调值依次为 ${tones.join('、')}。升调和降调也接受文献中的其他记法。`, `Ye x, f, r and v correspond to Brassett 1, 2, 3 and 4. Default IPA tones are ${tones.join(', ')}. Other documented spellings of the rising and falling tones are also accepted.`],
    limit: ['已达到 6,000 字符上限。', 'The source has reached the 6,000-character limit.']
  };
  const maxLength = 6000;

  function mount(root, getLanguage, manual = false) {
    const model = { from: 'ye', to: 'ipa' };
    let parts = [], previousInput = '', outputText = '', statusKey = '', composing = false, language;
    const t = key => copy[key][language];
    const name = key => schemes[key][language];

    root.classList.add('spl-converter');
    root.innerHTML = `
      <div class="spl-header">
        <div><h2 data-label="heading"></h2><p data-label="description"></p></div>
      </div>
      <div class="spl-direction">
        <label><span data-label="from"></span><select data-from></select></label>
        <button class="spl-swap" type="button" data-swap><span aria-hidden="true">⇄</span><span data-label="swap"></span></button>
        <label><span data-label="to"></span><select data-to></select></label>
      </div>
      <div class="spl-panes">
        <section class="spl-pane spl-source">
          <div class="spl-pane-head"><label class="spl-label" for="spl-input" data-label="input"></label>
            <div class="spl-actions"><button type="button" data-paste data-label="paste"></button><button type="button" data-clear data-label="clear" disabled></button></div>
          </div>
          <textarea id="spl-input" rows="4" maxlength="${maxLength}" autocapitalize="none" autocomplete="off" spellcheck="false"></textarea>
          <button type="button" data-convert data-label="convert" hidden></button>
          <div class="spl-pane-foot"><button type="button" class="spl-example" data-example></button><button type="button" data-undo data-label="undo" hidden></button></div>
          <div class="spl-chars" data-chars hidden></div>
        </section>
        <section class="spl-pane spl-result">
          <div class="spl-pane-head"><h3 class="spl-label" data-label="output"></h3><button type="button" class="spl-copy" data-copy data-label="copy" disabled></button></div>
          <div class="spl-output" tabindex="0" aria-labelledby="spl-output-label"></div>
          <div class="spl-pane-foot"><span class="spl-feedback" role="status"></span></div>
        </section>
      </div>
      <section class="spl-review" hidden><h3 data-label="check"></h3><div data-issues></div></section>
      <details class="spl-about"><summary data-label="about"></summary><p data-label="details"></p><p data-label="tones"></p></details>`;
    const find = selector => root.querySelector(selector);
    if (manual) find('[data-label="description"]').dataset.label = 'manualDescription';
    const input = find('#spl-input'), output = find('.spl-output'), status = find('.spl-feedback');
    const from = find('[data-from]'), to = find('[data-to]');
    const swap = find('[data-swap]'), copyButton = find('[data-copy]'), clear = find('[data-clear]');
    const undo = find('[data-undo]'), example = find('[data-example]'), chars = find('[data-chars]');
    const review = find('.spl-review'), issues = find('[data-issues]');
    find('.spl-result h3').id = 'spl-output-label';

    function setOptions(select, keys, current, labels, excluded = '') {
      select.replaceChildren(...keys.map(key => {
        const option = new Option(labels[key][language], key, false, key === current);
        option.disabled = key === excluded;
        return option;
      }));
    }

    function updateSchemes() {
      setOptions(from, engine.schemes, model.from, schemes);
      setOptions(to, engine.schemes, model.to, schemes, model.from);
      input.lang = 'tji';
      output.lang = 'tji';
      input.dataset.script = model.from === 'ipa' ? 'ipa' : 'transliteration';
      output.dataset.script = model.to === 'ipa' ? 'ipa' : 'transliteration';
      input.placeholder = examples[model.from];
      clear.textContent = t('clear');
      copyButton.textContent = t('copy');
      swap.setAttribute('aria-label', t('swap'));
      chars.replaceChildren();
      const symbols = model.from === 'ipa' ? ['ʰ', 'ɸ', 'ɿ', 'ɨ', 'ȵ', 'ɣ', 'ɯ', '⁵⁵'] :
        model.from === 'accent' ? ['ā', 'á', 'ǎ', 'à', 'ē', 'é', 'ě', 'è'] : [];
      chars.hidden = !symbols.length;
      chars.setAttribute('aria-label', t('insert'));
      chars.setAttribute('role', 'group');
      for (const symbol of symbols) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = symbol;
        button.addEventListener('mousedown', event => event.preventDefault());
        button.addEventListener('click', () => insert(symbol));
        chars.append(button);
      }
    }

    function setStatus(key) {
      if (statusKey === key && status.textContent === (key ? t(key) : '')) return;
      statusKey = key;
      status.textContent = key ? t(key) : '';
    }

    function renderOutput() {
      const fragment = document.createDocumentFragment();
      let unresolved = false, converted = false, previous = '';
      outputText = '';
      for (const part of parts) {
        if (part.literal !== undefined) {
          fragment.append(part.literal);
          outputText += part.literal;
          previous = '';
          continue;
        }
        if (part.issue) unresolved = true;
        else converted = true;
        const value = part.value ?? part.source;
        const prefix = engine.separator(previous, part.value, model.to);
        const token = document.createElement(part.issue ? 'mark' : 'span');
        token.textContent = value;
        fragment.append(prefix, token);
        outputText += prefix + value;
        previous = part.value;
      }
      const hasSource = !!input.value.trim();
      output.classList.toggle('is-empty', !hasSource);
      output.replaceChildren(hasSource ? fragment : document.createTextNode(t('resultEmpty')));
      clear.disabled = !input.value.length;
      undo.hidden = !previousInput;
      copyButton.disabled = !hasSource;
      copyButton.textContent = t(hasSource && !converted ? 'copySource' : 'copy');
      swap.disabled = hasSource && (unresolved || !converted);
      example.textContent = t(hasSource ? 'replaceExample' : 'example') + ' · ' + examples[model.from];
      setStatus(unresolved && converted ? 'unresolvedHint' :
        hasSource && !converted ? 'noMatch' : input.value.length === maxLength ? 'limit' : '');
    }

    function renderIssues() {
      issues.replaceChildren();
      for (const part of parts) {
        if (!part.issue) continue;
        const row = document.createElement('div');
        row.className = 'spl-issue';
        const label = document.createElement('button');
        label.type = 'button';
        label.className = 'spl-token';
        label.textContent = part.source;
        label.addEventListener('click', () => {
          input.focus();
          input.setSelectionRange(part.offset, part.offset + part.source.length);
        });
        const reason = document.createElement('span');
        reason.textContent = t('unknown');
        row.append(label, reason);
        issues.append(row);
      }
      review.hidden = !issues.childElementCount;
    }

    const convert = find('[data-convert]');
    convert.hidden = !manual;
    convert.addEventListener('click', () => refresh(true));

    function refresh(submitted = false) {
      if (manual && !submitted) {
        parts = [];
        resetResult();
        return;
      }
      parts = engine.convert(input.value, model.from, model.to);
      renderOutput();
      renderIssues();
    }

    function resetResult() {
      outputText = '';
      output.textContent = t('resultEmpty');
      copyButton.disabled = true;
      copyButton.textContent = t('copy');
      convert.disabled = !input.value.trim();
      clear.disabled = !input.value.length;
      swap.disabled = !!input.value.trim();
      undo.hidden = !previousInput;
      review.hidden = true;
      setStatus('');
    }

    function changeText(value) {
      input.value = value.slice(0, maxLength);
      refresh();
    }

    function insert(value) {
      const size = maxLength - input.value.length + input.selectionEnd - input.selectionStart;
      input.focus();
      input.setRangeText(value.slice(0, size), input.selectionStart, input.selectionEnd, 'end');
      refresh();
    }

    function changeDirection() {
      updateSchemes();
      refresh();
    }

    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; refresh(); });
    input.addEventListener('input', () => { if (!composing) refresh(); });
    clear.addEventListener('click', () => {
      previousInput = input.value;
      changeText('');
      input.focus();
    });
    undo.addEventListener('click', () => {
      const saved = previousInput;
      previousInput = '';
      changeText(saved);
      input.focus();
    });
    example.addEventListener('click', () => {
      previousInput = input.value;
      changeText(examples[model.from]);
    });
    find('[data-paste]').addEventListener('click', async () => {
      const text = input.value;
      try {
        const value = await navigator.clipboard.readText();
        if (input.value === text) insert(value);
      } catch { input.focus(); setStatus('pasteHint'); }
    });
    copyButton.addEventListener('click', async () => {
      const text = outputText;
      try { await navigator.clipboard.writeText(text); }
      catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(output);
        output.focus({ preventScroll: true });
        selection.removeAllRanges();
        selection.addRange(range);
        if (!document.execCommand?.('copy')) { setStatus('copyHint'); return; }
        selection.removeAllRanges();
        copyButton.focus({ preventScroll: true });
      }
      if (text === outputText) {
        copyButton.textContent = t('copied');
        setStatus('copied');
      }
    });
    from.addEventListener('change', () => {
      if (from.value === model.to) model.to = model.from;
      model.from = from.value;
      changeDirection();
    });
    to.addEventListener('change', () => { model.to = to.value; changeDirection(); });
    swap.addEventListener('click', () => {
      if (input.value.trim()) input.value = outputText;
      [model.from, model.to] = [model.to, model.from];
      changeDirection();
    });

    function localize() {
      const current = getLanguage() === 'en' ? 1 : 0;
      if (language === current) return;
      language = current;
      root.querySelectorAll('[data-label]').forEach(node => { node.textContent = t(node.dataset.label); });
      updateSchemes();
      renderOutput();
      renderIssues();
    }
    localize();
    if (manual) {
      find('[data-label="from"]').textContent = t('inputFormat');
      find('[data-label="to"]').textContent = t('outputFormat');
      root.querySelector('.spl-header p').hidden = true;
      refresh();
    }
    return localize;
  }

  return { mount };
})();

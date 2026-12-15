/* Shared by the website and the offline Android input method. */
'use strict';
globalThis.BizicSpelling = (() => {
  const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const schemes = ['ye', 'accent', 'ipa', 'brassett'];
  const columns = ['ipa', 'ye', 'accent', 'brassett'];
  const defaults = globalThis.BizicDefaultIPA;
  const verbs = globalThis.BizicVerbIPA;
  const hosts = {ye: new Set(verbs.ye), accent: new Set(verbs.accent)};
  const suffixes = new Map(Object.entries(verbs.suffixes));
  const explicit = new Map(Object.entries(verbs.explicit));
  const pitch = new Map(Object.values(defaults.tones).flatMap(group => group.map(value => [value, group[0]])));
  const tables = new Map();
  const pinyinMarks = /[\u0300\u0301\u0304\u030c]/g;

  function normalize(text, scheme) {
    text = text.toLowerCase().normalize('NFC');
    if (scheme === 'brassett') return text.replace(/[¹²³⁴]/g, char => String(superscripts.indexOf(char)));
    if (scheme !== 'ipa') return text;
    return text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, char => String(superscripts.indexOf(char)))
      .replace(/[˥˦˧˨˩]/g, char => String('˩˨˧˦˥'.indexOf(char) + 1))
      .replace(/[0-9]+/g, value => pitch.get(value) ?? value)
      .replace(/(t[͜͡]?[sɕ]|[ptk])h/g, '$1ʰ')
      .replace(/[͜͡]/g, '')
      .replace(/ɲ̟|ɲ/g, 'ȵ').replace(/ɑ/g, 'a').replace(/ɡ/g, 'g')
      .replace(/ʦ/g, 'ts').replace(/ʨ/g, 'tɕ').replace(/u̵/g, 'ʉ')
      .replace(/f/g, 'ɸ').replace(/x(?=u)/g, 'ɸ');
  }

  function lookup(from, to) {
    const key = from + ':' + to;
    if (tables.has(key)) return tables.get(key);
    const index = new Map();
    const source = columns.indexOf(from), target = columns.indexOf(to);
    for (const row of globalThis.BizicSpellingRules) {
      const raw = normalize(row[source], from);
      if (!index.has(raw)) index.set(raw, row[target]);
    }
    const maximum = Math.max(...Array.from(index.keys(), value => value.length));
    const table = { index, maximum };
    tables.set(key, table);
    return table;
  }

  function segment(raw, from, to, table) {
    const text = normalize(raw, from);
    const exact = table.index.get(text);
    if (exact) return [{ source: raw, value: exact }];
    // The standalone untoned particles i/u have conventional spellings.
    if ((from === 'ipa' || from === 'brassett' ? /^[iu]$/ : /^(?:y?i|w?u)$/).test(text)) {
      const vowel = text.slice(-1);
      const value = to === 'ipa' || to === 'brassett' ? vowel : (vowel === 'i' ? 'yi' : 'wu');
      return [{ source: raw, value }];
    }
    const next = new Uint32Array(text.length + 1);
    next[text.length] = text.length + 1;
    for (let start = text.length - 1; start >= 0; start--) {
      const bound = Math.min(text.length, start + table.maximum);
      for (let end = start + 1; end <= bound; end++) {
        if (next[end] && table.index.has(text.slice(start, end))) {
          next[start] = end;
          break;
        }
      }
    }
    if (!next[0]) return [{ source: raw, issue: true }];

    // Track source offsets even for decomposed accents or tied affricates.
    const parts = [];
    let sourceStart = 0;
    for (let start = 0; start < text.length; start = next[start]) {
      const end = next[start], syllable = text.slice(start, end);
      let sourceEnd = sourceStart + 1;
      while (sourceEnd < raw.length && normalize(raw.slice(sourceStart, sourceEnd), from) !== syllable) sourceEnd++;
      parts.push({ source: raw.slice(sourceStart, sourceEnd), value: table.index.get(syllable) });
      sourceStart = sourceEnd;
    }
    return parts;
  }

  function convert(text, from, to) {
    const table = lookup(from, to);
    // Apostrophes mark syllable boundaries in pinyin and can indicate aspiration in IPA.
    const ipa = /(?:(?:t[͜͡]?[sɕ]|[ptk])['’](?=\p{Script=Latin})|[\p{Script=Latin}ʰʔ])(?:(?:t[͜͡]?[sɕ]|[ptk])['’](?=\p{Script=Latin})|[\p{Script=Latin}\p{M}ʰʔ0-9⁰¹²³⁴⁵⁶⁷⁸⁹˩˨˧˦˥])*/gu;
    const pattern = from === 'ipa' ? ipa : /[\p{Script=Latin}][\p{Script=Latin}\p{M}0-9⁰¹²³⁴⁵⁶⁷⁸⁹]*/gu;
    const parts = [];
    let offset = 0, allowed = null;
    for (const match of text.matchAll(pattern)) {
      const boundary = text.slice(offset, match.index);
      if (boundary) parts.push({ literal: boundary });
      const token = from === 'ipa' ? match[0].replace(/['’]/g, 'h') : match[0];
      const converted = segment(token, from, to, table);
      if (to === 'ipa' && hosts[from]) {
        const key = normalize(token, from);
        const unmarked = converted[0].issue;
        const ye = from === 'ye' || unmarked || !allowed || boundary !== '-' ? key :
          segment(token, from, 'ye', lookup(from, 'ye')).map(p => p.value).join('');
        const base = unmarked ? key : explicit.get(ye);
        const suffix = suffixes.get(base);
        // Never assign a default tone to an isolated or unknown syllable.
        // Explicitly toned forms are already resolved and always win.
        if (boundary === '-' && suffix && allowed?.has(base)) {
          const reading = unmarked ? segment(suffix.ye, 'ye', 'ipa', lookup('ye', 'ipa')) : converted;
          if (reading.every(part => part.value)) {
            if (suffix.space) parts[parts.length-1].literal = ' ';
            parts.push({source: match[0], offset: match.index, value: reading.map(p => p.value).join('')});
            allowed = new Set(suffix.next);
            offset = match.index + match[0].length;
            continue;
          }
        }
        allowed = !unmarked && hosts[from].has(key) ? suffixes : null;
      }
      let start = 0;
      for (const part of converted) {
        const end = start + part.source.length;
        parts.push({ ...part, source: match[0].slice(start, end), offset: match.index + start });
        start = end;
      }
      offset = match.index + match[0].length;
    }
    if (offset < text.length) parts.push({ literal: text.slice(offset) });
    // Omit only morpheme boundaries between two resolved IPA syllables.
    // Unrecognized input, spaces, isolated dashes and other schemes stay literal.
    if (to === 'ipa') {
      for (let i = 1; i + 1 < parts.length; i++) {
        if (parts[i].literal === '-' && parts[i-1].value && parts[i+1].value)
          parts[i].literal = defaults.suffixSeparator;
      }
    }
    return parts;
  }

  function separator(previous, next, scheme) {
    if (scheme !== 'accent' || !previous || !next) return '';
    const bare = next.normalize('NFD').replace(pinyinMarks, '').normalize('NFC');
    return /^[aeiouüıê]/.test(bare) || (/n$/.test(previous) && /^g/.test(bare)) ? "'" : '';
  }

  return { schemes, convert, separator };
})();

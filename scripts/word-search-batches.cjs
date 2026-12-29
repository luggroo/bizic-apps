// Build-time ranking only. The two indexes retain the public dictionary's order.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

function senses(text) {
  return String(text || '').normalize('NFKC').split(/[;；、,，/／]/u).map(s => s.trim().replace(/[。.!！?？]+$/u, '')).filter(Boolean);
}

function formKey(dialect, scheme, text) {
  return [dialect, scheme, text.normalize('NFC').toLowerCase().replace(/\s+/gu, '')].join('|');
}

function corpusFrequencies(words, corpus) {
  // Count a glossed unit only when its dialect, tone-marked form and whole
  // gloss together identify one current entry. Ambiguous homophones get no vote.
  const forms = new Map();
  const meanings = words.map(w => new Set(w._search.chinese.flatMap(senses)));
  for (const [i, word] of words.entries()) {
    const spellings = (word._display.ye || []).map(v => v.text);
    for (const dialect of word.dialects || [word.dialect]) {
      for (const [scheme, values] of [['ipa', word._ipa], ['ye', spellings]]) {
        for (const value of new Set(values)) {
          const key = formKey(dialect, scheme, value);
          if (!forms.has(key)) forms.set(key, []);
          forms.get(key).push(i);
        }
      }
    }
  }
  const counts = new Array(words.length).fill(0);
  for (const text of corpus) {
    for (const block of text.blocks || []) {
      for (const gloss of block.glosses || []) {
        const candidates = new Set(), glosses = senses(gloss.zh);
        for (const scheme of ['ipa', 'ye']) {
          if (!gloss[scheme]) continue;
          for (const i of forms.get(formKey(text.dialect, scheme, gloss[scheme])) || []) {
            if (glosses.some(s => meanings[i].has(s))) candidates.add(i);
          }
        }
        if (candidates.size === 1) counts[candidates.values().next().value]++;
      }
    }
  }
  return counts;
}

function priorityPositions(words, corpus, mandarin, limit) {
  const counts = corpusFrequencies(words, corpus);
  const attested = words.map((_, i) => i).filter(i => counts[i] > 0).sort((a, b) => counts[b] - counts[a] || a - b);
  const glossGroups = new Map();
  for (const [i, word] of words.entries()) {
    const gloss = senses(word.zh)[0];
    if (!mandarin.has(gloss)) continue;
    if (!glossGroups.has(gloss)) glossGroups.set(gloss, []);
    glossGroups.get(gloss).push(i);
  }
  const chinese = [];
  for (const [gloss, group] of glossGroups) {
    group.sort((a, b) => counts[b] - counts[a] || a - b);
    group.forEach((i, variant) => chinese.push({i, variant, frequency: mandarin.get(gloss)}));
  }
  // Give distinct Mandarin lookup words a turn before additional translations.
  chinese.sort((a, b) => a.variant - b.variant || b.frequency - a.frequency || a.i - b.i);
  const selected = new Set();
  for (let rank = 0; selected.size < limit && rank < Math.max(attested.length, chinese.length); rank++) {
    for (const i of [attested[rank], chinese[rank]?.i]) {
      if (i !== undefined && selected.size < limit) selected.add(i);
    }
  }
  return [...selected].sort((a, b) => a - b);
}

function writeWordBatches({words, aliases, corpus, pack, classCounts, sourceFilters, compiled}) {
  // wordfreq 3.1.1 small_zh, Zipf × 100. Attribution and data license:
  // site/keyboard/licenses/mandarin-frequency.txt (also distributed with Pages).
  const table = fs.readFileSync(path.join(__dirname, '../keyboard/tools/data/mandarin.tsv'), 'utf8');
  const mandarin = new Map(table.trimEnd().split('\n').map(line => {
    const [, token, frequency] = line.split('\t');
    return [token, Number(frequency)];
  }));
  const positions = priorityPositions(words, corpus, mandarin, 3000);
  if (!positions.length || positions.length === words.length) return null;
  const selected = new Set(positions.map(i => words[i].id));
  const firstAliases = {}, restAliases = {};
  for (const [old, id] of Object.entries(aliases)) (selected.has(id) ? firstAliases : restAliases)[old] = id;
  function write(tier, rows, names, extra) {
    const payload = {...pack(rows, names, {web: true}), ...extra, tables: {}};
    // These read-only labels and filters repeat across thousands of words.
    // Store each distinct value once to reduce JSON parsing and allocation.
    for (const [i, key] of payload.keys.entries()) {
      if (!['sourceIds', 'dialects', 'positions', 'schemes', '_semantic', 'lexicalPrimaryVariety',
            '_loan', '_classReview', 'locations', 'source', 'dialect', 'location', 'pos'].includes(key)) continue;
      const ids = new Map(), table = [];
      payload.columns[i] = payload.columns[i].map(value => {
        const json = JSON.stringify(value);
        if (!ids.has(json)) {
          ids.set(json, table.length);
          table.push(value);
        }
        return ids.get(json);
      });
      payload.tables[key] = table;
    }
    const bytes = zlib.gzipSync(JSON.stringify(payload), {level: 9});
    const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const file = 'word-search-' + tier + '.' + hash;
    fs.writeFileSync(path.join(compiled, file + '.json.gz'), bytes);
    return {file, count: rows.length, bytes: bytes.length};
  }
  const first = write('first', positions.map(i => words[i]), firstAliases, {positions, classCounts, sourceFilters});
  const rest = write('rest', words.filter(w => !selected.has(w.id)), restAliases);
  const keep = new Set([first.file, rest.file].map(file => file + '.json.gz'));
  for (const file of fs.readdirSync(compiled)) {
    if (/^word-search-(first|rest)\.[0-9a-f]{16}\.json\.gz$/.test(file) && !keep.has(file)) fs.unlinkSync(path.join(compiled, file));
  }
  return {first, rest};
}

module.exports = {writeWordBatches, priorityPositions};

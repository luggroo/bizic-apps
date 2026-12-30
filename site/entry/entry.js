'use strict';

const requestedEntry = new URLSearchParams(location.search).get('id');
const validEntryId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id);
const entryVersion = document.querySelector('meta[name="prepared-data-version"]')?.content;
function entryResource(name) {
 return fetch('prepared/' + name + '.json.gz' + (entryVersion ? '?v=' + entryVersion : ''));
}

async function readSharedEntry(id) {
 if (!validEntryId(id)) throw Error('Invalid entry ID');
 let response = await entryResource('entries/' + id);
 if (response.status === 404) {
  let bucket = 0;
  for (const character of id) bucket = (bucket * 31 + character.charCodeAt(0)) % 64;
  const aliases = await preparedJSON(await entryResource('entry-aliases-' + bucket));
  id = aliases[id];
  if (!validEntryId(id)) throw Error('Unknown entry ID');
  response = await entryResource('entries/' + id);
 }
 const record = await preparedJSON(response);
 if (record.id !== id) throw Error('Mismatched entry ID');
 return record;
}

function renderSharedEntry() {
 const word = W?.[currentDetail];
 if (!word) return;
 $('#detail-spelling-control').innerHTML = spellingSelector(word);
 $('#detail-entry-actions').innerHTML = wordHeaderActions(word);
 $('#detail-body').innerHTML = wordDetail(word);
 document.body.dataset.documentTitle = notationHead(word) + ' · ' + (word.zh || word.en || '毕兹学堂').split(';')[0];
 window.TujiaUI.refresh();
}

async function openSharedEntry() {
 const body = $('#detail-body');
 $('#detail-label').textContent = '词汇条目';
 body.textContent = '正在载入条目…';
 body.setAttribute('aria-busy', 'true');
 try {
  const {_reader, ...word} = await readSharedEntry(requestedEntry);
  Object.assign(word, _reader.head, {_history: _reader.history ?? null});
  Object.assign(UI_TRANSLATIONS, word._translations);
  D = {words: _reader.links, sourceAliases: _reader.aliases};
  S = _reader.sources;
  W = Object.fromEntries([...D.words, word].map(item => [item.id, item]));
  C = {}; R = {};
  currentDetail = word.id;
  renderSharedEntry();
 } catch (error) {
  console.error('Shared entry could not be opened', error);
  body.innerHTML = '<p data-ui-english="This entry could not be loaded.">词条暂时无法读取。</p><button type="button">重试</button>';
  body.querySelector('button').onclick = openSharedEntry;
 } finally {
  body.setAttribute('aria-busy', 'false');
 }
}

openSharedEntry();

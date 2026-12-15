// Use the reviewed reader index (make data), including its merged IDs and spellings.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gunzipSync } = require('node:zlib');

function dictionary() {
  const index = path.resolve(__dirname, '../../build/data/prepared/core.json.gz');
  if (!fs.existsSync(index)) throw Error('请先在仓库根目录运行 make data');
  const data = JSON.parse(gunzipSync(fs.readFileSync(index)));
  const context = {
    S: Object.fromEntries(data.sources.map((source) => [source.id, source])),
    NOTATION_CONFIG: { profiles: [] },
  };
  // Same variety classifier as the reader. Only trusted repository JS runs here.
  const script = path.resolve(__dirname, '../../site/yubao.js');
  vm.runInNewContext(fs.readFileSync(script, 'utf8'), context, { filename: script });
  const byId = new Map(data.words.map((word) => [word.id, word]));
  return (requestedId, spelling) => {
    const aliases = data.wordAliases || {};
    const id = Object.hasOwn(aliases, requestedId) ? aliases[requestedId] : requestedId;
    const entry = byId.get(id);
    if (!entry) throw Error('找不到词条 ' + requestedId);
    if (context.wordVarietyInfo(entry).kind !== 'longshan') {
      throw Error('仅支持龙山福石词条 ' + requestedId);
    }
    const forms = [
      ...new Set(
        (entry._display?.ye || [])
          .filter((v) => !v.ambiguous && v.text && !/^-|-$/.test(v.text))
          .map((v) => v.text),
      ),
    ];
    if (!forms.length) throw Error('词条没有可独立朗读的叶氏拼音 ' + id);
    if (spelling == null && forms.length === 1) spelling = forms[0];
    if (!forms.includes(spelling)) throw Error('请用 --form 指定其中一种词形 ' + forms.join(' / '));
    return { requestedId, id, ye: spelling };
  };
}

module.exports = { dictionary };
if (require.main === module) {
  try {
    const [id, form] = process.argv.slice(2);
    console.log(JSON.stringify(dictionary()(id, form)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

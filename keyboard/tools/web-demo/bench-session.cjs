// Run once per staged bundle in a fresh Node process. Measure reverse lookup
// and marshalling for the same prefix stream, without editor or DOM work.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const [mode, file, repeats = '3'] = process.argv.slice(2);
if (!['legacy', 'session'].includes(mode) || !file || !/^[1-9]\d*$/.test(repeats))
  throw Error('Usage: node bench-session.cjs legacy|session engine-data.js [repeats]');
const read = file => fs.readFileSync(file, 'utf8');
const keys = read(path.join(__dirname, '../../rime/comparison-keys.txt')).trim().split(/\r?\n/);
const inputs = keys.flatMap(key => Array.from(key, (_, i) => key.slice(0, i + 1)));
const api = vm.runInThisContext(read(path.join(__dirname, 'ui/core-runtime.js')) + '\n' +
    read(path.join(__dirname, 'session.js')) + '\n;({openTujiaCore, createBizicSession})');
const start = performance.now();
vm.runInThisContext(read(file));
const experiment = mode === 'session';
const core = api.openTujiaCore(tujiaCoreData, experiment ? api.createBizicSession : undefined);
const session = experiment && core.openSession();
const open = performance.now() - start;
const reverse = experiment ? input => session.query(input, {intent:'reverse'}) :
  input => core.reverseChinese(input, 0, 1, '', false);
const first = performance.now();
reverse(inputs[0]);
const firstKey = performance.now() - first;
for (const input of inputs) reverse(input);
const samples = [];
let rows = 0;
const cpu = process.cpuUsage();
for (let i = 0; i < Number(repeats); i++) {
  for (const input of inputs) {
    const now = performance.now();
    rows += reverse(input).length;
    samples.push(performance.now() - now);
  }
}
const elapsed = process.cpuUsage(cpu);
samples.sort((a,b) => a - b);
const percentile = p => samples[Math.ceil(p * samples.length) - 1];
console.log(JSON.stringify({mode, node:process.version, wasmBytes:Buffer.byteLength(tujiaCoreData.wasm, 'base64'),
  openMs:open, firstKeyMs:firstKey, queries:samples.length, rows, p50Ms:percentile(.5),
  p95Ms:percentile(.95), p99Ms:percentile(.99), cpuMs:(elapsed.user+elapsed.system)/1000,
  peakProcessKiB:process.resourceUsage().maxRSS}));
if (session) session.close();

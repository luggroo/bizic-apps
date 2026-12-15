// Convert the released reader's grammar constants to data at build time.
const vm = require('node:vm');
const fs = require('node:fs');
const context = vm.createContext({window: {}, UI_TRANSLATIONS: {}});
vm.runInContext(fs.readFileSync(0, 'utf8'), context);
const values = vm.runInContext('[' + process.argv.slice(2).join(',') + ']', context);
if (values.some(value => value === null || typeof value !== 'object')) {
    throw new TypeError('Incompatible grammar data. Check the declared bindings before publishing.');
}
process.stdout.write(JSON.stringify(values));

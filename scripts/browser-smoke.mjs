import {build} from 'esbuild';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const result = await build({
  entryPoints:['scripts/browser-entry.ts'],bundle:true,platform:'browser',
  format:'iife',minify:true,keepNames:true,write:false,
});
const sandbox=vm.createContext({console,TextEncoder,TextDecoder,URL,performance,crypto});
// Fixture objects are JSON-compatible. Native browsers provide structuredClone;
// use an in-realm JSON clone here solely for the Node VM smoke test.
vm.runInContext('globalThis.structuredClone = value => JSON.parse(JSON.stringify(value));',sandbox);
vm.runInContext(result.outputFiles[0].text,sandbox);
assert.equal(sandbox.__battleSmoke,'PASS');
console.log('PASS: browser-targeted bundle, deterministic battle and snapshot restore');
console.log('Minified bytes:',result.outputFiles[0].contents.length);

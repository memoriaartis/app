// Temporary workaround. @shellui/cli 0.10.1 starts node_modules/.bin/tauri without a shell
// (spawn, shell: false), which cannot run on Windows (needs tauri.cmd through a shell).
// Patch the installed copy in CI until Shellui ships the fix. Fails loudly if the code changed.
import { readFileSync, writeFileSync } from 'node:fs';

const file = 'node_modules/@shellui/cli/src/utils/tauri.js';
let src = readFileSync(file, 'utf8');

const bin = "path.join(projectRoot, 'node_modules/.bin/tauri')";
const shell = 'shell: false,';
if (!src.includes(bin) || src.split(shell).length !== 3) {
  throw new Error(`${file} changed: drop this patch or update it.`);
}
src = src
  .replace(bin, `${bin} + (process.platform === 'win32' ? '.cmd' : '')`)
  .replaceAll(shell, "shell: process.platform === 'win32',");
writeFileSync(file, src);
console.log('Patched @shellui/cli for Windows (tauri.cmd through a shell).');

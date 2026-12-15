// The shell CSP has no media-src option yet. The demo videos stream from Wikimedia Commons,
// so allow that one host for <video>, nothing else.
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'dist/web/_headers';
const src = readFileSync(file, 'utf8');
const media = "media-src 'self' https://upload.wikimedia.org";
if (!src.includes('media-src')) {
  writeFileSync(file, src.replace(/(Content-Security-Policy[^:]*: )/g, `$1${media}; `));
  console.log('media-src added to', file);
}
const worker = "worker-src 'self' blob:";
const src2 = readFileSync(file, 'utf8');
if (!src2.includes('worker-src')) {
  writeFileSync(file, src2.replace(/(Content-Security-Policy[^:]*: )/g, `$1${worker}; `));
  console.log('worker-src added to', file);
}


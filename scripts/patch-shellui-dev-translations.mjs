import { readFileSync, writeFileSync } from 'node:fs';

// Chrome extensions can block requests containing "cookieConsent" in the URL.
// Inline these two translation files in the installed Shellui source for local dev.
const root = 'node_modules/@shellui/core/src/i18n';
const config = `${root}/config.ts`;
let source = readFileSync(config, 'utf8');
for (const language of ['en', 'fr']) {
  const name = `${language}CookieConsent`;
  const path = `./translations/${language}/cookieConsent.json`;
  const statement = `import ${name} from '${path}';`;
  if (source.includes(`const ${name} = `)) continue;
  if (!source.includes(statement)) throw new Error(`Unexpected Shellui translation import: ${name}`);
  const translation = JSON.parse(readFileSync(`${root}/${path}`, 'utf8'));
  source = source.replace(statement, `const ${name} = ${JSON.stringify(translation)};`);
}
writeFileSync(config, source);

const fs = require('fs');

for (const lang of ['en', 'tr', 'de']) {
  const f = `src/i18n/locales/${lang}.ts`;
  let content = fs.readFileSync(f, 'utf8');
  content = content.replace(/^[\s,]+$/gm, '');
  content = content.replace(/\n\s*\n/g, '\n');
  fs.writeFileSync(f, content);
}
console.log('Regex cleaned dicts');

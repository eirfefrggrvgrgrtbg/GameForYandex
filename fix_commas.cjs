const fs = require('fs');

for (const lang of ['en', 'tr', 'de']) {
  const f = `src/i18n/locales/${lang}.ts`;
  let code = fs.readFileSync(f, 'utf8');
  code = code.replace(/,,/g, ',');
  fs.writeFileSync(f, code);
}
console.log('Fixed double commas');

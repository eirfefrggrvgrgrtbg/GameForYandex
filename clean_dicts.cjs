const fs = require('fs');

for (const lang of ['en', 'tr', 'de']) {
  const f = `src/i18n/locales/${lang}.ts`;
  let lines = fs.readFileSync(f, 'utf8').split('\n');
  lines = lines.filter(line => {
    const t = line.trim();
    if (t === ',') return false;
    if (t && !t.startsWith("'") && !t.startsWith("}") && !t.startsWith("export")) return false;
    return true;
  });
  fs.writeFileSync(f, lines.join('\n'));
}
console.log('Cleaned dictionaries');

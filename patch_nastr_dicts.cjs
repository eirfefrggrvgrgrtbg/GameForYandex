const fs = require('fs');

const missing = {
  'Настр.': { en: 'Set.', de: 'Einst.', tr: 'Ayar.' }
};

for (const lang of ['en', 'de', 'tr']) {
  const f = `src/i18n/locales/${lang}.ts`;
  let code = fs.readFileSync(f, 'utf8');
  let newKeys = [];
  for (const [ruKey, trObj] of Object.entries(missing)) {
    if (!code.includes(`'${ruKey}':`)) {
       newKeys.push(`  '${ruKey.replace(/'/g, "\\'")}': '${trObj[lang].replace(/'/g, "\\'")}',`);
    } else {
        const rgx = new RegExp(`'${ruKey}':\\s*'.*?'`);
        code = code.replace(rgx, `'${ruKey}': '${trObj[lang]}'`);
    }
  }
  if (newKeys.length > 0) {
    code = code.replace(/\n\} as const;/, ',\n' + newKeys.join('\n') + '\n} as const;');
  }
  fs.writeFileSync(f, code);
}
console.log('Nastr updated!');

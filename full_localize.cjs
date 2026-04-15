const fs = require('fs');
const https = require('https');

const ruPath = 'src/i18n/locales/ru.ts';
const targets = [
  { lang: 'en', path: 'src/i18n/locales/en.ts' },
  { lang: 'de', path: 'src/i18n/locales/de.ts' },
  { lang: 'tr', path: 'src/i18n/locales/tr.ts' },
];

function parseDict(tsCode) {
  const dict = {};
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m;
  while ((m = re.exec(tsCode)) !== null) {
    const key = m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    const val = m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    dict[key] = val;
  }
  return dict;
}

function escapeTs(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

function hasCyrillic(value) {
  return /[А-Яа-яЁё]/.test(value);
}

function protectPlaceholders(text) {
  const placeholders = [];
  let out = text;
  out = out.replace(/\$\{[^}]+\}/g, (m) => {
    const token = `__PH_${placeholders.length}__`;
    placeholders.push(m);
    return token;
  });
  out = out.replace(/\{\w+\}/g, (m) => {
    const token = `__PH_${placeholders.length}__`;
    placeholders.push(m);
    return token;
  });
  return { out, placeholders };
}

function restorePlaceholders(text, placeholders) {
  let out = text;
  for (let i = 0; i < placeholders.length; i++) {
    out = out.replace(new RegExp(`__PH_${i}__`, 'g'), placeholders[i]);
  }
  return out;
}

function translateText(input, tl) {
  const { out, placeholders } = protectPlaceholders(input);
  const body = new URLSearchParams();
  body.append('q', out);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${tl}&dt=t`;

  return new Promise((resolve) => {
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }, (res) => {
      let raw = '';
      res.on('data', (c) => raw += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          const translated = (json[0] || []).map((part) => part[0] || '').join('').trim();
          resolve(restorePlaceholders(translated || input, placeholders));
        } catch {
          resolve(input);
        }
      });
    });

    req.on('error', () => resolve(input));
    req.write(body.toString());
    req.end();
  });
}

(async () => {
  const ruCode = fs.readFileSync(ruPath, 'utf8');
  const ruDict = parseDict(ruCode);
  const ruKeys = Object.keys(ruDict);
  console.log(`RU keys: ${ruKeys.length}`);

  for (const target of targets) {
    const code = fs.readFileSync(target.path, 'utf8');
    const curr = parseDict(code);
    const updated = { ...curr };

    const needs = [];
    for (const key of ruKeys) {
      const currVal = curr[key];
      if (!currVal) {
        needs.push(key);
        continue;
      }
      // Re-translate placeholders left in Russian or obvious mixed text.
      if (currVal === key && hasCyrillic(currVal)) {
        needs.push(key);
      }
    }

    console.log(`${target.lang}: to translate ${needs.length}`);
    for (let i = 0; i < needs.length; i++) {
      const key = needs[i];
      const translated = await translateText(key, target.lang);
      updated[key] = translated;
      if ((i + 1) % 50 === 0 || i === needs.length - 1) {
        console.log(`${target.lang}: ${i + 1}/${needs.length}`);
      }
    }

    // Keep keys order from RU first, then extra target-only keys.
    const orderedKeys = [...ruKeys, ...Object.keys(updated).filter((k) => !ruDict[k])];
    const unique = Array.from(new Set(orderedKeys));

    const lines = unique.map((key) => `  '${escapeTs(key)}': '${escapeTs(updated[key] ?? key)}',`);
    const outCode = `export const ${target.lang} = {\n${lines.join('\n')}\n} as const;\n`;
    fs.writeFileSync(target.path, outCode);
    console.log(`${target.lang}: written ${target.path}`);
  }
})();

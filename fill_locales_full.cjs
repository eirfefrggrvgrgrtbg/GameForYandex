const fs = require('fs');
const path = require('path');
const https = require('https');

const srcRoot = 'src';
const localeFiles = {
  en: 'src/i18n/locales/en.ts',
  de: 'src/i18n/locales/de.ts',
  tr: 'src/i18n/locales/tr.ts',
};

function walk(dir, out = []) {
  for (const item of fs.readdirSync(dir)) {
    const p = path.join(dir, item);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

function parseDict(code) {
  const dict = {};
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m;
  while ((m = re.exec(code)) !== null) {
    const key = m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    const val = m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    dict[key] = val;
  }
  return dict;
}

function writeDict(filePath, exportName, dict, preferredOrder) {
  const keySet = new Set([...preferredOrder, ...Object.keys(dict)]);
  const keys = [...keySet];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
  const lines = keys.map((k) => `  '${esc(k)}': '${esc(dict[k] ?? k)}',`);
  const out = `export const ${exportName} = {\n${lines.join('\n')}\n} as const;\n`;
  fs.writeFileSync(filePath, out);
}

function extractCyrillicStringsFromCode() {
  const files = walk(srcRoot).filter((f) => !f.includes(path.join('i18n', 'locales')));
  const out = new Set();
  const strRe = /(['"`])((?:\\\1|(?:(?!\1)).)*[А-Яа-яЁё](?:\\\1|(?:(?!\1)).)*)\1/gus;

  for (const f of files) {
    const code = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = strRe.exec(code)) !== null) {
      const raw = m[2]
        .replace(/\\n/g, '\n')
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"')
        .replace(/\\`/g, '`')
        .trim();

      if (!raw) continue;
      if (raw.length < 2) continue;
      if (/^\/\//.test(raw) || /^\*/.test(raw)) continue;
      out.add(raw);
    }
  }

  return [...out];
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

function translateText(text, tl) {
  const { out, placeholders } = protectPlaceholders(text);
  const body = new URLSearchParams();
  body.append('q', out);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${tl}&dt=t`;

  return new Promise((resolve) => {
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          const translated = (json[0] || []).map((part) => part[0] || '').join('').trim();
          resolve(restorePlaceholders(translated || text, placeholders));
        } catch {
          resolve(text);
        }
      });
    });
    req.on('error', () => resolve(text));
    req.write(body.toString());
    req.end();
  });
}

(async () => {
  const locale = {};
  const order = {};
  for (const [lang, fp] of Object.entries(localeFiles)) {
    const code = fs.readFileSync(fp, 'utf8');
    locale[lang] = parseDict(code);
    order[lang] = Object.keys(locale[lang]);
  }

  const codeStrings = extractCyrillicStringsFromCode();
  console.log('Cyrillic strings found in code:', codeStrings.length);

  for (const lang of ['en', 'de', 'tr']) {
    const dict = locale[lang];
    const missing = codeStrings.filter((s) => dict[s] === undefined);
    const placeholders = codeStrings.filter((s) => dict[s] === s && /[А-Яа-яЁё]/.test(s));

    const todo = [...new Set([...missing, ...placeholders])];
    console.log(`${lang}: missing=${missing.length}, placeholders=${placeholders.length}, to-translate=${todo.length}`);

    for (let i = 0; i < todo.length; i++) {
      const key = todo[i];
      dict[key] = await translateText(key, lang);
      if ((i + 1) % 50 === 0 || i === todo.length - 1) {
        console.log(`${lang}: ${i + 1}/${todo.length}`);
      }
    }

    writeDict(localeFiles[lang], lang, dict, order[lang]);
  }

  // report remaining placeholders
  for (const lang of ['en', 'de', 'tr']) {
    const code = fs.readFileSync(localeFiles[lang], 'utf8');
    const dict = parseDict(code);
    const sameRu = Object.entries(dict).filter(([k,v]) => k === v && /[А-Яа-яЁё]/.test(k)).length;
    console.log(`${lang}: same-ru-after=${sameRu}`);
  }
})();

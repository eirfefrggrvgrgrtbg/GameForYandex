const fs = require('fs');
const https = require('https');

const targets = [
  { lang: 'en', file: 'src/i18n/locales/en.ts' },
  { lang: 'de', file: 'src/i18n/locales/de.ts' },
  { lang: 'tr', file: 'src/i18n/locales/tr.ts' },
];

function parseDict(code) {
  const dict = {};
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m;
  while ((m = re.exec(code)) !== null) {
    const k = m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    const v = m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    dict[k] = v;
  }
  return dict;
}

function writeDict(file, exportName, dict, order) {
  const keys = [...new Set([...order, ...Object.keys(dict)])];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
  const lines = keys.map((k) => `  '${esc(k)}': '${esc(dict[k] ?? k)}',`);
  fs.writeFileSync(file, `export const ${exportName} = {\n${lines.join('\n')}\n} as const;\n`);
}

function protectPlaceholders(input) {
  const placeholders = [];
  let out = input;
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

function restorePlaceholders(input, placeholders) {
  let out = input;
  for (let i = 0; i < placeholders.length; i++) {
    out = out.replace(new RegExp(`__PH_${i}__`, 'g'), placeholders[i]);
  }
  return out;
}

function translate(text, lang) {
  const { out, placeholders } = protectPlaceholders(text);
  const body = new URLSearchParams();
  body.append('q', out);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${lang}&dt=t`;

  return new Promise((resolve) => {
    const req = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, (res) => {
      let raw = '';
      res.on('data', (c) => raw += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          const translated = (json[0] || []).map((p) => p[0] || '').join('').trim();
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
  const forcedMissing = [
    'Нужно $${item.price}.',
    'Успешный тур! Билеты распроданы, фанаты счастливы. +${fansGain} фанатов, +$${moneyGain}.',
    'Поднять готовность к срезам и выпускным экзаменам.',
    'Пропустить фазу, снять стресс и выгорание',
  ];

  for (const t of targets) {
    const code = fs.readFileSync(t.file, 'utf8');
    const dict = parseDict(code);
    const order = Object.keys(dict);

    const todo = [];
    for (const [k, v] of Object.entries(dict)) {
      if (k === v && /[А-Яа-яЁё]/.test(k)) todo.push(k);
    }

    for (const key of forcedMissing) {
      if (dict[key] === undefined || (dict[key] === key && /[А-Яа-яЁё]/.test(key))) {
        todo.push(key);
      }
    }

    const uniqueTodo = [...new Set(todo)];
    console.log(`${t.lang}: translating ${uniqueTodo.length}`);

    for (let i = 0; i < uniqueTodo.length; i++) {
      const key = uniqueTodo[i];
      dict[key] = await translate(key, t.lang);
      if ((i + 1) % 40 === 0 || i === uniqueTodo.length - 1) {
        console.log(`${t.lang}: ${i + 1}/${uniqueTodo.length}`);
      }
    }

    writeDict(t.file, t.lang, dict, order);
  }
})();

const fs = require('fs');
const https = require('https');

const localeFiles = {
  en: 'src/i18n/locales/en.ts',
  de: 'src/i18n/locales/de.ts',
  tr: 'src/i18n/locales/tr.ts',
};

function parseDict(file) {
  const code = fs.readFileSync(file, 'utf8');
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m;
  const dict = {};
  while ((m = re.exec(code)) !== null) {
    dict[m[1].replace(/\\'/g, "'")] = m[2].replace(/\\'/g, "'");
  }
  return dict;
}

function writeDict(file, name, dict, order) {
  const keys = [...new Set([...order, ...Object.keys(dict)])];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
  const out = `export const ${name} = {\n${keys.map((k) => `  '${esc(k)}': '${esc(dict[k] ?? k)}',`).join('\n')}\n} as const;\n`;
  fs.writeFileSync(file, out);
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

function translateOnce(text, lang) {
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

async function translateWithRetry(text, lang, tries = 3) {
  let out = text;
  for (let i = 0; i < tries; i++) {
    out = await translateOnce(text, lang);
    const unchangedRu = out === text && /[А-Яа-яЁё]/.test(text);
    if (!unchangedRu) return out;
    await new Promise((r) => setTimeout(r, 200 + i * 300));
  }
  return out;
}

(async () => {
  const en = parseDict(localeFiles.en);
  const de = parseDict(localeFiles.de);
  const tr = parseDict(localeFiles.tr);

  const deOrder = Object.keys(de);
  const trOrder = Object.keys(tr);
  const enOrder = Object.keys(en);

  // Fix de placeholders still equal to Russian key.
  const deSame = Object.keys(de).filter((k) => de[k] === k && /[А-Яа-яЁё]/.test(k));
  console.log('de same before:', deSame.length);
  for (let i = 0; i < deSame.length; i++) {
    const k = deSame[i];
    let t = await translateWithRetry(k, 'de', 4);
    if (t === k && en[k] && en[k] !== k) {
      // fallback: translate from English phrase if RU->DE failed
      const fromEn = await new Promise((resolve) => {
        const body = new URLSearchParams();
        body.append('q', en[k]);
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=de&dt=t';
        const req = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, (res) => {
          let raw = '';
          res.on('data', (c) => raw += c);
          res.on('end', () => {
            try {
              const json = JSON.parse(raw);
              resolve((json[0] || []).map((p) => p[0] || '').join('').trim() || k);
            } catch { resolve(k); }
          });
        });
        req.on('error', () => resolve(k));
        req.write(body.toString());
        req.end();
      });
      t = String(fromEn || k);
    }
    de[k] = t;
    if ((i + 1) % 25 === 0 || i === deSame.length - 1) console.log(`de: ${i + 1}/${deSame.length}`);
  }

  const missingEverywhere = [
    'Выбери площадку\n(Дешёвая / Средняя / Дорогая)',
    'Задание выполнено!\nЗаберите награду.',
    'Нужно $${item.price}.',
    'Успешный тур! Билеты распроданы, фанаты счастливы. +${fansGain} фанатов, +$${moneyGain}.',
    'Поднять готовность к срезам и выпускным экзаменам.',
    'Пропустить фазу, снять стресс и выгорание',
  ];

  for (const key of missingEverywhere) {
    if (!en[key] || (en[key] === key && /[А-Яа-яЁё]/.test(key))) en[key] = await translateWithRetry(key, 'en', 3);
    if (!de[key] || (de[key] === key && /[А-Яа-яЁё]/.test(key))) de[key] = await translateWithRetry(key, 'de', 3);
    if (!tr[key] || (tr[key] === key && /[А-Яа-яЁё]/.test(key))) tr[key] = await translateWithRetry(key, 'tr', 3);
  }

  writeDict(localeFiles.en, 'en', en, enOrder);
  writeDict(localeFiles.de, 'de', de, deOrder);
  writeDict(localeFiles.tr, 'tr', tr, trOrder);
  console.log('Locale repair written');
})();

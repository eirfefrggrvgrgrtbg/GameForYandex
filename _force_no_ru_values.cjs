const fs = require('fs');
const https = require('https');

const files = { en: 'src/i18n/locales/en.ts', de: 'src/i18n/locales/de.ts', tr: 'src/i18n/locales/tr.ts' };

function parse(file) {
  const code = fs.readFileSync(file, 'utf8');
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  const d = {};
  let m;
  while ((m = re.exec(code)) !== null) d[m[1].replace(/\\'/g, "'")] = m[2].replace(/\\'/g, "'");
  return d;
}

function write(file, name, dict, order) {
  const keys = [...new Set([...order, ...Object.keys(dict)])];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
  fs.writeFileSync(file, `export const ${name} = {\n${keys.map(k => `  '${esc(k)}': '${esc(dict[k] ?? k)}',`).join('\n')}\n} as const;\n`);
}

function hasRu(s) { return /[А-Яа-яЁё]/.test(s); }
function protectPlaceholders(input) {
  const placeholders=[]; let out=input;
  out = out.replace(/\$\{[^}]+\}/g, m => { const t=`__PH_${placeholders.length}__`; placeholders.push(m); return t; });
  out = out.replace(/\{\w+\}/g, m => { const t=`__PH_${placeholders.length}__`; placeholders.push(m); return t; });
  return { out, placeholders };
}
function restorePlaceholders(input, placeholders) {
  let out = input;
  for (let i = 0; i < placeholders.length; i++) out = out.replace(new RegExp(`__PH_${i}__`, 'g'), placeholders[i]);
  return out;
}

function requestTranslate(text, sl, tl) {
  const { out, placeholders } = protectPlaceholders(text);
  const body = new URLSearchParams(); body.append('q', out);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t`;
  return new Promise((resolve) => {
    const req = https.request(url, { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'} }, (res) => {
      let raw=''; res.on('data', c => raw += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          const translated = (json[0] || []).map(p => p[0] || '').join('').trim();
          resolve(restorePlaceholders(translated || text, placeholders));
        } catch { resolve(text); }
      });
    });
    req.on('error', () => resolve(text));
    req.write(body.toString()); req.end();
  });
}

async function translateBest(key, targetLang, enValue) {
  // 1) RU -> target
  let out = key;
  for (let i = 0; i < 3; i++) {
    out = await requestTranslate(key, 'ru', targetLang);
    if (!hasRu(out) || !hasRu(key)) break;
  }
  if (!hasRu(out)) return out;

  // 2) EN fallback -> target
  if (enValue && !hasRu(enValue)) {
    for (let i = 0; i < 3; i++) {
      out = await requestTranslate(enValue, 'en', targetLang);
      if (!hasRu(out)) return out;
    }
    // at least use English text instead of Russian
    return enValue;
  }

  // 3) final fallback (keep last)
  return out;
}

(async () => {
  const en = parse(files.en), de = parse(files.de), tr = parse(files.tr);
  const enOrder = Object.keys(en), deOrder = Object.keys(de), trOrder = Object.keys(tr);

  // Fix English first (no Russian allowed)
  const enSame = Object.keys(en).filter(k => en[k] === k && hasRu(k));
  console.log('en same before', enSame.length);
  for (let i = 0; i < enSame.length; i++) {
    const k = enSame[i];
    en[k] = await translateBest(k, 'en');
  }

  // Fix German/Turkish remaining Russian values
  const deSame = Object.keys(de).filter(k => de[k] === k && hasRu(k));
  const trSame = Object.keys(tr).filter(k => tr[k] === k && hasRu(k));
  console.log('de same before', deSame.length);
  console.log('tr same before', trSame.length);

  for (let i = 0; i < deSame.length; i++) {
    const k = deSame[i];
    de[k] = await translateBest(k, 'de', en[k]);
    if ((i + 1) % 25 === 0 || i === deSame.length - 1) console.log(`de ${i + 1}/${deSame.length}`);
  }

  for (let i = 0; i < trSame.length; i++) {
    const k = trSame[i];
    tr[k] = await translateBest(k, 'tr', en[k]);
    if ((i + 1) % 25 === 0 || i === trSame.length - 1) console.log(`tr ${i + 1}/${trSame.length}`);
  }

  write(files.en, 'en', en, enOrder);
  write(files.de, 'de', de, deOrder);
  write(files.tr, 'tr', tr, trOrder);
  console.log('written');
})();

const fs = require('fs');
const https = require('https');

const filePath = 'src/i18n/locales/de.ts';
let content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

const lineRegex = /^\s*'([^']*)':\s*'([^']*)',\s*$/;
const targets = [];

for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(lineRegex);
  if (!m) continue;
  const key = m[1];
  const value = m[2];
  if (key === value && /[А-Яа-яЁё]/.test(key)) {
    targets.push({ i, key });
  }
}

function translate(text, tl = 'de') {
  const body = new URLSearchParams();
  body.append('q', text);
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
          const out = (json[0] || []).map(p => p[0] || '').join('').trim();
          resolve(out || text);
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
  console.log(`Need to translate: ${targets.length}`);
  let changed = 0;
  for (let idx = 0; idx < targets.length; idx++) {
    const { i, key } = targets[idx];
    const translated = await translate(key, 'de');
    const safe = translated.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    lines[i] = lines[i].replace(/':\s*'[^']*',\s*$/, `': '${safe}',`);
    changed++;
    if ((idx + 1) % 50 === 0) {
      console.log(`Progress: ${idx + 1}/${targets.length}`);
    }
  }

  fs.writeFileSync(filePath, lines.join('\n'));
  console.log(`Updated lines: ${changed}`);
})();

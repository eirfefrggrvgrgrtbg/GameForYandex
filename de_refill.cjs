const fs = require('fs');
const https = require('https');

const filePath = 'src/i18n/locales/de.ts';
const lines = fs.readFileSync(filePath, 'utf8').split('\n');
const lineRegex = /^\s*'([^']*)':\s*'([^']*)',\s*$/;
const targets = [];

for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(lineRegex);
  if (!m) continue;
  const key = m[1];
  const value = m[2];
  if (key === value && /[А-Яа-яЁё]/.test(key)) {
    targets.push({ index: i, key });
  }
}

function translate(text) {
  const body = new URLSearchParams();
  body.append('q', text);
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=de&dt=t';

  return new Promise((resolve) => {
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(raw);
          const translated = (json[0] || []).map(chunk => chunk[0] || '').join('').trim();
          resolve(translated || text);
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
  console.log('Targets:', targets.length);
  for (let i = 0; i < targets.length; i++) {
    const { index, key } = targets[i];
    const translated = await translate(key);
    const safe = translated.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    lines[index] = lines[index].replace(/':\s*'[^']*',\s*$/, `': '${safe}',`);
    if ((i + 1) % 25 === 0 || i === targets.length - 1) {
      console.log(`Done ${i + 1}/${targets.length}`);
    }
  }
  fs.writeFileSync(filePath, lines.join('\n'));
  console.log('Written de.ts');
})();

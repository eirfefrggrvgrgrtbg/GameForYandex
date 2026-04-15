const https = require('https');
const fs = require('fs');

const missing = JSON.parse(fs.readFileSync('missing_to_translate.json', 'utf8'));

async function translate(texts, targetLang) {
  const delimiter = "\n|\n";
  const bodyData = new URLSearchParams();
  bodyData.append('q', texts.join(delimiter));

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${targetLang}&dt=t`;

  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }, res => {
      let body = "";
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          let fullText = json[0].map(x => x[0]).join('');
          const result = fullText.split('|').map(s => s.trim());
          if (result.length !== texts.length) {
            resolve(null); // fallback if split loses elements
          } else {
            resolve(result);
          }
        } catch (e) { resolve(null); }
      });
    });
    req.on('error', e => resolve(null));
    req.write(bodyData.toString());
    req.end();
  });
}

function normalizeKey(str) {
  return str.replace(/\s+/g, ' ').trim();
}

async function main() {
  const langs = ['en', 'tr', 'de'];
  for (const lang of langs) {
    let dict = {};
    const dictPath = `src/i18n/locales/${lang}.ts`;
    if (fs.existsSync(dictPath)) {
      const content = fs.readFileSync(dictPath, 'utf8');
      const matches = content.match(/'([^']+)':\s*'([^']+)'/g);
      if (matches) {
          matches.forEach(m => {
            const parts = m.split(':');
            let k = parts[0].trim().slice(1,-1);
            let v = parts.slice(1).join(':').trim().slice(1,-1);
            dict[k] = v;
          });
      }
    }

    const toProcess = missing.filter(text => !dict[normalizeKey(text)]);
    console.log(`Lang ${lang}: ${toProcess.length} strings to translate`);

    const chunkSize = 20;
    for (let i = 0; i < Math.min(toProcess.length, 100); i += chunkSize) {
      const chunk = toProcess.slice(i, i + chunkSize);
      const res = await translate(chunk, lang);
      if (res) {
        chunk.forEach((t, j) => { dict[normalizeKey(t)] = res[j]; });
      } else {
        console.log(`Failed chunk ${i}`);
      }
      await new Promise(r => setTimeout(r, 200));
    }
    
    // Save minimal representation format that I can inspect
    console.log(`Done translating partial for ${lang} (test)`);
  }
}
main();

const https = require('https');
const fs = require('fs');
const glob = require('path');

// Re-extract from actual patched files
const files = [];
function readDir(dir) {
  fs.readdirSync(dir).forEach(file => {
    let f = glob.join(dir, file);
    if (fs.statSync(f).isDirectory()) readDir(f);
    else if (f.endsWith('.ts')) files.push(f);
  });
}
readDir('./src');

let missingStrings = new Set();
files.forEach(f => {
  if (f.includes('locales')) return;
  const content = fs.readFileSync(f, 'utf8');
  const regex = /I18n\.t\((['"`])([^'"\`]+?)\1\)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
      if (/[А-Яа-яЁё]/.test(match[2])) {
          missingStrings.add(match[2]);
      }
  }
});
const missing = Array.from(missingStrings);
console.log('Total strings to check:', missing.length);

async function translateChunk(texts, targetLang) {
  const bodyData = new URLSearchParams();
  bodyData.append('q', texts.join("\n\n"));
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${targetLang}&dt=t`;

  return new Promise((resolve) => {
    const req = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, res => {
      let body = "";
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          const fullText = json[0].map(x => typeof x[0] === 'string' ? x[0] : '').join('');
          const result = fullText.split(/\n\n+/).map(s => s.trim());
          resolve(result.length === texts.length ? result : null);
        } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.write(bodyData.toString());
    req.end();
  });
}

function escapeString(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

async function processTranslations() {
  const langs = ['en', 'tr', 'de'];
  for (const lang of langs) {
    const dictPath = `src/i18n/locales/${lang}.ts`;
    let dictCode = fs.readFileSync(dictPath, 'utf8');
    
    // Convert current dictCode to an object roughly... or just append keys if missing
    let currentDict = {};
    const matches = dictCode.match(/'([^']+)':/g) || [];
    matches.forEach(m => currentDict[m.slice(1, -2)] = true);

    const toProcess = missing.filter(text => !currentDict[text]);
    console.log(`Lang ${lang}: Translating ${toProcess.length} unknown strings...`);

    let newKeys = [];
    for (let i = 0; i < toProcess.length; i += 20) {
      const chunk = toProcess.slice(i, i + 20);
      const res = await translateChunk(chunk, lang);
      if (res) {
        chunk.forEach((t, j) => newKeys.push(`  '${escapeString(t)}': '${escapeString(res[j] || t)}',`));
      } else {
        // fallback to original if chunk failed heavily
        chunk.forEach(t => newKeys.push(`  '${escapeString(t)}': '${escapeString(t)}',`));
        console.log('Chunk missed structure, using fallback');
      }
      await new Promise(r => setTimeout(r, 300));
    }
    
    if (newKeys.length > 0) {
        const replaceMatch = /\n\} as const;/;
        dictCode = dictCode.replace(replaceMatch, ',\n' + newKeys.join('\n') + '\n} as const;');
        fs.writeFileSync(dictPath, dictCode);
    }
  }
}
processTranslations().then(() => console.log('Done translating'));

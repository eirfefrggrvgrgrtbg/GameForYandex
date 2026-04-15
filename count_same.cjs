const fs = require('fs');
for (const lang of ['en','de','tr']) {
  const p = `src/i18n/locales/${lang}.ts`;
  const code = fs.readFileSync(p,'utf8');
  const re = /^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m; let total=0; let same=0;
  while((m=re.exec(code))!==null){
    total++;
    const k=m[1].replace(/\\'/g,"'");
    const v=m[2].replace(/\\'/g,"'");
    if(k===v && /[А-Яа-яЁё]/.test(k)) same++;
  }
  console.log(lang, 'total', total, 'same-ru', same);
}

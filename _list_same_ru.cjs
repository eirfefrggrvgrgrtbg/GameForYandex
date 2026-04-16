const fs=require('fs');
for(const lang of ['en','de','tr']){
  const code=fs.readFileSync(`src/i18n/locales/${lang}.ts`,'utf8');
  const re=/^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m; const same=[];
  while((m=re.exec(code))!==null){
    const k=m[1].replace(/\\'/g,"'");
    const v=m[2].replace(/\\'/g,"'");
    if(k===v && /[А-Яа-яЁё]/.test(k)) same.push(k);
  }
  console.log(`\n${lang} same (${same.length})`);
  console.log(same.slice(0,20).join('\n'));
}

const fs=require('fs');
for(const lang of ['en','de','tr']){
  const code=fs.readFileSync(`src/i18n/locales/${lang}.ts`,'utf8');
  const re=/^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m,total=0,sameRu=0;
  while((m=re.exec(code))!==null){
    total++;
    const k=m[1].replace(/\\'/g,"'");
    const v=m[2].replace(/\\'/g,"'");
    if(k===v && /[А-Яа-яЁё]/.test(k)) sameRu++;
  }
  console.log(`${lang}: total=${total} sameRu=${sameRu}`);
}

const fs=require('fs');
const path=require('path');
function parse(file){
  const code=fs.readFileSync(file,'utf8');
  const re=/^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m; const d={};
  while((m=re.exec(code))!==null){d[m[1].replace(/\\'/g,"'")] = m[2].replace(/\\'/g,"'");}
  return d;
}
const en=parse('src/i18n/locales/en.ts');
for(const lang of ['de','tr']){
  const d=parse(`src/i18n/locales/${lang}.ts`);
  const same=[];
  for(const [k,v] of Object.entries(d)) if(k===v && /[А-Яа-яЁё]/.test(k)) same.push(k);
  console.log(`\n${lang} sameRu=${same.length}`);
  console.log(same.slice(0,40).join('\n'));
}

function walk(dir,out=[]){for(const n of fs.readdirSync(dir)){const p=path.join(dir,n);const st=fs.statSync(p);if(st.isDirectory()) walk(p,out); else if(p.endsWith('.ts')) out.push(p);} return out;}
const files=walk('src').filter(f=>!f.includes(path.join('i18n','locales')));
const keys=new Set();
for(const f of files){
  const c=fs.readFileSync(f,'utf8');
  const re=/I18n\.t\((['"`])((?:\\\1|(?:(?!\1)).)*)\1\)/gms;
  let m; while((m=re.exec(c))!==null) keys.add(m[2].replace(/\\'/g,"'"));
}
for(const lang of ['en','de','tr']){
  const d=parse(`src/i18n/locales/${lang}.ts`);
  const miss=[]; for(const k of keys){if(d[k]===undefined) miss.push(k);} 
  console.log(`\n${lang} missing=${miss.length}`); console.log(miss.join('\n'));
}

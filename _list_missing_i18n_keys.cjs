const fs=require('fs');
const path=require('path');
function walk(dir,out=[]){for(const n of fs.readdirSync(dir)){const p=path.join(dir,n);const st=fs.statSync(p);if(st.isDirectory()) walk(p,out); else if(p.endsWith('.ts')) out.push(p);} return out;}
function parseDict(file){
  const code=fs.readFileSync(file,'utf8');
  const re=/^\s*'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)',\s*$/gm;
  let m; const d={};
  while((m=re.exec(code))!==null){d[m[1].replace(/\\'/g,"'")] = m[2].replace(/\\'/g,"'");}
  return d;
}
const files=walk('src').filter(f=>!f.includes(path.join('i18n','locales')));
const keys=new Set();
for(const f of files){
  const c=fs.readFileSync(f,'utf8');
  const re=/I18n\.t\((['"`])((?:\\\1|(?:(?!\1)).)*)\1\)/gms;
  let m; while((m=re.exec(c))!==null){keys.add(m[2].replace(/\\'/g,"'"));}
}
for(const lang of ['en','de','tr']){
  const d=parseDict(`src/i18n/locales/${lang}.ts`);
  const miss=[];
  for(const k of keys){ if(d[k]===undefined) miss.push(k); }
  console.log(`\n${lang} missing (${miss.length}):`);
  miss.forEach(x=>console.log(x));
}

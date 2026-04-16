const fs=require('fs');
const path=require('path');
function walk(dir,out=[]){for(const n of fs.readdirSync(dir)){const p=path.join(dir,n);const st=fs.statSync(p);if(st.isDirectory()) walk(p,out); else if(p.endsWith('.ts')) out.push(p);} return out;}
const files=walk('src').filter(f=>!f.includes(path.join('i18n','locales')));
const set=new Set();
for(const f of files){
  const c=fs.readFileSync(f,'utf8');
  const re=/I18n\.t\((['"`])((?:\\\1|(?:(?!\1)).)*)\1\)/gms;
  let m; while((m=re.exec(c))!==null){ if(/[А-Яа-яЁё]/.test(m[2])) set.add(m[2].replace(/\\'/g,"'")); }
}
console.log('ru keys used in I18n.t:',set.size);

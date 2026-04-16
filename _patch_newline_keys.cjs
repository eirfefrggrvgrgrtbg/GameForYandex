const fs=require('fs');
const patches={
  en:{
    "Выбери площадку\\n(Дешёвая / Средняя / Дорогая)":"Choose a venue\\n(Cheap / Medium / Expensive)",
    "Задание выполнено!\\nЗаберите награду.":"Quest completed!\\nClaim your reward."
  },
  de:{
    "Выбери площадку\\n(Дешёвая / Средняя / Дорогая)":"Wähle einen Veranstaltungsort\\n(Günstig / Mittel / Teuer)",
    "Задание выполнено!\\nЗаберите награду.":"Aufgabe abgeschlossen!\\nBelohnung abholen."
  },
  tr:{
    "Выбери площадку\\n(Дешёвая / Средняя / Дорогая)":"Mekan seç\\n(Ucuz / Orta / Pahalı)",
    "Задание выполнено!\\nЗаберите награду.":"Görev tamamlandı!\\nÖdülünü al."
  }
};
for(const lang of ['en','de','tr']){
  const f=`src/i18n/locales/${lang}.ts`;
  let code=fs.readFileSync(f,'utf8');
  for(const [k,v] of Object.entries(patches[lang])){
    const esc=(s)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const rgx=new RegExp(`'${esc(k)}':\\s*'((?:\\\\'|[^'])*)',`);
    code=code.replace(rgx, `'${k}': '${v.replace(/'/g,"\\'")}',`);
  }
  fs.writeFileSync(f,code);
}
console.log('patched newline keys');

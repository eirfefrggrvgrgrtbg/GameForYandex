const fs = require('fs');

const missing = {
  'Долг': { en: 'Debt', de: 'Schulden', tr: 'Borç' },
  'Деньги:': { en: 'Money:', de: 'Geld:', tr: 'Para:' },
  'Деньги': { en: 'Money', de: 'Geld', tr: 'Para' },
  'Энергия:': { en: 'Energy:', de: 'Energie:', tr: 'Enerji:' },
  'Учёба:': { en: 'Study:', de: 'Studium:', tr: 'Çalışma:' },
  'Контр.:': { en: 'Control:', de: 'Kontrolle:', tr: 'Kontrol:' },
  'финал': { en: 'final', de: 'finale', tr: 'final' },
  'сегодня': { en: 'today', de: 'heute', tr: 'bugün' },
  'д': { en: 'd', de: 'T', tr: 'g' },
  'Выпуск: ✔': { en: 'Graduation: ✔', de: 'Abschluss: ✔', tr: 'Mezuniyet: ✔' },
  'Школа: окончена': { en: 'School: finished', de: 'Schule: beendet', tr: 'Okul: bitti' },
  'ВЫГОРАНИЕ': { en: 'BURNOUT', de: 'BURNOUT', tr: 'TÜKENMİŞLİK' },
  'Настр.:': { en: 'Mood:', de: 'Stimm.:', tr: 'Ruh hali:' },
  'Стресс:': { en: 'Stress:', de: 'Stress:', tr: 'Stres:' },
  'Фанаты:': { en: 'Fans:', de: 'Fans:', tr: 'Hayranlar:' },
  'Популярность:': { en: 'Pop.:', de: 'Beliebtheit:', tr: 'Popülerlik:' },
  'ДЕНЬ': { en: 'DAY', de: 'TAG', tr: 'GÜN' },
  'Д': { en: 'D', de: 'T', tr: 'G' },
  'Начало пути': { en: 'The Beginning', de: 'Der Anfang', tr: 'Başlangıç' },
  'Съемная квартира': { en: 'Rented Apartment', de: 'Mietwohnung', tr: 'Kiralık Daire' },
  'Проблемы семьи': { en: 'Family Problems', de: 'Familienprobleme', tr: 'Aile Sorunları' },
  'Кабальный контракт': { en: 'Servitude Contract', de: 'Knechtvertrag', tr: 'Esaret Sözleşmesi' },
  'Вершина Мира': { en: 'Top of the World', de: 'Spitze der Welt', tr: 'Dünyanın Zirvesi' },
  'Оплати жильё': { en: 'Pay for rent', de: 'Miete bezahlen', tr: 'Kira öde' },
  'иначе запись треков заблокирована.': { en: 'otherwise track recording is blocked.', de: 'sonst ist die Aufnahme von Tracks blockiert.', tr: 'aksi takdirde şarkı kaydı engellenir.' }
};

for (const lang of ['en', 'de', 'tr']) {
  const f = `src/i18n/locales/${lang}.ts`;
  let code = fs.readFileSync(f, 'utf8');
  let newKeys = [];
  for (const [ruKey, trObj] of Object.entries(missing)) {
    if (!code.includes(`'${ruKey}':`)) {
       newKeys.push(`  '${ruKey.replace(/'/g, "\\'")}': '${trObj[lang].replace(/'/g, "\\'")}',`);
    }
  }
  if (newKeys.length > 0) {
    code = code.replace(/\n\} as const;/, ',\n' + newKeys.join('\n') + '\n} as const;');
    fs.writeFileSync(f, code);
  }
}
console.log('HUD strings added to dicts!');

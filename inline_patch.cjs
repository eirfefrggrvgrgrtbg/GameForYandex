const fs = require('fs');
const glob = require('path');
const tsFiles = [];

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = glob.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      tsFiles.push(fullPath);
    }
  }
}
processDir('./src');

let replacedStrings = new Set();

for (const file of tsFiles) {
  if (file.includes('locales') || file.includes('SettingsPanel') || file.includes('I18n')) continue;
  
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Regex matches any text between ' or " that contains Cyrillic
  // BUT does NOT match if it's already inside I18n.t('...')
  
  const regex = /([^A-Za-z0-9_]|^)(['"`])([^'"\`]*?[А-Яа-яЁё]+[^'"\`]*?)\2/g;
  const newContent = content.replace(regex, (match, prefix, quote, text) => {
    // If it already is inside I18n.t(, skip it.
    if (prefix.endsWith('I18n.t(')) {
        return match;
    }
    
    // Check if what follows is NOT a require or whatever...
    replacedStrings.add(text);
    changed = true;
    return `${prefix}I18n.t(${quote}${text}${quote})`;
  });

  if (changed) {
    fs.writeFileSync(file, newContent);
  }
}
console.log('Replaced unique strings:', replacedStrings.size);
fs.writeFileSync('missing_to_translate.json', JSON.stringify([...replacedStrings], null, 2));


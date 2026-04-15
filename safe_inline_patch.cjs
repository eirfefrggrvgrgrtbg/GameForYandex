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

let count = 0;
const safeRegex = /((?:name|description|title|feedback|text|label|shortName|message|result|conditionLabel):\s*)(['"`])([^'"\`]*?[А-Яа-яЁё]+[^'"\`]*?)\2/g;

for (const file of tsFiles) {
  if (file.includes('locales') || file.includes('SettingsPanel') || file.includes('I18n')) continue;
  
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  const newContent = content.replace(safeRegex, (match, prefix, quote, text) => {
    changed = true;
    count++;
    return `${prefix}I18n.t(${quote}${text}${quote})`;
  });

  if (changed) {
    // Inject import { I18n } from '../i18n/I18n'; if needed
    let finalContent = newContent;
    if (!finalContent.includes("import { I18n }")) {
      const parts = file.split(glob.sep); // depending on depth
      // quick hack for depth
      const depth = file.replace(/\\/g, '/').split('/').length - 2; 
      let relPath = '../'.repeat(depth) + 'i18n/I18n';
      finalContent = `import { I18n } from '${relPath}';\n` + finalContent;
    }
    fs.writeFileSync(file, finalContent);
  }
}
console.log('Safely replaced properties:', count);

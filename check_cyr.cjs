const fs = require('fs');
const path = require('path');

function processDir(dir) {
  let count = 0;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      count += processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      // basic match for non-wrapped russian strings:
      // string literal having at least one cyrillic char, not preceded by I18n.t(
      const matches = content.match(/'[^']*?[А-Яа-яЁё]+[^']*?'/g) || [];
      const valid = matches.filter(m => !content.includes(`I18n.t(${m})`));
      if (valid.length > 0) {
        console.log(`${fullPath} -> ${valid.length} remaining`);
        count++;
      }
    }
  }
  return count;
}
const count = processDir('./src');
console.log('Total files with bare strings:', count);

const fs = require('fs');
const path = require('path');
const tsFiles = [];

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      tsFiles.push(fullPath);
    }
  }
}
processDir('./src');

const missingStrings = new Set();

for (const file of tsFiles) {
  const isDictionary = file.includes('locales');
  if (isDictionary) continue;

  const content = fs.readFileSync(file, 'utf8');
  // Match string literals containing cyrillic
  // Match 'string' or "string" or `string`
  const regex = /(['"`])([^'"\`]*?[А-Яа-яЁё]+[^'"\`]*?)\1/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
      // Check if it's already a parameter to I18n.t
      const beforeIndex = Math.max(0, match.index - 10);
      const prefix = content.slice(beforeIndex, match.index);
      if (!prefix.includes('I18n.t(')) {
          missingStrings.add(match[2]);
      }
  }
}
console.log('Total unique missing strings:', missingStrings.size);
fs.writeFileSync('missing_strings.json', JSON.stringify([...missingStrings], null, 2));


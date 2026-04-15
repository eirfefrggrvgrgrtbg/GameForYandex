const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let changed = false;
      
      const newContent = content.replace(/I18n\.t\(I18n\.t\((.*?)\)\)/g, 'I18n.t($1)');
      if (newContent !== content) {
        fs.writeFileSync(fullPath, newContent);
        console.log(`Fixed ${fullPath}`);
      }
    }
  }
}
processDir('./src');

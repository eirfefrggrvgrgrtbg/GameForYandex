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

for (const file of tsFiles) {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes('I18n.t(') && !content.includes('import { I18n }') && !content.includes("import {I18n}")) {
     // compute relative path from file to src/i18n/I18n
     const splitted = file.split(glob.sep);
     // e.g. src/data/ActionsConfig.ts => src = idx0, data = idx1, file = idx2
     const depth = splitted.length - 2; 
     let relPath = '../'.repeat(depth) + 'i18n/I18n';
     if (depth === 0) relPath = './i18n/I18n';
     let newContent = `import { I18n } from '${relPath}';\n` + content;
     fs.writeFileSync(file, newContent);
     console.log('Fixed imports for', file);
  }
}

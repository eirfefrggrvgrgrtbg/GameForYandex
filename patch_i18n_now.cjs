const fs = require('fs');
const path = require('path');
const enPath = path.join(__dirname, 'src', 'i18n', 'locales', 'en.ts');
const enContent = fs.readFileSync(enPath, 'utf8');

const keyRegex = /'([^']*?[А-Яа-яЁё]+.*?)'\s*:/g;
let keys = [];
let match;
while ((match = keyRegex.exec(enContent)) !== null) {
    keys.push(match[1]);
}
keys = [...new Set(keys)].sort((a, b) => b.length - a.length);
console.log('Found ' + keys.length + ' translation keys');

function getFiles(dir, matchFiles = []) {
    const dirents = fs.readdirSync(dir, { withFileTypes: true });
    for (const dirent of dirents) {
        const res = path.resolve(dir, dirent.name);
        if (dirent.isDirectory()) {
            getFiles(res, matchFiles);
        } else if (res.endsWith('.ts') && !res.includes('locales') && !res.includes('I18n.ts') && !res.endsWith('.d.ts')) {
            matchFiles.push(res);
        }
    }
    return matchFiles;
}

const files = getFiles(path.join(__dirname, 'src'));
let modifiedCount = 0;

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

for (const file of files) {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    for (const key of keys) {
        const escapedKey = escapeRegExp(key);
        // Replace single, double quoted or backticked exact string matching the key
        const regexStrQuotes = new RegExp(`(['"\`])${escapedKey}\\1`, 'g');
        content = content.replace(regexStrQuotes, (match, q) => {
            return `I18n.t('${key.replace(/'/g, "\\'")}')`;
        });
    }

    if (content !== original) {
        const relativePath = path.relative(path.dirname(file), path.join(__dirname, 'src', 'i18n', 'I18n'));
        const importPath = relativePath.replace(/\\/g, '/');
        const i18nPrefix = importPath.startsWith('.') ? importPath : './' + importPath;

        if (!content.includes('import { I18n }') && !content.includes('import {I18n}')) {
            const importStatement = `import { I18n } from '${i18nPrefix}';`;
            content = importStatement + '\n' + content;
        }
        
        fs.writeFileSync(file, content, 'utf8');
        modifiedCount++;
    }
}
console.log('Successfully patched ' + modifiedCount + ' files.');

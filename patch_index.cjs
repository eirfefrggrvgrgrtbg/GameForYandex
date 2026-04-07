const fs = require('fs');
let content = fs.readFileSync('index.html', 'utf8');

c = content.replace(/max-width: 480px;/, 'max-width: 1280px;');
c = c.replace(/max-height: 853px;/, 'max-height: 720px;');
c = c.replace(/aspect-ratio: 9\/16;/, 'aspect-ratio: 16/9;');

fs.writeFileSync('index.html', c);

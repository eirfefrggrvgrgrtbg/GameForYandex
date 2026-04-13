const fs = require('fs');
let file = fs.readFileSync('src/panels/FeatPanel.ts', 'utf8');
file = file.replace(/const isMobile = w < 400;/, 'const isMobile = w < 600;');
fs.writeFileSync('src/panels/FeatPanel.ts', file);


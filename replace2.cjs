const fs = require('fs');
let file = fs.readFileSync('src/panels/PremiumShopPanel.ts', 'utf8');
file = file.replace(/const btnW = isMobile \? 80 : 100;\s*const textAreaW = cardW - 74 - btnW - 14;/, 'const btnW = isMobile ? 100 : 120;\n      const textAreaW = cardW - 74 - btnW - 14;');
fs.writeFileSync('src/panels/PremiumShopPanel.ts', file);


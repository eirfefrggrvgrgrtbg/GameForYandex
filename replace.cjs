const fs = require('fs'); let f = fs.readFileSync('src/panels/PremiumShopPanel.ts', 'utf8'); f = f.replace(/cardH/g, 'minCardH'); fs.writeFileSync('src/panels/PremiumShopPanel.ts', f);

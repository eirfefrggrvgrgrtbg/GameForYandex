const fs = require('fs');
let file = fs.readFileSync('src/panels/FeatPanel.ts', 'utf8');

file = file.replace('const bottomH     = Math.max(isMobile ? 64 : 76, Math.round(height * 0.10));', 'const bottomH     = Math.max(isMobile ? 86 : 76, Math.round(height * 0.12));');

file = file.replace(/const oy = optionsY \+ index \* 26;/, 'const oy = optBlockTop + Math.round(optRowH / 2) + index * (optRowH + optGap);');

file = file.replace(/const box = this.add.rectangle\(x, oy, optW, 22/, 'const box = this.add.rectangle(x, oy, optW, optRowH');

fs.writeFileSync('src/panels/FeatPanel.ts', file);


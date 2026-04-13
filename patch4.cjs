const fs = require('fs');
let fileStr = fs.readFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/scenes/HubScene.ts', 'utf8');

fileStr = fileStr.replace('// Removed upper bounds pointer block so scrolling always catches: if (pointer.y < this.cardsBaseY || pointer.y > this.cardsViewportBottomY) return;', '');
fileStr = fileStr.replace('if (pointer.y < this.cardsBaseY || pointer.y > this.cardsViewportBottomY) return;', '// bypass constraint so scrolling works everywhere');

fs.writeFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/scenes/HubScene.ts', fileStr);
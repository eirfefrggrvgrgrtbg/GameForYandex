const fs = require('fs');
let fileStr = fs.readFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/scenes/HubScene.ts', 'utf8');

fileStr = fileStr.replace(
  /const maskH = Math\.max\(0, height - maskTopY - this\.navHeight - 2\);/g,
  "const maskH = Math.max(0, height - maskTopY - this.navHeight);\n      let finalContentBottom = contentBottomLocal + Math.round(height * 0.15);"
);

fileStr = fileStr.replace(
  /const overflow = Math\.max\(0, contentBottomLocal - viewportH\);/g,
  "const overflow = Math.max(0, finalContentBottom - viewportH);"
);

// Bugfix: ensure pointer events hit the entire screen, not just the container bounding box
fileStr = fileStr.replace(
  /if \(pointer\.y < this\.cardsBaseY \|\| pointer\.y > this\.cardsViewportBottomY\)\s*return;/g,
  "// Removed upper bounds pointer block so scrolling always catches: if (pointer.y < this.cardsBaseY || pointer.y > this.cardsViewportBottomY) return;"
);


fs.writeFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/scenes/HubScene.ts', fileStr);
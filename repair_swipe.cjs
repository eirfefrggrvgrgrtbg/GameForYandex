const fs = require('fs');
let file = fs.readFileSync('src/panels/FeatPanel.ts', 'utf8');

file = file.replace(/this\\.input\\.on\\('pointerup', \\(ptr: Phaser\\.Input\\.Pointer\\) => \\{\\n\\s*const dy = swipeStartY - ptr\\.y;[\\s\\S]*?\\}\\);\\n    \\}/, '');

fs.writeFileSync('src/panels/FeatPanel.ts', file);


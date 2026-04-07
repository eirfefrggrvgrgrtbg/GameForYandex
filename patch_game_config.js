const fs = require('fs');
let content = fs.readFileSync('src/game.ts', 'utf8');
content = content.replace(/width: 360,\n\s+height: 640,/, 'width: 1280,\n  height: 720,');
fs.writeFileSync('src/game.ts', content);

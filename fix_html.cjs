const fs = require('fs');
const file = 'index.html';
let content = fs.readFileSync(file, 'utf-8');

content = content.replace(/#game-container \{[\s\S]*?touch-action: none;/m, 
`#game-container {
        width: 100vw;
        max-width: 1600px;
        height: 100dvh;
        max-height: 100vh;
        box-shadow: 0px 0px 50px rgba(0,0,0,0.8);
        border-radius: 0px;
        overflow: hidden;
        display: flex;
        justify-content: center;
        align-items: center;
        touch-action: none;`);

fs.writeFileSync(file, content);
console.log('index.html restored to wide desktop version');

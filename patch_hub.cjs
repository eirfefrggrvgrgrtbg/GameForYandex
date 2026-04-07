const fs = require('fs');
let content = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');

// Replace card background
content = content.replace(/cardBg\.fillRoundedRect\(10, yOffset, width - 20, 80, 12\);/g, 
`const cw = Math.min(width - 20, 600);
      const cx = (width - cw) / 2;
      cardBg.fillRoundedRect(cx, yOffset, cw, 80, 12);`);

content = content.replace(/cardBg\.strokeRoundedRect\(10, yOffset, width - 20, 80, 12\);/g,
`cardBg.strokeRoundedRect(cx, yOffset, cw, 80, 12);`);

// Update text X targets. Wait! cx + 20 for icons, cx + 50 for text.
content = content.replace(/const iconTx = this\.add\.text\(30/g, 'const iconTx = this.add.text(cx + 20');
content = content.replace(/const titleTx = this\.add\.text\(60/g, 'const titleTx = this.add.text(cx + 50');
content = content.replace(/const subTx = this\.add\.text\(60/g, 'const subTx = this.add.text(cx + 50');
content = content.replace(/const statsTx = this\.add\.text\(60/g, 'const statsTx = this.add.text(cx + 50');
content = content.replace(/const btnZone = this\.add\.zone\(10, yOffset, width - 20, 80\)/g, 'const btnZone = this.add.zone(cx, yOffset, cw, 80)');

fs.writeFileSync('src/scenes/HubScene.ts', content);

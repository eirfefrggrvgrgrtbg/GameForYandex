const fs = require('fs');
let content = fs.readFileSync('src/panels/BasePanel.ts', 'utf8');

// Replace width/x logic in renderActions
content = content.replace(/const card = UIFactory\.createActionCard\([\s\S]*?this, 15, currentY, width - 30, 90,/m, 
`const cw = Math.min(width - 30, 600);
      const cx = (width - cw) / 2;
      const card = UIFactory.createActionCard(
        this, cx, currentY, cw, 90,`);

content = content.replace(/const rTxt = this\.add\.text\(width \/ 2, currentY \+ 70/m, `const rTxt = this.add.text(width / 2, currentY + 70`);

fs.writeFileSync('src/panels/BasePanel.ts', content);

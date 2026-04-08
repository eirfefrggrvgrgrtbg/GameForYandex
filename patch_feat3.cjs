const fs = require('fs');
let code = fs.readFileSync('src/panels/FeatPanel.ts', 'utf-8');

const regex = /const bottomY = height - 50;\s+fontFamily: 'Arial',\s+fontSize: '12px',\s+color: '#d0d4f0',\s+backgroundColor: '#2a2d44',\s+padding: \{ x: 11, y: 7 \},\s+\}\).setOrigin\(0.5\).setInteractive\(\{ useHandCursor: true \}\);\s+const nextBtn = this\.add\.text\(width \/ 2 \+ 120, height - 84, 'Следующая →', \{\s+fontFamily: 'Arial',\s+fontSize: '12px',\s+color: '#d0d4f0',\s+backgroundColor: '#2a2d44',\s+padding: \{ x: 11, y: 7 \},\s+\}\)\.setOrigin\(0\.5\)\.setInteractive\(\{ useHandCursor: true \}\);/m;

const newCode = `const bottomY = height - 50;

    const prevBtn = this.add.text(width / 2 - 120, height - 84, '← Предыдущая', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const nextBtn = this.add.text(width / 2 + 120, height - 84, 'Следующая →', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });`;

if (regex.test(code)) {
    fs.writeFileSync('src/panels/FeatPanel.ts', code.replace(regex, newCode));
    console.log('Patched regex');
} else {
    console.log('regex no match');
}

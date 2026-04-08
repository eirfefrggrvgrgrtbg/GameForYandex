const fs = require('fs');
let code = fs.readFileSync('src/panels/FeatPanel.ts', 'utf8');

const oldCode = `    pageItems.forEach((artist, idx) => {
      const y = startY + idx * (cardH + 8);
      this.renderArtistCard(cardX, y, cardW, cardH, artist, selectedId, state.money);
    });

    const bottomY = height - 50;
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const nextBtn = this.add.text(width / 2 + 120, height - 84, 'Следующая →', {      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });`;

const newCode = `    pageItems.forEach((artist, idx) => {
      const y = startY + idx * (cardH + 8);
      this.renderArtistCard(cardX, y, cardW, cardH, artist, selectedId, state.money);
    });

    const bottomY = height - 50;

    const prevBtn = this.add.text(width / 2 - 120, bottomY - 34, '← Назад', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 12, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const nextBtn = this.add.text(width / 2 + 120, bottomY - 34, 'Вперёд →', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 12, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });`;

code = code.replace(oldCode, newCode);
fs.writeFileSync('src/panels/FeatPanel.ts', code);


    pageItems.forEach((artist, idx) => {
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

    const nextBtn = this.add.text(width / 2 + 120, height - 84, 'Следующая →', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

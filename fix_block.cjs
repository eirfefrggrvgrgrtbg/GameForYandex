const fs = require('fs');
const file = 'src/scenes/HubScene.ts';
let content = fs.readFileSync(file, 'utf-8');

const startRegex = /const journalX = panelX \+ panelW - iconRadius - 10;/;
const endRegex = /shopIcon\.setInteractive\(\{ useHandCursor: true \}\)\.on\('pointerdown', \(\) => this\.launchPanel\('PremiumShopPanel'\)\);/;

const idxStart = content.search(startRegex);
const idxEndMatches = content.match(endRegex);

if (idxStart !== -1 && idxEndMatches) {
  const idxEnd = content.indexOf(idxEndMatches[0]) + idxEndMatches[0].length;

  const newBlock = `const journalX = panelX + panelW - iconRadius - 10;
    const journalY = panelY + iconRadius + (isXS ? 4 : 8);
    const shopX = journalX - iconRadius * 2 - (isMobile ? 12 : RS.tinyFs(width) * 4);
    const shopY = journalY;
    const settingsX = shopX - iconRadius * 2 - (isMobile ? 12 : RS.tinyFs(width) * 4);
    const settingsY = journalY;

    // Bg
    const journalBg = this.add.circle(journalX, journalY, iconRadius, 0x22314f, 0.95).setStrokeStyle(1.2, 0x6d84bb, 0.8).setDepth(20).setInteractive({ useHandCursor: true });
    const shopBg = this.add.circle(shopX, shopY, iconRadius, 0x3a0ca3, 0.95).setStrokeStyle(1.2, 0xb29dff, 0.8).setDepth(20).setInteractive({ useHandCursor: true });
    const settingsBg = this.add.circle(settingsX, settingsY, iconRadius, 0x1f2937, 0.95).setStrokeStyle(1.2, 0x8b5cf6, 0.8).setDepth(20).setInteractive({ useHandCursor: true });

    // Icons
    const iconStyle = { fontSize: \`\${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px\` };
    const journalIcon = this.add.text(journalX, journalY, '📜', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });
    const shopIcon = this.add.text(shopX, shopY, '🛒', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });
    const settingsIcon = this.add.text(settingsX, settingsY, '⚙️', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });

    // Events
    journalBg.on('pointerover', () => journalBg.setFillStyle(0x2d4268, 0.98)).on('pointerout', () => journalBg.setFillStyle(0x22314f, 0.95)).on('pointerdown', () => this.launchPanel('EventHistoryPanel'));
    journalIcon.on('pointerdown', () => this.launchPanel('EventHistoryPanel'));
    
    shopBg.on('pointerover', () => shopBg.setFillStyle(0x5a189a, 0.98)).on('pointerout', () => shopBg.setFillStyle(0x3a0ca3, 0.95)).on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
    shopIcon.on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
    
    settingsBg.on('pointerover', () => settingsBg.setFillStyle(0x374151, 0.98)).on('pointerout', () => settingsBg.setFillStyle(0x1f2937, 0.95)).on('pointerdown', () => this.launchPanel('SettingsPanel'));
    settingsIcon.on('pointerdown', () => this.launchPanel('SettingsPanel'));

    if (!isMobile) {
      const hintStyle = { fontFamily: 'Arial', fontSize: \`\${RS.tinyFs(width) - 2}px\`, color: '#b5b8d6' };
      this.add.text(journalX, Math.min(panelY + panelH - 2, journalY + iconRadius + 3), 'Журнал', hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(shopX, Math.min(panelY + panelH - 2, shopY + iconRadius + 3), 'Магазин', hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(settingsX, Math.min(panelY + panelH - 2, settingsY + iconRadius + 3), 'Настр.', hintStyle).setOrigin(0.5, 0).setDepth(21);
    }`;

  const finalContent = content.slice(0, idxStart) + newBlock + content.slice(idxEnd);
  fs.writeFileSync(file, finalContent);
  console.log('Fixed block accurately.');
} else {
  console.log('Could not find start/end bounds.');
}

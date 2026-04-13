const fs = require('fs');
let text = fs.readFileSync('src/scenes/MainMenuScene.ts', 'utf8');

const targetStr = `this.createGlassButton(width / 2, startY + spacing * 2, buttonWidth, buttonHeight, 'НАСТРОЙКИ', 0xffffff, false, () => {
        console.log('Settings clicked');
      });`;

const replacement = `this.createGlassButton(width / 2, startY + spacing * 2, buttonWidth, buttonHeight, 'ДОНАТ', 0xffd700, false, () => {
        this.showDonateOverlay();
      });`;

text = text.replace(targetStr, replacement);
text = text.replace(targetStr, replacement); // For the second occurrence

const showNameInputOverlayStr = `  private showNameInputOverlay() {`;

const donateOverlayStr = `  private showDonateOverlay() {
    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    
    const panelW = Math.min(width - 40, 500);
    const panelH = 340;
    this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0xffd700);

    this.add.text(width / 2, height / 2 - 120, 'ПРЕМИУМ ПАК', {
      font: 'bold 28px Arial', color: '#ffd700'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 20, '+5,000,000 Валюты\\nБЕСКОНЕЧНАЯ ЭНЕРГИЯ\\nНАВЫКИ НА МАКСИМУМ\\n\\nСтоимость: 5000 руб.', {
      font: '20px Arial', color: '#ffffff', align: 'center', lineSpacing: 10
    }).setOrigin(0.5);

    const closeBtn = this.add.text(width / 2 + panelW / 2 - 30, height / 2 - panelH / 2 + 30, 'X', {
      font: 'bold 24px Arial', color: '#a39bc5'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    
    closeBtn.on('pointerdown', () => {
      this.scene.restart();
    });

    this.createGlassButton(width / 2, height / 2 + 100, 240, 50, 'ОПЛАТИТЬ', 0xffd700, true, () => {
      GameStateManager.getInstance().applyPremiumDonation();
      this.scene.restart(); // easy clean up and state reload
    });
  }

  private showNameInputOverlay() {`;

text = text.replace(showNameInputOverlayStr, donateOverlayStr);

fs.writeFileSync('src/scenes/MainMenuScene.ts', text, 'utf8');
console.log('Patch complete.');

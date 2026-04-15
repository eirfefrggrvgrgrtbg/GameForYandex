const fs = require('fs');
const file = 'src/scenes/MainMenuScene.ts';
let content = fs.readFileSync(file, 'utf-8');

const regex = /\s*\/\/\s*2\. Logo & Subtitle\s*this\.createLogo\(width, height\);/m;
const insert = `

    // Settings
    const settingsBtn = this.add.text(width - Math.max(16, Math.round(width * 0.03)), Math.max(16, Math.round(height * 0.03)), '⚙️', {
      fontFamily: 'Arial',
      fontSize: \`\${Math.max(22, Math.round(width * 0.05))}px\`
    }).setOrigin(1, 0).setDepth(100).setInteractive({ useHandCursor: true });
    
    settingsBtn.on('pointerover', () => {
      this.tweens.add({ targets: settingsBtn, scale: 1.15, duration: 150 });
    });
    settingsBtn.on('pointerout', () => {
      this.tweens.add({ targets: settingsBtn, scale: 1, duration: 150 });
    });
    settingsBtn.on('pointerdown', () => {
      this.scene.launch('SettingsPanel');
    });`;

if (content.match(regex)) {
  content = content.replace(regex, `${content.match(regex)[0]}${insert}`);
  fs.writeFileSync(file, content);
  console.log("MM Settings Btn applied!");
} else {
  console.log("Could not find createLogo call");
}

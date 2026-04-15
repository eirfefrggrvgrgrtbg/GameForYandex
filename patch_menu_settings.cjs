const fs = require('fs');
const file = 'src/scenes/MainMenuScene.ts';
let content = fs.readFileSync(file, 'utf-8');

const regex = /const buttonFs = Math\.max\(16, Math\.floor\(width \* 0\.04\)\);/;
content = content.replace(regex, "const buttonFs = Math.max(16, Math.floor(width * 0.04));\n\n    const settingsBtn = this.add.text(width - Math.round(width * 0.03), Math.round(height * 0.03), '⚙️', {\n      fontFamily: 'Arial',\n      fontSize: `${Math.round(width * 0.05)}px`\n    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });\n    settingsBtn.on('pointerdown', () => {\n      this.scene.launch('SettingsPanel');\n    });\n");

fs.writeFileSync(file, content);
console.log('MainMenu settings button patched.');

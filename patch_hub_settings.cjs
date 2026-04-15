const fs = require('fs');
const file = 'src/scenes/HubScene.ts';
let content = fs.readFileSync(file, 'utf-8');

// In createHUD, add a simple "Settings" icon (cog emoji) to the top right of the HUD.
content = content.replace(
  /const titleY = panelY \+ Math.round\(panelH \* 0\.09\);/, 
  "const titleY = panelY + Math.round(panelH * 0.09);\n    \n    // Settings Icon\n    const settingsBtn = this.add.text(pad + panelW - Math.round(width * 0.04), titleY, '⚙️', {\n      fontFamily: 'Arial',\n      fontSize: `${Math.round(width * 0.05)}px`\n    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });\n    settingsBtn.on('pointerdown', () => {\n      this.scene.launch('SettingsPanel');\n    });\n"
);

fs.writeFileSync(file, content);
console.log('Hub settings button patched.');

const fs = require('fs');
const file = 'src/scenes/HubScene.ts';
let content = fs.readFileSync(file, 'utf-8');

// Remove the messy patch from createHUD
content = content.replace(/    \/\/ Settings Icon\s*const settingsBtn = this\.add\.text\(pad \+ panelW - Math\.round\(width \* 0\.04\), titleY, '⚙️', \{[\s\S]*?\}\);/m, "");

// Add properly in createPremiumShopButton
const premiumShopRegex = /const shopIcon = this\.add\.text\(shopX, shopY, '🛒', \{[\s\S]*?\}\)\.setOrigin\(0\.5\)\.setPadding\(0, 3, 0, 0\)\.setDepth\(21\);/m;

const replacement = `const shopIcon = this.add.text(shopX, shopY, '🛒', {
      fontSize: \`\${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px\`,
    }).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21);

    const settingsX = shopX - iconRadius * 2 - (isMobile ? 12 : RS.tinyFs(width) * 4);
    const settingsY = journalY;

    const settingsBg = this.add.circle(settingsX, settingsY, iconRadius, 0x1f2937, 0.95)
      .setStrokeStyle(1.2, 0x8b5cf6, 0.8)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    const settingsIcon = this.add.text(settingsX, settingsY, '⚙️', {
      fontSize: \`\${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px\`,
    }).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21);

    settingsBg.on('pointerover', () => settingsBg.setFillStyle(0x374151, 0.98));
    settingsBg.on('pointerout', () => settingsBg.setFillStyle(0x1f2937, 0.95));
    settingsBg.on('pointerdown', () => this.launchPanel('SettingsPanel'));
    settingsIcon.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.launchPanel('SettingsPanel'));`;

content = content.replace(premiumShopRegex, replacement);

const hintRegex = /this\.add\.text\(shopX, Math\.min\(panelY \+ panelH - 2, shopY \+ iconRadius \+ 3\), 'Магазин', hintStyle\)\.setOrigin\(0\.5, 0\)\.setDepth\(21\);/m;
const hintReplacement = `this.add.text(shopX, Math.min(panelY + panelH - 2, shopY + iconRadius + 3), 'Магазин', hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(settingsX, Math.min(panelY + panelH - 2, settingsY + iconRadius + 3), 'Настр.', hintStyle).setOrigin(0.5, 0).setDepth(21);`;

content = content.replace(hintRegex, hintReplacement);

fs.writeFileSync(file, content);
console.log('Hub HUD layout fixed.');

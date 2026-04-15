const fs = require('fs');
const file = 'src/scenes/HubScene.ts';
let content = fs.readFileSync(file, 'utf-8');

// Remove duplicate block
const badRegex = /const settingsX = shopX.*?settingsIcon.*?SettingsPanel'\)\);/gs;
const matches = content.match(badRegex);
if(matches && matches.length > 1) {
  content = content.replace(matches[1], ''); // remove second instance
}

// Remove duplicate hint block
content = content.replace(/this\.add\.text\(settingsX.*?setDepth\(21\);\n\s*this\.add\.text\(settingsX.*?setDepth\(21\);/gs, "this.add.text(settingsX, Math.min(panelY + panelH - 2, settingsY + iconRadius + 3), 'Настр.', hintStyle).setOrigin(0.5, 0).setDepth(21);");

fs.writeFileSync(file, content);

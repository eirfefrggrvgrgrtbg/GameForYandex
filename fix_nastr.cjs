const fs = require('fs');
let code = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');
code = code.replace(
  /'Настр\.', hintStyle/g,
  `I18n.t('Настр.'), hintStyle`
);
fs.writeFileSync('src/scenes/HubScene.ts', code);
console.log('Fixed Настр. bug');

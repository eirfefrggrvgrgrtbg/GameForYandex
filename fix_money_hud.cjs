const fs = require('fs');
let code = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');

code = code.replace(
  /this\.moneyText\.setText\(isXS \? \`💵 \$\{state\.money\}\$\{debtPart\}\` : \`💵 \$\{I18n\.t\('Деньги:'\)\} \$\{state\.money\}\$\{debtPart\}\`\);/,
  "this.moneyText.setText(isXS ? `💵 $${state.money}${debtPart}` : `💵 ${I18n.t('Деньги:')} $${state.money}${debtPart}`);"
);

fs.writeFileSync('src/scenes/HubScene.ts', code);
console.log('Fixed money string formatting');

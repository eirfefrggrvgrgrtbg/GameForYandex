const fs = require('fs');
let code = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');

code = code.replace(
  /`🎯 Задания · Этап \$\{state\.stage\}`/g,
  "\\`🎯 ${I18n.t('Задания')} · ${I18n.t('Этап')} ${state.stage}\\`"
);

fs.writeFileSync('src/scenes/HubScene.ts', code);
console.log('Fixed Задания stringly');

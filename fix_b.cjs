const fs = require('fs');
let code = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');

code = code.replace(
  /\\`🎯/g,
  "`🎯"
).replace(
  / \$\{state\.stage\}\\`/g,
  " ${state.stage}`"
);

fs.writeFileSync('src/scenes/HubScene.ts', code);
console.log('Fixed invalid backticks');

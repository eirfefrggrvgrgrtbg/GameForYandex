const fs = require('fs');
const file = 'src/panels/SettingsPanel.ts';
let code = fs.readFileSync(file, 'utf8');

const startIdx = code.indexOf('private applyLocaleChange() {');
if (startIdx > -1) {
  const newMethod = `private applyLocaleChange() {
    import('../core/GameStateManager').then(m => {
      const gsm = m.GameStateManager.getInstance();
      if (gsm && typeof gsm.save === 'function') {
         gsm.save();
      }
      setTimeout(() => {
        window.location.reload();
      }, 100);
    });
  }
}
`;
  code = code.substring(0, startIdx) + newMethod;
  fs.writeFileSync(file, code);
  console.log('Successfully patched applyLocaleChange');
}

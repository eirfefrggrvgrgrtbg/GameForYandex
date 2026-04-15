const fs = require('fs');
let code = fs.readFileSync('src/panels/SettingsPanel.ts', 'utf8');
code = code.replace("import { I18n } from '../i18n/I18n';\n", '');
fs.writeFileSync('src/panels/SettingsPanel.ts', code);

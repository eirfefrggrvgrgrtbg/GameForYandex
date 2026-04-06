import BasePanel from './BasePanel';

export default class SettingsPanel extends BasePanel {
  constructor() {
    super('SettingsPanel', 'Настройки');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Настройки звука и геймплея.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

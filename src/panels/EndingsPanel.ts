import BasePanel from './BasePanel';
import { I18n } from '../i18n/I18n';

export default class EndingsPanel extends BasePanel {
  constructor() {
    super('EndingsPanel', I18n.t('endingsPanel.title'));
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, I18n.t('endingsPanel.body'), {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

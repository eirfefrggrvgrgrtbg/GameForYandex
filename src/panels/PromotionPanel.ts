import BasePanel from './BasePanel';

export default class PromotionPanel extends BasePanel {
  constructor() {
    super('PromotionPanel', 'Продвижение');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Покупай рекламу и набирай фанатов.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

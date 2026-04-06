import BasePanel from './BasePanel';

export default class SummaryPanel extends BasePanel {
  constructor() {
    super('SummaryPanel', 'Статистика Карьеры');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Твоя история и дискография.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

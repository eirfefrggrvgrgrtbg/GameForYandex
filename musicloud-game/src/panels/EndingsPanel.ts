import BasePanel from './BasePanel';

export default class EndingsPanel extends BasePanel {
  constructor() {
    super('EndingsPanel', 'Концовки');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Твои открытые концовки.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

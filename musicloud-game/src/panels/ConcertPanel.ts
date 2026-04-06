import BasePanel from './BasePanel';

export default class ConcertPanel extends BasePanel {
  constructor() {
    super('ConcertPanel', 'Концерты');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Твои живые выступления.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

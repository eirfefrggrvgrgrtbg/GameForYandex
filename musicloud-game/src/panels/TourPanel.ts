import BasePanel from './BasePanel';

export default class TourPanel extends BasePanel {
  constructor() {
    super('TourPanel', 'Туры');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.text(width / 2, height / 2, 'Отправляйся в тур по стране.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

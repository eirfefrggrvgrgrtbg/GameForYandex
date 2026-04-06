import BasePanel from './BasePanel';

export default class WorkPanel extends BasePanel {
  constructor() {
    super('WorkPanel', 'Подработка');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const pWidth = width * 0.9;
    const pHeight = height * 0.8;
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000).setOrigin(0.5);
    this.add.image(width / 2, height / 2, 'work_bg').setDisplaySize(pHeight, pHeight);
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000, 0.65).setOrigin(0.5);

    this.add.text(width / 2, height / 2, 'Тут можно заработать деньги.', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
  }
}

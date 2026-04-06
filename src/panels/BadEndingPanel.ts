import Phaser from 'phaser';

export default class BadEndingPanel extends Phaser.Scene {
  constructor() {
    super('BadEndingPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x000000).setOrigin(0);

    const txt = 'Твои родители забрали компьютер за плохие оценки.\n\nПрощай, Musicloud.\nЗдравствуй, завод.';
    this.add.text(width / 2, height / 2, txt, {
      font: '20px Arial', color: '#ff5555', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    // No close button, game over.
  }
}

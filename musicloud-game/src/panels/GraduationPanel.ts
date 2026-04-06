import Phaser from 'phaser';

export default class GraduationPanel extends Phaser.Scene {
  constructor() {
    super('GraduationPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x224422).setOrigin(0);

    const txt = 'УРА!\nТы сдал экзамены и закончил школу.\n\nТеперь ты живешь один.\nПора всерьез заняться музыкой и платить за аренду!';
    this.add.text(width / 2, height / 2, txt, {
      font: '20px Arial', color: '#55ff55', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    const nextBtn = this.add.text(width / 2, height * 0.8, 'Продолжить карьеру', {
      font: '20px Arial', color: '#fff', backgroundColor: '#333', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    nextBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

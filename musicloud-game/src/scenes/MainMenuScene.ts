import Phaser from 'phaser';

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Title
    this.add.text(width / 2, height * 0.3, 'Musicloud\nСимулятор Рэпера', {
      font: '32px Arial',
      color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5);

    // Play button
    const playBtn = this.add.text(width / 2, height * 0.6, 'НАЧАТЬ КАРЬЕРУ', {
      font: '24px Arial',
      color: '#0f0',
      backgroundColor: '#333',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    playBtn.on('pointerdown', () => {
      this.scene.start('HubScene');
    });
  }
}

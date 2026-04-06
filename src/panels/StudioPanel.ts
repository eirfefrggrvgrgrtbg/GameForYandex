import BasePanel from './BasePanel';

export default class StudioPanel extends BasePanel {
  constructor() {
    super('StudioPanel', 'Домашняя студия');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const pWidth = width * 0.9;
    const pHeight = height * 0.8;
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000).setOrigin(0.5);
    this.add.image(width / 2, height / 2, 'studio_bg').setDisplaySize(pHeight, pHeight);
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000, 0.65).setOrigin(0.5);

    // Big launch button for Track Builder
    const trackBtn = this.add.text(width / 2, height / 2 + 10, '🎵 Создать трек', {
      font: 'bold 20px Arial',
      color: '#000',
      backgroundColor: '#ff8844',
      padding: { x: 24, y: 14 }
    }).setOrigin(0.5).setInteractive();

    trackBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackBuilderPanel');
    });

    // History button
    const histBtn = this.add.text(width / 2, height / 2 + 80, '📋 Мои треки', {
      font: '16px Arial',
      color: '#ff8844',
      backgroundColor: '#2a1500',
      padding: { x: 16, y: 10 }
    }).setOrigin(0.5).setInteractive();

    histBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });
  }
}


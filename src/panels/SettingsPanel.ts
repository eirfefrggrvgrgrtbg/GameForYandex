import BasePanel from './BasePanel';

export default class SettingsPanel extends BasePanel {
  constructor() {
    super('SettingsPanel', 'Настройки');
  }

  create() {
    super.create();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const isMuted = this.sound.mute;
    
    const toggleBtn = this.add.text(width / 2, height / 2, isMuted ? 'ВКЛЮЧИТЬ ЗВУК' : 'ОТКЛЮЧИТЬ ЗВУК', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: isMuted ? '#8b5cf6' : '#9d4edd',
      padding: { x: 20, y: 12 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    toggleBtn.on('pointerdown', () => {
      this.sound.mute = !this.sound.mute;
      const _isMuted = this.sound.mute;
      toggleBtn.setText(_isMuted ? 'ВКЛЮЧИТЬ ЗВУК' : 'ОТКЛЮЧИТЬ ЗВУК');
      toggleBtn.setBackgroundColor(_isMuted ? '#8b5cf6' : '#9d4edd');
    });
  }
}

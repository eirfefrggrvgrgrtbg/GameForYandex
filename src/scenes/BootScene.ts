import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Load minimal assets like loading screen logos here
  }

  create() {
    // Ensure sound pauses automatically when game loses focus (Yandex Games requirement 1.3)
    this.sound.pauseOnBlur = true;

    // Start Preload scene
    this.scene.start('PreloadScene');
  }
}

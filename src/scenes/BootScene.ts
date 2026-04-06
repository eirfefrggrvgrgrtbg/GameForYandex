import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Load minimal assets like loading screen logos here
  }

  create() {
    // Start Preload scene
    this.scene.start('PreloadScene');
  }
}

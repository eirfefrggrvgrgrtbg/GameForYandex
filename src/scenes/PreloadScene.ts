import Phaser from 'phaser';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload() {
    // Show a loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.make.text({
        x: width / 2,
        y: height / 2 - 50,
      text: 'Загрузка...',
        style: {
            font: '20px monospace',
            color: '#ffffff'
        }
    });
    loadingText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
        progressBar.clear();
        progressBar.fillStyle(0xffffff, 1);
        progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
        progressBar.destroy();
        progressBox.destroy();
        loadingText.destroy();
        this.scene.start('MainMenuScene');
    });

    // Load backgrounds
    this.load.image('hub_bg', 'assets/images/hub_bg.png');
    this.load.image('school_bg', 'assets/images/school_bg.png');
    this.load.image('studio_bg', 'assets/images/studio_bg.png');
    this.load.image('bg_studio_phase1', 'assets/images/bg_studio_phase1.png');
    this.load.image('floating_icons', 'assets/images/floating_icons.png');
    this.load.image('work_bg', 'assets/images/work_bg.png');
    this.load.image('concert_bg_1', 'assets/images/concert_1.png');
    this.load.image('concert_bg_2', 'assets/images/concert_2.png');
    this.load.image('concert_bg_3', 'assets/images/concert_3.png');
    this.load.image('air_bg', 'assets/images/air.png');
  }
}

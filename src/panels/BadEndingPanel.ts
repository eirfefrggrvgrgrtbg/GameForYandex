import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { I18n } from '../i18n/I18n';

export default class BadEndingPanel extends Phaser.Scene {
  constructor() {
    super('BadEndingPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    GameStateManager.getInstance().resetForNewGame();

    this.add.rectangle(0, 0, width, height, 0x000000).setOrigin(0);

    const txt = I18n.t('badEnding.body');
    this.add.text(width / 2, height / 2, txt, {
      font: '20px Arial', color: '#ff5555', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    const toMenu = this.add.text(width / 2, height - Math.max(56, Math.round(height * 0.08)), I18n.t('badEnding.menuButton'), {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.04), 14, 18)}px Arial`,
      color: '#ffffff',
      backgroundColor: '#332244',
      align: 'center',
      wordWrap: { width: width * 0.78 },
      padding: { x: 18, y: 10 },
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

    toMenu.on('pointerdown', () => {
      this.scene.start('MainMenuScene');
    });

    // No return to gameplay from bad ending.
  }
}

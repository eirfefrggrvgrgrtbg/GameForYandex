import Phaser from 'phaser';
import { StageInfo } from '../logic/StageProgression';

export default class StageUnlockModal extends Phaser.Scene {
  private stageInfo!: StageInfo;

  constructor() {
    super('StageUnlockModal');
  }

  init(data: { stageInfo: StageInfo }) {
    this.stageInfo = data.stageInfo;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    // Celebratory header
    this.add.text(width / 2, 60, '🎉 НОВЫЙ УРОВЕНЬ! 🎉', {
      font: 'bold 26px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Stage name
    this.add.text(width / 2, 110, this.stageInfo.nameRu, {
      font: 'bold 28px Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Stage level indicator
    this.add.text(width / 2, 145, `ЭТАП ${this.stageInfo.level} из 5`, {
      font: '16px Arial',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    // Description
    this.add.text(width / 2, 190, this.stageInfo.storyGoal + '\n' + this.stageInfo.pressure, {
      font: '15px Arial',
      color: '#cccccc',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // New unlocks section
    if (this.stageInfo.newUnlocks.length > 0) {
      this.add.text(width / 2, 240, 'НОВЫЕ ВОЗМОЖНОСТИ:', {
        font: 'bold 16px Arial',
        color: '#00ff88'
      }).setOrigin(0.5);

      this.stageInfo.newUnlocks.forEach((unlock, index) => {
        this.add.text(width / 2, 270 + index * 25, `✓ ${unlock}`, {
          font: '14px Arial',
          color: '#88ffcc'
        }).setOrigin(0.5);
      });
    }

    // Bonuses section
    const bonusY = 270 + this.stageInfo.newUnlocks.length * 25 + 20;
    if (this.stageInfo.bonuses.length > 0) {
      this.add.text(width / 2, bonusY, 'БОНУСЫ:', {
        font: 'bold 16px Arial',
        color: '#ffaa00'
      }).setOrigin(0.5);

      this.stageInfo.bonuses.forEach((bonus, index) => {
        this.add.text(width / 2, bonusY + 30 + index * 25, `★ ${bonus}`, {
          font: '14px Arial',
          color: '#ffcc88'
        }).setOrigin(0.5);
      });
    }

    // Continue button
    const continueBtn = this.add.text(width / 2, height - 40, 'ПРОДОЛЖИТЬ', {
      font: 'bold 20px Arial',
      color: '#ffffff',
      backgroundColor: '#228822',
      padding: { x: 40, y: 15 }
    }).setOrigin(0.5).setInteractive();

    continueBtn.on('pointerover', () => {
      continueBtn.setBackgroundColor('#33aa33');
    });

    continueBtn.on('pointerout', () => {
      continueBtn.setBackgroundColor('#228822');
    });

    continueBtn.on('pointerdown', () => {
      this.closeModal();
    });

    // Add some visual flair
    this.addParticles(width, height);
  }

  private addParticles(width: number, height: number) {
    // Simple celebration effect with rectangles
    for (let i = 0; i < 30; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height / 2;
      const size = 3 + Math.random() * 5;
      const color = Math.random() > 0.5 ? 0xffcc00 : 0x00ff88;
      
      const particle = this.add.rectangle(x, y, size, size, color, 0.7);
      
      this.tweens.add({
        targets: particle,
        y: y + 100 + Math.random() * 200,
        alpha: 0,
        duration: 1000 + Math.random() * 1000,
        ease: 'Cubic.easeOut'
      });
    }
  }

  private closeModal() {
    this.scene.stop();
    this.scene.resume('HubScene');
  }
}

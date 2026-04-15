import Phaser from 'phaser';
import { StageInfo } from '../logic/StageProgression';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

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
    const isMobile = RS.isMobile(width);
    const safeBottom = Math.max(56, Math.round(height * 0.078));

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    const titleFontSize = Phaser.Math.Clamp(Math.round(width * 0.058), 18, 28);
    const nameFontSize  = Phaser.Math.Clamp(Math.round(width * 0.065), 20, 30);
    const bodyFontSize  = Phaser.Math.Clamp(Math.round(width * 0.036), 13, 17);
    const smallFont     = Phaser.Math.Clamp(Math.round(width * 0.032), 12, 15);

    const headerY    = Math.round(height * 0.07);
    const nameY      = Math.round(height * 0.14);
    const levelY     = Math.round(height * 0.21);
    const descY      = Math.round(height * 0.27);

    // Celebratory header
    this.add.text(width / 2, headerY, '🎉 НОВЫЙ УРОВЕНЬ! 🎉', {
      font: `bold ${titleFontSize}px Arial`,
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Stage name
    this.add.text(width / 2, nameY, this.stageInfo.nameRu, {
      font: `bold ${nameFontSize}px Arial`,
      color: '#ffffff'
    }).setOrigin(0.5);

    // Stage level indicator
    this.add.text(width / 2, levelY, `ЭТАП ${this.stageInfo.level} из 5`, {
      font: `${bodyFontSize}px Arial`,
      color: '#aaaaaa'
    }).setOrigin(0.5);

    // Description
    const descText = this.add.text(width / 2, descY, this.stageInfo.storyGoal + '\n' + this.stageInfo.pressure, {
      font: `${smallFont}px Arial`,
      color: '#cccccc',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // Compute dynamic Y for lists based on actual description height
    const listRowH  = isMobile ? 22 : 26;
    const listStartY = descText.y + descText.height / 2 + Math.round(height * 0.025);

    // New unlocks section
    let currentY = listStartY;
    if (this.stageInfo.newUnlocks.length > 0) {
      this.add.text(width / 2, currentY, 'НОВЫЕ ВОЗМОЖНОСТИ:', {
        font: `bold ${smallFont}px Arial`,
        color: '#00ff88'
      }).setOrigin(0.5);
      currentY += Math.round(height * 0.03);

      this.stageInfo.newUnlocks.forEach((unlock) => {
        this.add.text(width / 2, currentY, `✓ ${unlock}`, {
          font: `${smallFont}px Arial`,
          color: '#88ffcc',
          wordWrap: { width: width * 0.85 },
          align: 'center',
        }).setOrigin(0.5);
        currentY += listRowH;
      });
    }

    // Bonuses section
    if (this.stageInfo.bonuses.length > 0) {
      currentY += Math.round(height * 0.018);
      this.add.text(width / 2, currentY, 'БОНУСЫ:', {
        font: `bold ${smallFont}px Arial`,
        color: '#ffaa00'
      }).setOrigin(0.5);
      currentY += Math.round(height * 0.03);

      this.stageInfo.bonuses.forEach((bonus) => {
        this.add.text(width / 2, currentY, `★ ${bonus}`, {
          font: `${smallFont}px Arial`,
          color: '#ffcc88',
          wordWrap: { width: width * 0.85 },
          align: 'center',
        }).setOrigin(0.5);
        currentY += listRowH;
      });
    }

    // Continue button — anchored to safe bottom
    const continueBtn = this.add.text(width / 2, height - safeBottom, I18n.t(I18n.t('ПРОДОЛЖИТЬ')), {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.048), 16, 22)}px Arial`,
      color: '#ffffff',
      backgroundColor: '#228822',
      padding: { x: isMobile ? 28 : 40, y: isMobile ? 12 : 15 }
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

    continueBtn.on('pointerover', () => continueBtn.setBackgroundColor('#33aa33'));
    continueBtn.on('pointerout',  () => continueBtn.setBackgroundColor('#228822'));
    continueBtn.on('pointerdown', () => this.closeModal());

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

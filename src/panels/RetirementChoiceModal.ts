import { GameStateManager } from "../core/GameStateManager";
import Phaser from 'phaser';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

export default class RetirementChoiceModal extends Phaser.Scene {
  constructor() {
    super('RetirementChoiceModal');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();
    const isMobile = RS.isMobile(width);
    const safeBottom = Math.max(56, Math.round(height * 0.078));

    // Check if player qualifies for Thailand ending
    const canRetire = state.stage >= 5 && state.money >= 2000000 && state.popularity >= 100;

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    if (!canRetire) {
      // Not eligible yet
      this.add.text(width / 2, height / 2 - Math.round(height * 0.14), I18n.t('retirement.unavailable.title'), {
        font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.056), 18, 26)}px Arial`,
        color: '#ff4444'
      }).setOrigin(0.5);

      this.add.text(width / 2, height / 2 - Math.round(height * 0.07), I18n.t('retirement.unavailable.body'), {
        font: `${Phaser.Math.Clamp(Math.round(width * 0.038), 13, 18)}px Arial`,
        color: '#cccccc',
        align: 'center',
        wordWrap: { width: width * 0.8 }
      }).setOrigin(0.5);

      const requirements = [
        `${state.stage >= 5 ? '✓' : '✗'} ${I18n.t('retirement.requirement.stage', { current: state.stage })}`,
        `${state.money >= 2000000 ? '✓' : '✗'} $2,000,000+ ($${state.money.toLocaleString()})`,
        `${state.popularity >= 100 ? '✓' : '✗'} ${I18n.t('retirement.requirement.popularity', { current: state.popularity })}`
      ];

      const rowH = Math.max(28, Math.round(height * 0.042));
      requirements.forEach((req, i) => {
        const color = req.startsWith('✓') ? '#88ff88' : '#ff8888';
        this.add.text(width / 2, height / 2 + Math.round(height * 0.02) + i * rowH, req, {
          font: `${Phaser.Math.Clamp(Math.round(width * 0.034), 12, 16)}px Arial`,
          color: color
        }).setOrigin(0.5);
      });

      const closeBtn = this.add.text(width / 2, height - safeBottom, I18n.t('retirement.closeButton'), {
        font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 18)}px Arial`,
        color: '#ffffff',
        backgroundColor: '#333333',
        align: 'center',
        wordWrap: { width: width * 0.78 },
        padding: { x: isMobile ? 24 : 30, y: 12 }
      }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

      closeBtn.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });

      return;
    }

    // Eligible for retirement!
    this.add.text(width / 2, Math.round(height * 0.07), I18n.t('retirement.choice.title'), {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.058), 18, 28)}px Arial`,
      color: '#00ffaa',
      align: 'center',
      wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5);

    const message = I18n.t('retirement.choice.message');

    this.add.text(width / 2, height * 0.46, message, {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.034), 13, 16)}px Arial`,
      color: '#cccccc',
      align: 'center',
      lineSpacing: 6,
      wordWrap: { width: width * 0.85 },
    }).setOrigin(0.5);

    // Choices — anchored to safe bottom
    const btnGap = isMobile ? 8 : 10;
    const noBtnH  = isMobile ? 40 : 46;

    const noBtn = this.add.text(width / 2, height - safeBottom, I18n.t('retirement.choice.no'), {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 18)}px Arial`,
      color: '#ffffff',
      backgroundColor: '#444444',
      align: 'center',
      wordWrap: { width: width * 0.78 },
      padding: { x: isMobile ? 20 : 30, y: isMobile ? 10 : 13 }
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

    const yesBtn = this.add.text(width / 2, height - safeBottom - noBtnH - btnGap, I18n.t('retirement.choice.yes'), {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.042), 15, 20)}px Arial`,
      color: '#ffffff',
      backgroundColor: '#228844',
      align: 'center',
      wordWrap: { width: width * 0.78 },
      padding: { x: isMobile ? 22 : 30, y: isMobile ? 12 : 15 }
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

    yesBtn.on('pointerover', () => yesBtn.setBackgroundColor('#33aa66'));
    yesBtn.on('pointerout', () => yesBtn.setBackgroundColor('#228844'));
    yesBtn.on('pointerdown', () => {
      // Set retirement flag and trigger ending
      const mgr = GameStateManager.getInstance();
      mgr.setRetiredToThailand();

      this.scene.stop('HubScene');
      CutsceneManager.playOverlay(this, CutsceneManager.perfectEnding('EndingScene'));
      this.scene.stop();
    });

    noBtn.on('pointerover', () => noBtn.setBackgroundColor('#666666'));
    noBtn.on('pointerout', () => noBtn.setBackgroundColor('#444444'));
    noBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

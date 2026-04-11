import { GameStateManager } from "../core/GameStateManager";
import Phaser from 'phaser';
import { CutsceneManager } from '../narrative/CutsceneManager';

export default class RetirementChoiceModal extends Phaser.Scene {
  constructor() {
    super('RetirementChoiceModal');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    // Check if player qualifies for Thailand ending
    const canRetire = state.stage >= 5 && state.money >= 2000000 && state.popularity >= 100;

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    if (!canRetire) {
      // Not eligible yet
      this.add.text(width / 2, height / 2 - 50, 'Недоступно', {
        font: 'bold 24px Arial',
        color: '#ff4444'
      }).setOrigin(0.5);

      this.add.text(width / 2, height / 2, 'Чтобы уйти на пенсию, нужно:', {
        font: '16px Arial',
        color: '#cccccc',
        align: 'center',
        wordWrap: { width: width * 0.8 }
      }).setOrigin(0.5);

      const requirements = [
        `${state.stage >= 5 ? '✓' : '✗'} Этап 5 (${state.stage}/5)`,
        `${state.money >= 2000000 ? '✓' : '✗'} $2,000,000+ ($${state.money.toLocaleString()})`,
        `${state.popularity >= 100 ? '✓' : '✗'} Популярность 100% (${state.popularity}%)`
      ];

      requirements.forEach((req, i) => {
        const color = req.startsWith('✓') ? '#88ff88' : '#ff8888';
        this.add.text(width / 2, height / 2 + 50 + i * 30, req, {
          font: '14px Arial',
          color: color
        }).setOrigin(0.5);
      });

      const closeBtn = this.add.text(width / 2, height - 50, 'ЗАКРЫТЬ', {
        font: 'bold 16px Arial',
        color: '#ffffff',
        backgroundColor: '#333333',
        padding: { x: 30, y: 12 }
      }).setOrigin(0.5).setInteractive();

      closeBtn.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });

      return;
    }

    // Eligible for retirement!
    this.add.text(width / 2, 60, '🌴 УЙТИ НА ПЕНСИЮ? 🌴', {
      font: 'bold 26px Arial',
      color: '#00ffaa'
    }).setOrigin(0.5);

    const message = [
      'Ты достиг вершины.',
      'У тебя миллионы фанатов и целое состояние.',
      '',
      'Но выгорание съедает тебя изнутри.',
      'Может, пора остановиться?',
      '',
      'Уехать в Таиланд.',
      'Жить на берегу океана.',
      'Никакого стресса. Никаких дедлайнов.',
      '',
      'Это идеальный финал.'
    ].join('\n');

    this.add.text(width / 2, height / 2 - 20, message, {
      font: '15px Arial',
      color: '#cccccc',
      align: 'center',
      lineSpacing: 8
    }).setOrigin(0.5);

    // Choices
    const yesBtn = this.add.text(width / 2, height - 120, 'ДА, ПОРА ОТДОХНУТЬ', {
      font: 'bold 18px Arial',
      color: '#ffffff',
      backgroundColor: '#228844',
      padding: { x: 30, y: 15 }
    }).setOrigin(0.5).setInteractive();

    const noBtn = this.add.text(width / 2, height - 60, 'НЕТ, ЕЩЁ ПОРАБОТАЮ', {
      font: 'bold 16px Arial',
      color: '#ffffff',
      backgroundColor: '#444444',
      padding: { x: 30, y: 12 }
    }).setOrigin(0.5).setInteractive();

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

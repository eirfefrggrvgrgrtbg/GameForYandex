import Phaser from 'phaser';
import { CareerStats, ScoreBreakdown } from '../logic/CareerScoreCalculator';

export default class CareerSummaryPanel extends Phaser.Scene {
  private stats!: CareerStats;
  private score!: ScoreBreakdown;

  constructor() {
    super('CareerSummaryPanel');
  }

  init(data: { stats: CareerStats; score: ScoreBreakdown }) {
    this.stats = data.stats;
    this.score = data.score;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    this.add.rectangle(0, 0, width, height, 0x1a1a2e, 1).setOrigin(0);

    // Title
    this.add.text(width / 2, 25, 'ИТОГИ КАРЬЕРЫ', {
      font: 'bold 24px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Scrollable content area
    const contentY = 60;
    let currentY = contentY;

    // Career Stats Section
    this.add.text(width / 2, currentY, '═══ СТАТИСТИКА ═══', {
      font: 'bold 16px Arial',
      color: '#ffffff'
    }).setOrigin(0.5);
    currentY += 30;

    const statsLines = [
      `Дней сыграно: ${this.stats.daysPlayed}`,
      `Финальный этап: ${this.stats.finalStage}/5`,
      `Фанаты: ${this.stats.finalFans.toLocaleString()}`,
      `Деньги: $${this.stats.finalMoney.toLocaleString()}`,
      `Релизов: ${this.stats.totalReleases}`,
      `Концертов: ${this.stats.totalConcerts}`,
      `Туров: ${this.stats.totalTours}`,
      `Средний навык: ${this.stats.averageSkillLevel.toFixed(1)}`,
      `Экзаменов сдано: ${this.stats.examsPassed}`,
      `Экзаменов провалено: ${this.stats.examsFailed}`,
    ];

    statsLines.forEach(line => {
      this.add.text(20, currentY, line, {
        font: '13px monospace',
        color: '#cccccc'
      });
      currentY += 22;
    });

    currentY += 10;

    // Score Breakdown Section
    this.add.text(width / 2, currentY, '═══ ОЧКИ ═══', {
      font: 'bold 16px Arial',
      color: '#ffffff'
    }).setOrigin(0.5);
    currentY += 30;

    const scoreLines = [
      { label: 'Этапы', value: this.score.stagePoints, color: '#88ff88' },
      { label: 'Фанаты', value: this.score.fansPoints, color: '#88ff88' },
      { label: 'Деньги', value: this.score.moneyPoints, color: '#88ff88' },
      { label: 'Релизы', value: this.score.releasesPoints, color: '#88ff88' },
      { label: 'Концерты', value: this.score.concertsPoints, color: '#88ff88' },
      { label: 'Туры', value: this.score.toursPoints, color: '#88ff88' },
      { label: 'Навыки', value: this.score.skillsPoints, color: '#88ff88' },
      { label: 'Бонус стресса', value: this.score.lowStressBonus, color: '#88ccff' },
      { label: 'Бонус школы', value: this.score.schoolBonus, color: '#88ccff' },
      { label: 'Легенд. моменты', value: this.score.legendaryBonus, color: '#ffcc00' },
    ];

    scoreLines.forEach(({ label, value, color }) => {
      if (value > 0) {
        this.add.text(20, currentY, `${label}:`, {
          font: '13px Arial',
          color: '#aaaaaa'
        });
        this.add.text(width - 20, currentY, `+${value}`, {
          font: 'bold 13px Arial',
          color: color
        }).setOrigin(1, 0);
        currentY += 22;
      }
    });

    // Penalties
    if (this.score.schoolPenalty > 0 || this.score.burnoutPenalty > 0 || this.score.earlyQuitPenalty > 0) {
      currentY += 5;
      this.add.text(width / 2, currentY, '--- Штрафы ---', {
        font: 'bold 14px Arial',
        color: '#ff8888'
      }).setOrigin(0.5);
      currentY += 25;

      if (this.score.schoolPenalty > 0) {
        this.add.text(20, currentY, 'Провал школы:', { font: '13px Arial', color: '#aaaaaa' });
        this.add.text(width - 20, currentY, `-${this.score.schoolPenalty}`, {
          font: 'bold 13px Arial', color: '#ff4444'
        }).setOrigin(1, 0);
        currentY += 22;
      }

      if (this.score.burnoutPenalty > 0) {
        this.add.text(20, currentY, 'Выгорание:', { font: '13px Arial', color: '#aaaaaa' });
        this.add.text(width - 20, currentY, `-${this.score.burnoutPenalty}`, {
          font: 'bold 13px Arial', color: '#ff4444'
        }).setOrigin(1, 0);
        currentY += 22;
      }
    }

    currentY += 15;

    // Total Score
    this.add.rectangle(0, currentY - 5, width, 50, 0x333344, 1).setOrigin(0);
    this.add.text(20, currentY + 7, 'ИТОГО:', {
      font: 'bold 18px Arial',
      color: '#ffffff'
    });
    this.add.text(width - 20, currentY + 7, `${this.score.totalScore}`, {
      font: 'bold 22px Arial',
      color: '#ffcc00'
    }).setOrigin(1, 0);

    currentY += 50;

    // Rank
    this.add.text(width / 2, currentY + 10, this.score.rank, {
      font: 'bold 24px Arial',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);

    // Buttons at bottom
    const btnY = height - 80;
    
    const mainMenuBtn = this.add.text(width / 2 - 90, btnY, 'ГЛАВНОЕ МЕНЮ', {
      font: 'bold 16px Arial',
      color: '#ffffff',
      backgroundColor: '#444444',
      padding: { x: 20, y: 12 }
    }).setOrigin(0.5).setInteractive();

    const tryAgainBtn = this.add.text(width / 2 + 90, btnY, 'ЕЩЁ РАЗ', {
      font: 'bold 16px Arial',
      color: '#ffffff',
      backgroundColor: '#228822',
      padding: { x: 20, y: 12 }
    }).setOrigin(0.5).setInteractive();

    mainMenuBtn.on('pointerover', () => mainMenuBtn.setBackgroundColor('#666666'));
    mainMenuBtn.on('pointerout', () => mainMenuBtn.setBackgroundColor('#444444'));
    mainMenuBtn.on('pointerdown', () => {
      this.scene.start('MainMenuScene');
    });

    tryAgainBtn.on('pointerover', () => tryAgainBtn.setBackgroundColor('#33aa33'));
    tryAgainBtn.on('pointerout', () => tryAgainBtn.setBackgroundColor('#228822'));
    tryAgainBtn.on('pointerdown', () => {
      // Reset game and start new run
      this.scene.start('HubScene');
    });

    // Encouragement message
    this.add.text(width / 2, height - 35, 'Можешь добиться лучшего результата!', {
      font: '14px Arial',
      color: '#88ffaa'
    }).setOrigin(0.5);
  }
}

import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { EndingResolver, EndingInfo } from '../logic/EndingResolver';
import { CareerScoreCalculator, ScoreBreakdown, CareerStats } from '../logic/CareerScoreCalculator';

export default class EndingScene extends Phaser.Scene {
  private ending!: EndingInfo;
  private stats!: CareerStats;
  private score!: ScoreBreakdown;

  constructor() {
    super('EndingScene');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    // Determine ending
    this.ending = EndingResolver.resolveEnding(state);
    this.stats = CareerScoreCalculator.calculateCareerStats(state);
    this.score = CareerScoreCalculator.calculateScore(state, this.stats);

    // Background with ending color
    this.add.rectangle(0, 0, width, height, parseInt(this.ending.color.replace('#', '0x')), 1).setOrigin(0);
    
    // Darker overlay for readability
    this.add.rectangle(0, 0, width, height, 0x000000, 0.3).setOrigin(0);

    // Ending category badge
    const categoryColor = this.getCategoryColor(this.ending.category);
    this.add.text(width / 2, 40, this.getCategoryLabel(this.ending.category), {
      font: 'bold 18px Arial',
      color: categoryColor,
      backgroundColor: '#00000088',
      padding: { x: 20, y: 8 }
    }).setOrigin(0.5);

    // Ending title
    this.add.text(width / 2, 90, this.ending.titleRu, {
      font: 'bold 30px Arial',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Summary
    this.add.text(width / 2, 140, this.ending.summary, {
      font: '16px Arial',
      color: '#eeeeee',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // Narrative text area
    const narrativeY = 200;
    const narrativeContainer = this.add.container(0, 0);

    this.ending.narrative.forEach((line, index) => {
      const text = this.add.text(width / 2, narrativeY + index * 55, line, {
        font: '15px Arial',
        color: '#cccccc',
        align: 'center',
        wordWrap: { width: width * 0.85 },
        lineSpacing: 5
      }).setOrigin(0.5);
      
      // Fade in effect
      text.setAlpha(0);
      this.tweens.add({
        targets: text,
        alpha: 1,
        duration: 800,
        delay: index * 600,
        ease: 'Power2'
      });
      
      narrativeContainer.add(text);
    });

    // Score display
    const scoreY = narrativeY + this.ending.narrative.length * 55 + 30;
    this.add.text(width / 2, scoreY, `ФИНАЛЬНЫЙ СЧЁТ: ${this.score.totalScore}`, {
      font: 'bold 22px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5).setAlpha(0).setDepth(10);

    this.time.delayedCall(this.ending.narrative.length * 600 + 1000, () => {
      const scoreText = this.children.getByName('scoreText') as Phaser.GameObjects.Text;
      if (!scoreText) {
        const finalScoreText = this.add.text(width / 2, scoreY, `ФИНАЛЬНЫЙ СЧЁТ: ${this.score.totalScore}`, {
          font: 'bold 22px Arial',
          color: '#ffcc00'
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
          targets: finalScoreText,
          alpha: 1,
          duration: 500
        });
      }
    });

    // Rank
    this.add.text(width / 2, scoreY + 35, this.score.rank, {
      font: 'bold 20px Arial',
      color: '#ffffff'
    }).setOrigin(0.5).setAlpha(0);

    this.time.delayedCall(this.ending.narrative.length * 600 + 1500, () => {
      const rankTexts = this.children.list.filter(child => 
        child instanceof Phaser.GameObjects.Text && 
        (child as Phaser.GameObjects.Text).text === this.score.rank
      );
      
      if (rankTexts.length > 0) {
        this.tweens.add({
          targets: rankTexts,
          alpha: 1,
          duration: 500
        });
      }
    });

    // Continue button
    const continueBtn = this.add.text(width / 2, height - 50, 'ПОДРОБНАЯ СТАТИСТИКА', {
      font: 'bold 18px Arial',
      color: '#ffffff',
      backgroundColor: '#333333',
      padding: { x: 25, y: 12 }
    }).setOrigin(0.5).setInteractive().setAlpha(0);

    this.time.delayedCall(this.ending.narrative.length * 600 + 2000, () => {
      this.tweens.add({
        targets: continueBtn,
        alpha: 1,
        duration: 500
      });
    });

    continueBtn.on('pointerover', () => {
      continueBtn.setBackgroundColor('#555555');
    });

    continueBtn.on('pointerout', () => {
      continueBtn.setBackgroundColor('#333333');
    });

    continueBtn.on('pointerdown', () => {
      this.scene.start('CareerSummaryPanel', { 
        ending: this.ending, 
        stats: this.stats, 
        score: this.score 
      });
    });
  }

  private getCategoryColor(category: string): string {
    switch (category) {
      case 'BAD': return '#ff4444';
      case 'NEUTRAL': return '#ffaa44';
      case 'GOOD': return '#44ff44';
      case 'GREAT': return '#4444ff';
      case 'EXCELLENT': return '#ff44ff';
      case 'IDEAL': return '#00ffff';
      default: return '#ffffff';
    }
  }

  private getCategoryLabel(category: string): string {
    switch (category) {
      case 'BAD': return 'ПЛОХАЯ';
      case 'NEUTRAL': return 'НЕЙТРАЛЬНАЯ';
      case 'GOOD': return 'ХОРОШАЯ';
      case 'GREAT': return 'ОТЛИЧНАЯ';
      case 'EXCELLENT': return 'ВЫДАЮЩАЯСЯ';
      case 'IDEAL': return 'ИДЕАЛЬНАЯ';
      default: return category;
    }
  }
}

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
    const W = this.cameras.main.width;
    const H = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    this.ending = EndingResolver.resolveEnding(state);
    this.stats = CareerScoreCalculator.calculateCareerStats(state);
    this.score = CareerScoreCalculator.calculateScore(state, this.stats);

    // ── BACKGROUND ─────────────────────────────────────────────────────────
    const bg = this.add.image(W / 2, H / 2, 'air_bg');
    const scaleX = W / bg.width;
    const scaleY = H / bg.height;
    bg.setScale(Math.max(scaleX, scaleY));

    // slow Ken Burns pan
    this.tweens.add({
      targets: bg,
      scaleX: bg.scaleX * 1.08,
      scaleY: bg.scaleY * 1.08,
      duration: 18000,
      ease: 'Linear',
    });

    // ── OVERLAYS ────────────────────────────────────────────────────────────
    // full dim
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.52).setOrigin(0.5);

    // bottom gradient vignette (3 layers)
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.98, 0.98);
    gfx.fillRect(0, H * 0.45, W, H * 0.55);
    // top vignette
    const gfxT = this.add.graphics();
    gfxT.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.7, 0.7, 0, 0);
    gfxT.fillRect(0, 0, W, H * 0.28);

    // side vignettes
    const gfxL = this.add.graphics();
    gfxL.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.55, 0, 0, 0.55);
    gfxL.fillRect(0, 0, W * 0.18, H);
    const gfxR = this.add.graphics();
    gfxR.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0.55, 0.55, 0);
    gfxR.fillRect(W * 0.82, 0, W * 0.18, H);

    // ── ACCENT LINE ─────────────────────────────────────────────────────────
    const accentColor = this.getAccentHex(this.ending.category);
    const lineGfx = this.add.graphics();
    lineGfx.lineStyle(2, accentColor, 0);
    lineGfx.beginPath();
    lineGfx.moveTo(W * 0.1, H * 0.19);
    lineGfx.lineTo(W * 0.9, H * 0.19);
    lineGfx.strokePath();
    this.tweens.add({
      targets: lineGfx,
      alpha: 0.7,
      duration: 1200,
      delay: 400,
      ease: 'Power2',
    });

    // ── CATEGORY BADGE ──────────────────────────────────────────────────────
    const badgeLabel = this.getCategoryLabel(this.ending.category);
    const badgeColor = this.getAccentCss(this.ending.category);

    const badge = this.add.text(W / 2, 44, badgeLabel, {
      fontFamily: 'Arial',
      fontSize: '11px',
      fontStyle: 'bold',
      color: badgeColor,
      letterSpacing: 4,
      padding: { x: 16, y: 6 },
    }).setOrigin(0.5).setAlpha(0);

    // badge border box
    const bw = badge.width + 32;
    const bh = badge.height + 12;
    const bx = W / 2 - bw / 2;
    const by = 44 - bh / 2;
    const badgeBorder = this.add.graphics();
    badgeBorder.lineStyle(1, accentColor, 0.6);
    badgeBorder.strokeRect(bx, by, bw, bh);
    badgeBorder.setAlpha(0);

    this.tweens.add({ targets: [badge, badgeBorder], alpha: 1, duration: 700, delay: 200 });

    // ── TITLE ───────────────────────────────────────────────────────────────
    const title = this.add.text(W / 2, H * 0.17, this.ending.titleRu, {
      fontFamily: 'Georgia, serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(W * 0.08), 22, 38)}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
      shadow: { offsetX: 0, offsetY: 0, color: badgeColor, blur: 18, fill: true },
      wordWrap: { width: W * 0.85 },
      align: 'center',
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, y: H * 0.17 - 6, duration: 800, delay: 500, ease: 'Back.easeOut' });

    // ── SUMMARY ─────────────────────────────────────────────────────────────
    const summary = this.add.text(W / 2, H * 0.245, this.ending.summary, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#b0b8cc',
      align: 'center',
      wordWrap: { width: W * 0.8 },
      letterSpacing: 1,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: summary, alpha: 1, duration: 700, delay: 900, ease: 'Power2' });

    // ── DIVIDER ─────────────────────────────────────────────────────────────
    const divider = this.add.graphics();
    divider.lineStyle(1, 0xffffff, 0.12);
    divider.lineBetween(W * 0.15, H * 0.285, W * 0.85, H * 0.285);
    divider.setAlpha(0);
    this.tweens.add({ targets: divider, alpha: 1, duration: 600, delay: 1100 });

    // ── NARRATIVE LINES ──────────────────────────────────────────────────────
    const narrativeStartY = H * 0.31;
    const lineSpacing = Phaser.Math.Clamp(Math.round(H * 0.062), 36, 56);
    const totalDelay = this.ending.narrative.length * 550 + 1800;

    this.ending.narrative.forEach((line, i) => {
      // small left accent dash
      const dash = this.add.graphics();
      dash.fillStyle(accentColor, 0.7);
      dash.fillRect(W * 0.08, narrativeStartY + i * lineSpacing + 6, 18, 2);
      dash.setAlpha(0);
      this.tweens.add({ targets: dash, alpha: 1, duration: 400, delay: 1300 + i * 550 });

      const lineText = this.add.text(W * 0.13, narrativeStartY + i * lineSpacing, line, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(W * 0.034), 12, 16)}px`,
        color: i === this.ending.narrative.length - 1 ? '#e8e0d0' : '#c8d0dc',
        fontStyle: i === this.ending.narrative.length - 1 ? 'italic' : 'normal',
        wordWrap: { width: W * 0.78 },
        lineSpacing: 4,
      }).setOrigin(0, 0).setAlpha(0);

      this.tweens.add({
        targets: lineText,
        alpha: 1,
        x: W * 0.13 + 8,
        duration: 500,
        delay: 1300 + i * 550,
        ease: 'Power2',
        onStart: () => { lineText.setPosition(W * 0.13 - 6, narrativeStartY + i * lineSpacing); },
      });

      this.tweens.add({
        targets: lineText,
        x: W * 0.13,
        duration: 500,
        delay: 1300 + i * 550,
        ease: 'Power2',
      });
    });

    // ── SCORE BLOCK ──────────────────────────────────────────────────────────
    const scoreY = narrativeStartY + this.ending.narrative.length * lineSpacing + 28;

    // score background pill
    const scorePill = this.add.graphics();
    scorePill.fillStyle(0x000000, 0.55);
    scorePill.fillRoundedRect(W * 0.12, scoreY - 8, W * 0.76, 66, 12);
    scorePill.lineStyle(1, accentColor, 0.4);
    scorePill.strokeRoundedRect(W * 0.12, scoreY - 8, W * 0.76, 66, 12);
    scorePill.setAlpha(0);
    this.tweens.add({ targets: scorePill, alpha: 1, duration: 600, delay: totalDelay - 300 });

    const scoreLabel = this.add.text(W * 0.2, scoreY + 8, 'ФИНАЛЬНЫЙ СЧЁТ', {
      fontFamily: 'Arial',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#778899',
      letterSpacing: 3,
    }).setOrigin(0, 0.5).setAlpha(0);

    const scoreValue = this.add.text(W * 0.8, scoreY + 8, '0', {
      fontFamily: 'Arial',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#f5c842',
      shadow: { offsetX: 0, offsetY: 0, color: '#ffaa00', blur: 12, fill: true },
    }).setOrigin(1, 0.5).setAlpha(0);

    const rankText = this.add.text(W * 0.2, scoreY + 44, this.score.rank, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#aabbcc',
      letterSpacing: 1,
    }).setOrigin(0, 0.5).setAlpha(0);

    this.tweens.add({ targets: [scoreLabel, scoreValue, rankText], alpha: 1, duration: 500, delay: totalDelay });

    // animated score counter
    let displayed = 0;
    const target = this.score.totalScore;
    this.time.delayedCall(totalDelay, () => {
      this.tweens.addCounter({
        from: 0,
        to: target,
        duration: 1200,
        ease: 'Cubic.easeOut',
        onUpdate: (tween) => {
          displayed = Math.round(tween.getValue() ?? 0);
          scoreValue.setText(displayed.toLocaleString('ru-RU'));
        },
      });
    });

    // ── CONTINUE BUTTON ──────────────────────────────────────────────────────
    const btnY = H - Math.max(52, Math.round(H * 0.078));
    const btnW = Phaser.Math.Clamp(Math.round(W * 0.56), 180, 260);
    const btnH = Math.max(40, Math.round(H * 0.058));

    const btnBg = this.add.graphics();
    const btnX = W / 2 - btnW / 2;
    btnBg.fillStyle(0x000000, 0.7);
    btnBg.fillRoundedRect(btnX, btnY - btnH / 2, btnW, btnH, 8);
    btnBg.lineStyle(1.5, accentColor, 0.9);
    btnBg.strokeRoundedRect(btnX, btnY - btnH / 2, btnW, btnH, 8);
    btnBg.setAlpha(0).setInteractive(
      new Phaser.Geom.Rectangle(btnX, btnY - btnH / 2, btnW, btnH),
      Phaser.Geom.Rectangle.Contains
    );

    const btnLabel = this.add.text(W / 2, btnY, 'ПОДРОБНАЯ СТАТИСТИКА', {
      fontFamily: 'Arial',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 2,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: [btnBg, btnLabel], alpha: 1, duration: 600, delay: totalDelay + 700 });

    // pulsing border glow on button
    this.time.delayedCall(totalDelay + 1300, () => {
      this.tweens.add({
        targets: btnBg,
        alpha: { from: 0.85, to: 1 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    const handleBtn = () => {
      this.scene.start('CareerSummaryPanel', {
        ending: this.ending,
        stats: this.stats,
        score: this.score,
      });
    };

    btnBg.on('pointerdown', handleBtn);
    btnBg.on('pointerover', () => { this.tweens.killTweensOf(btnBg); btnBg.setAlpha(1); });
    btnBg.on('pointerout', () => {});
    btnLabel.setInteractive().on('pointerdown', handleBtn);

    // ── SHIMMER PARTICLES ────────────────────────────────────────────────────
    this.time.delayedCall(600, () => {
      for (let p = 0; p < 18; p++) {
        const px = Phaser.Math.Between(W * 0.05, W * 0.95);
        const py = Phaser.Math.Between(H * 0.05, H * 0.75);
        const dot = this.add.graphics();
        dot.fillStyle(accentColor, 1);
        dot.fillCircle(0, 0, Phaser.Math.FloatBetween(0.8, 2.2));
        dot.setPosition(px, py).setAlpha(0);
        this.tweens.add({
          targets: dot,
          alpha: { from: 0, to: Phaser.Math.FloatBetween(0.3, 0.7) },
          y: py - Phaser.Math.Between(20, 60),
          duration: Phaser.Math.Between(2000, 5000),
          delay: Phaser.Math.Between(0, 3000),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });
  }

  private getAccentHex(category: string): number {
    switch (category) {
      case 'BAD': return 0xff4444;
      case 'NEUTRAL': return 0xffaa44;
      case 'GOOD': return 0x44dd88;
      case 'GREAT': return 0x4488ff;
      case 'EXCELLENT': return 0xcc44ff;
      case 'IDEAL': return 0x00e5ff;
      default: return 0xffffff;
    }
  }

  private getAccentCss(category: string): string {
    switch (category) {
      case 'BAD': return '#ff4444';
      case 'NEUTRAL': return '#ffaa44';
      case 'GOOD': return '#44dd88';
      case 'GREAT': return '#4488ff';
      case 'EXCELLENT': return '#cc44ff';
      case 'IDEAL': return '#00e5ff';
      default: return '#ffffff';
    }
  }

  private getCategoryLabel(category: string): string {
    switch (category) {
      case 'BAD': return 'ПЛОХАЯ КОНЦОВКА';
      case 'NEUTRAL': return 'НЕЙТРАЛЬНАЯ КОНЦОВКА';
      case 'GOOD': return 'ХОРОШАЯ КОНЦОВКА';
      case 'GREAT': return 'ОТЛИЧНАЯ КОНЦОВКА';
      case 'EXCELLENT': return 'ВЫДАЮЩАЯСЯ КОНЦОВКА';
      case 'IDEAL': return 'ИДЕАЛЬНАЯ КОНЦОВКА';
      default: return category;
    }
  }
}


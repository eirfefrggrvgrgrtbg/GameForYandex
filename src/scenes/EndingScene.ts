import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { EndingResolver, EndingInfo } from '../logic/EndingResolver';
import { CareerScoreCalculator, ScoreBreakdown, CareerStats } from '../logic/CareerScoreCalculator';
import { I18n } from '../i18n/I18n';

export default class EndingScene extends Phaser.Scene {
  private ending!: EndingInfo;
  private stats!: CareerStats;
  private score!: ScoreBreakdown;
  private resizeBound = false;

  constructor() {
    super('EndingScene');
  }

  init() {
    this.resizeBound = false;
  }

  create() {
    const W = this.cameras.main.width;
    const H = this.cameras.main.height;

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }
    const state = GameStateManager.getInstance().getState();

    this.ending = EndingResolver.resolveEnding(state);
    this.stats = CareerScoreCalculator.calculateCareerStats(state);
    this.score = CareerScoreCalculator.calculateScore(state, this.stats);
    const endingTitle = I18n.t(this.ending.titleRu || this.ending.title);
    const endingSummary = I18n.t(this.ending.summary);
    const endingNarrative = this.ending.narrative.map((line) => I18n.t(line));

    // ── BACKGROUND ─────────────────────────────────────────────────────────
    const bg = this.add.image(W / 2, H / 2, 'air_bg');
    // Гарантируем покрытие всего экрана (contain/cover logic)
    const scale = Math.max(W / bg.width, H / bg.height);
    bg.setScale(scale).setOrigin(0.5);

    // slow Ken Burns pan
    this.tweens.add({
      targets: bg,
      scaleX: scale * 1.08,
      scaleY: scale * 1.08,
      duration: 18000,
      ease: 'Linear',
    });

    // ── OVERLAYS ────────────────────────────────────────────────────────────
    // full dim (100% WxH)
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.52).setOrigin(0.5);

    // bottom gradient vignette (3 layers) - adaptive heights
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
    lineGfx.moveTo(W * 0.1, H * 0.20);
    lineGfx.lineTo(W * 0.9, H * 0.20);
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
    
    const badgeFs = Phaser.Math.Clamp(Math.round(W * 0.025), 9, 16);
    const badgePadX = Math.round(W * 0.03);
    const badgePadY = Math.round(H * 0.015);
    const badgeYOffset = H * 0.06;

    const badge = this.add.text(W / 2, badgeYOffset, badgeLabel, {
      fontFamily: 'Arial',
      fontSize: `${badgeFs}px`,
      fontStyle: 'bold',
      color: badgeColor,
      letterSpacing: W < 520 ? 1 : 4,
      padding: { x: badgePadX, y: badgePadY },
      align: 'center',
      wordWrap: { width: W * 0.86 },
    }).setOrigin(0.5).setAlpha(0);

    // badge border box
    const bw = badge.width + badgePadX * 2;
    const bh = badge.height + badgePadY * 2;
    const bx = W / 2 - bw / 2;
    const by = badgeYOffset - bh / 2;
    const badgeBorder = this.add.graphics();
    badgeBorder.lineStyle(1, accentColor, 0.6);
    badgeBorder.strokeRect(bx, by, bw, bh);
    badgeBorder.setAlpha(0);

    this.tweens.add({ targets: [badge, badgeBorder], alpha: 1, duration: 700, delay: 200 });

    // ── TITLE ───────────────────────────────────────────────────────────────
    const titleFs = Phaser.Math.Clamp(Math.round(W * 0.075), 22, 50);
    const titleY = H * 0.16;
    
    const title = this.add.text(W / 2, titleY, endingTitle, {
      fontFamily: 'Georgia, serif',
      fontSize: `${titleFs}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: Math.round(titleFs * 0.1),
      shadow: { offsetX: 0, offsetY: 0, color: badgeColor, blur: Math.round(titleFs * 0.5), fill: true },
      wordWrap: { width: W * 0.85 },
      align: 'center',
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, y: titleY - H * 0.01, duration: 800, delay: 500, ease: 'Back.easeOut' });

    // ── SUMMARY ─────────────────────────────────────────────────────────────
    const sumFs = Phaser.Math.Clamp(Math.round(W * 0.035), 12, 22);
    const summaryY = titleY + H * 0.08;
    
    const summary = this.add.text(W / 2, summaryY, endingSummary, {
      fontFamily: 'Arial',
      fontSize: `${sumFs}px`,
      color: '#b0b8cc',
      align: 'center',
      wordWrap: { width: W * 0.85 },
      letterSpacing: 1,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: summary, alpha: 1, duration: 700, delay: 900, ease: 'Power2' });

    // ── DIVIDER ─────────────────────────────────────────────────────────────
    const divY = summaryY + H * 0.05;
    const divider = this.add.graphics();
    divider.lineStyle(1, 0xffffff, 0.12);
    divider.lineBetween(W * 0.15, divY, W * 0.85, divY);
    divider.setAlpha(0);
    this.tweens.add({ targets: divider, alpha: 1, duration: 600, delay: 1100 });

    // ── NARRATIVE LINES ──────────────────────────────────────────────────────
    const narrativeStartY = divY + H * 0.03;
    const availableNarrativeH = Math.max(150, H * 0.42);
    const narrativeFs = Phaser.Math.Clamp(
      Math.round(Math.min(W * 0.033, availableNarrativeH / Math.max(9, endingNarrative.length * 2.1))),
      W < 520 ? 11 : 12,
      22,
    );
    const narrativeGap = Phaser.Math.Clamp(Math.round(narrativeFs * 0.65), 7, 14);
    const totalDelay = endingNarrative.length * 550 + 1800;
    const narrativeTextX = W * 0.13;
    const narrativeWrapWidth = W * 0.78;
    let nextNarrativeY = narrativeStartY;
    const narrativeLayout = endingNarrative.map((line) => {
      const measure = this.add.text(-1000, -1000, line, {
        fontFamily: 'Arial',
        fontSize: `${narrativeFs}px`,
        fontStyle: 'normal',
        wordWrap: { width: narrativeWrapWidth },
        lineSpacing: Math.round(H * 0.005),
      }).setVisible(false);
      const layout = { line, y: nextNarrativeY, height: measure.height };
      nextNarrativeY += measure.height + narrativeGap;
      measure.destroy();
      return layout;
    });

    narrativeLayout.forEach(({ line, y: lineY, height: lineH }, i) => {
      // small left accent dash
      const dash = this.add.graphics();
      dash.fillStyle(accentColor, 0.7);
      dash.fillRect(W * 0.08, lineY + Math.max(5, lineH * 0.35), W * 0.03, Math.max(2, H * 0.003));
      dash.setAlpha(0);
      this.tweens.add({ targets: dash, alpha: 1, duration: 400, delay: 1300 + i * 550 });

      const lineText = this.add.text(narrativeTextX, lineY, line, {
        fontFamily: 'Arial',
        fontSize: `${narrativeFs}px`,
        color: i === endingNarrative.length - 1 ? '#e8e0d0' : '#c8d0dc',
        fontStyle: i === endingNarrative.length - 1 ? 'italic' : 'normal',
        wordWrap: { width: narrativeWrapWidth },
        lineSpacing: Math.round(H * 0.005),
      }).setOrigin(0, 0).setAlpha(0);

      this.tweens.add({
        targets: lineText,
        alpha: 1,
        x: narrativeTextX + W * 0.02,
        duration: 500,
        delay: 1300 + i * 550,
        ease: 'Power2',
        onStart: () => { lineText.setPosition(narrativeTextX - W * 0.01, lineY); },
      });

      this.tweens.add({
        targets: lineText,
        x: narrativeTextX,
        duration: 500,
        delay: 1300 + i * 550,
        ease: 'Power2',
      });
    });

    // ── SCORE BLOCK ──────────────────────────────────────────────────────────
    const scoreY = nextNarrativeY + H * 0.04;
    const scoreH = H * 0.1;

    // score background pill
    const scorePill = this.add.graphics();
    scorePill.fillStyle(0x000000, 0.55);
    scorePill.fillRoundedRect(W * 0.12, scoreY - scoreH / 2, W * 0.76, scoreH, Math.max(8, W * 0.02));
    scorePill.lineStyle(1, accentColor, 0.4);
    scorePill.strokeRoundedRect(W * 0.12, scoreY - scoreH / 2, W * 0.76, scoreH, Math.max(8, W * 0.02));
    scorePill.setAlpha(0);
    this.tweens.add({ targets: scorePill, alpha: 1, duration: 600, delay: totalDelay - 300 });

    const slFs = Phaser.Math.Clamp(Math.round(W * 0.02), 10, 16);
    const scoreLabel = this.add.text(W * 0.2, scoreY - scoreH * 0.15, I18n.t('ending.scoreLabel'), {
      fontFamily: 'Arial',
      fontSize: `${slFs}px`,
      fontStyle: 'bold',
      color: '#778899',
      letterSpacing: 3,
    }).setOrigin(0, 0.5).setAlpha(0);

    const svFs = Phaser.Math.Clamp(Math.round(W * 0.06), 20, 42);
    const scoreValue = this.add.text(W * 0.8, scoreY, '0', {
      fontFamily: 'Arial',
      fontSize: `${svFs}px`,
      fontStyle: 'bold',
      color: '#f5c842',
      shadow: { offsetX: 0, offsetY: 0, color: '#ffaa00', blur: Math.round(svFs * 0.4), fill: true },
    }).setOrigin(1, 0.5).setAlpha(0);

    const rankFs = Phaser.Math.Clamp(Math.round(W * 0.03), 12, 20);
    const rankText = this.add.text(W * 0.2, scoreY + scoreH * 0.25, this.score.rank, {
      fontFamily: 'Arial',
      fontSize: `${rankFs}px`,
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
    const btnY = H - H * 0.08;
    const btnW = Phaser.Math.Clamp(W * 0.6, 180, 400);
    const btnH = Math.max(H * 0.06, 40);

    const btnBg = this.add.graphics();
    const btnX = W / 2 - btnW / 2;
    btnBg.fillStyle(0x000000, 0.7);
    btnBg.fillRoundedRect(btnX, btnY - btnH / 2, btnW, btnH, Math.max(4, W * 0.015));
    btnBg.lineStyle(1.5, accentColor, 0.9);
    btnBg.strokeRoundedRect(btnX, btnY - btnH / 2, btnW, btnH, Math.max(4, W * 0.015));
    btnBg.setAlpha(0).setInteractive(
      new Phaser.Geom.Rectangle(btnX, btnY - btnH / 2, btnW, btnH),
      Phaser.Geom.Rectangle.Contains
    );

    const btnLabelFs = Phaser.Math.Clamp(Math.round(W * 0.035), 12, 22);
    const btnLabel = this.add.text(W / 2, btnY, I18n.t('ending.detailsButton'), {
      fontFamily: 'Arial',
      fontSize: `${btnLabelFs}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: W < 520 ? 0 : 2,
      align: 'center',
      wordWrap: { width: btnW - 18 },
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
      this.scene.start('CareerResultsPanel', {
        ending: this.ending,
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

  private handleResize() {
    this.scene.restart();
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
      case 'BAD': return I18n.t('ending.category.bad');
      case 'NEUTRAL': return I18n.t('ending.category.neutral');
      case 'GOOD': return I18n.t('ending.category.good');
      case 'GREAT': return I18n.t('ending.category.great');
      case 'EXCELLENT': return I18n.t('ending.category.excellent');
      case 'IDEAL': return I18n.t('ending.category.ideal');
      default: return category;
    }
  }
}


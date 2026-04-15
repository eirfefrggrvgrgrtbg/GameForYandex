import Phaser from 'phaser';
import { CareerStats, ScoreBreakdown } from '../logic/CareerScoreCalculator';
import { EndingInfo } from '../logic/EndingResolver';
import { I18n } from '../i18n/I18n';

export default class CareerSummaryPanel extends Phaser.Scene {
  private stats!: CareerStats;
  private score!: ScoreBreakdown;
  private ending?: EndingInfo;

  constructor() {
    super('CareerSummaryPanel');
  }

  init(data: { stats: CareerStats; score: ScoreBreakdown; ending?: EndingInfo }) {
    this.stats = data.stats;
    this.score = data.score;
    this.ending = data.ending;
  }

  create() {
    const W = this.cameras.main.width;
    const H = this.cameras.main.height;

    const accentHex = this.getAccentHex(this.ending?.category ?? 'IDEAL');
    const accentCss = this.getAccentCss(this.ending?.category ?? 'IDEAL');

    // ── BACKGROUND ──────────────────────────────────────────────────────────
    if (this.textures.exists('air_bg')) {
      const bg = this.add.image(W / 2, H / 2, 'air_bg');
      const s = Math.max(W / bg.width, H / bg.height);
      bg.setScale(s);
    } else {
      this.add.rectangle(W / 2, H / 2, W, H, 0x0d0f1a, 1).setOrigin(0.5);
    }

    // overlays
    const gfx0 = this.add.graphics();
    gfx0.fillStyle(0x000000, 0.72);
    gfx0.fillRect(0, 0, W, H);

    // bottom fade
    const gfxB = this.add.graphics();
    gfxB.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.97, 0.97);
    gfxB.fillRect(0, H * 0.6, W, H * 0.4);

    // ── HEADER ───────────────────────────────────────────────────────────────
    const headerGfx = this.add.graphics();
    headerGfx.fillStyle(0x000000, 0.55);
    headerGfx.fillRect(0, 0, W, 54);
    headerGfx.lineStyle(1, accentHex, 0.5);
    headerGfx.lineBetween(W * 0.1, 54, W * 0.9, 54);

    this.add.text(W / 2, 27, 'ИТОГИ КАРЬЕРЫ', {
      fontFamily: 'Arial',
      fontSize: '15px',
      fontStyle: 'bold',
      color: accentCss,
      letterSpacing: 4,
    }).setOrigin(0.5);

    // rank badge
    const rankStr = this.score.rank;
    this.add.text(W - 14, 27, rankStr, {
      fontFamily: 'Georgia, serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      shadow: { offsetX: 0, offsetY: 0, color: accentCss, blur: 12, fill: true },
    }).setOrigin(1, 0.5);

    // ── SCROLLABLE AREA ───────────────────────────────────────────────────────
    const padX = 14;
    const topY = 62;
    const bottomY = H - Math.max(72, Math.round(H * 0.11));
    const visH = bottomY - topY;

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, topY, W, visH);
    const mask = maskRect.createGeometryMask();

    const scrollCont = this.add.container(0, 0);
    scrollCont.setMask(mask);

    let cy = topY + 8;

    // helper: section header
    const sectionHead = (label: string, y: number) => {
      const bg2 = this.add.graphics();
      bg2.fillStyle(accentHex, 0.12);
      bg2.fillRoundedRect(padX, y, W - padX * 2, 24, 4);
      bg2.lineStyle(1, accentHex, 0.35);
      bg2.strokeRoundedRect(padX, y, W - padX * 2, 24, 4);
      const t = this.add.text(padX + 10, y + 12, label.toUpperCase(), {
        fontFamily: 'Arial',
        fontSize: '10px',
        fontStyle: 'bold',
        color: accentCss,
        letterSpacing: 3,
      }).setOrigin(0, 0.5);
      scrollCont.add([bg2, t]);
      return y + 30;
    };

    // helper: stat row
    const statRow = (label: string, value: string, y: number, valueColor = '#e8eaf0') => {
      const sep = this.add.graphics();
      sep.lineStyle(1, 0xffffff, 0.06);
      sep.lineBetween(padX, y + 20, W - padX, y + 20);
      const lbl = this.add.text(padX + 4, y + 10, label, {
        fontFamily: 'Arial', fontSize: '12px', color: '#8899aa',
      }).setOrigin(0, 0.5);
      const val = this.add.text(W - padX - 4, y + 10, value, {
        fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: valueColor,
      }).setOrigin(1, 0.5);
      scrollCont.add([sep, lbl, val]);
      return y + 22;
    };

    // helper: score bar row
    const barRow = (label: string, points: number, maxPoints: number, color: number, y: number) => {
      const lbl = this.add.text(padX + 4, y + 6, label, {
        fontFamily: 'Arial', fontSize: '11px', color: '#8899aa',
      }).setOrigin(0, 0);
      const val = this.add.text(W - padX - 4, y + 6, `+${points}`, {
        fontFamily: 'Arial', fontSize: '11px', fontStyle: 'bold',
        color: points > 0 ? '#b8e0ff' : '#555566',
      }).setOrigin(1, 0);
      // bar background
      const bw = W - padX * 2;
      const bh = 5;
      const barBg = this.add.graphics();
      barBg.fillStyle(0x223344, 1);
      barBg.fillRoundedRect(padX, y + 20, bw, bh, 2);
      const fill = this.add.graphics();
      if (points > 0 && maxPoints > 0) {
        fill.fillStyle(color, 0.85);
        fill.fillRoundedRect(padX, y + 20, Math.min(bw * (points / maxPoints), bw), bh, 2);
      }
      scrollCont.add([lbl, val, barBg, fill]);
      return y + 30;
    };

    // ── SECTION 1: КАРЬЕРА ───────────────────────────────────────────────────
    cy = sectionHead(I18n.t(I18n.t('Карьера')), cy);

    cy = statRow('Дней сыграно', `${this.stats.daysPlayed}`, cy);
    cy = statRow('Финальный этап', `${this.stats.finalStage} / 5`, cy,
      this.stats.finalStage >= 5 ? '#44dd88' : '#e8eaf0');
    cy = statRow(I18n.t(I18n.t('Фанаты')), this.stats.finalFans.toLocaleString('ru-RU'), cy, '#88ccff');
    cy = statRow(I18n.t(I18n.t('Деньги')), `$${this.stats.finalMoney.toLocaleString('ru-RU')}`, cy, '#f5c842');
    cy = statRow(I18n.t(I18n.t('Популярность')), `${this.stats.finalFans > 0 ? Math.min(100, Math.round(this.stats.finalFans / 1000)) : 0}%`, cy);

    cy += 10;

    // ── SECTION 2: АКТИВНОСТЬ ────────────────────────────────────────────────
    cy = sectionHead('Активность', cy);

    cy = statRow('Релизов выпущено', `${this.stats.totalReleases}`, cy);
    cy = statRow('Концертов сыграно', `${this.stats.totalConcerts}`, cy);
    cy = statRow('Туров завершено', `${this.stats.totalTours}`, cy);
    cy = statRow('Средний навык', this.stats.averageSkillLevel.toFixed(1), cy);
    cy = statRow('Экзаменов сдано / провалено',
      `${this.stats.examsPassed} / ${this.stats.examsFailed}`, cy,
      this.stats.examsFailed === 0 ? '#44dd88' : '#ffaa44');

    cy += 10;

    // ── SECTION 3: ОЧКИ ──────────────────────────────────────────────────────
    cy = sectionHead('Разбивка очков', cy);

    const maxPts = Math.max(
      this.score.stagePoints, this.score.fansPoints, this.score.moneyPoints,
      this.score.releasesPoints, this.score.concertsPoints, this.score.toursPoints,
      this.score.skillsPoints, 1
    );

    const bars: [string, number, number][] = [
      ['Этапы', this.score.stagePoints, 0x44dd88],
      [I18n.t(I18n.t('Фанаты')), this.score.fansPoints, 0x4488ff],
      [I18n.t(I18n.t('Деньги')), this.score.moneyPoints, 0xf5c842],
      [I18n.t(I18n.t('Релизы')), this.score.releasesPoints, 0xcc44ff],
      [I18n.t(I18n.t('Концерты')), this.score.concertsPoints, 0xff6644],
      [I18n.t(I18n.t('Туры')), this.score.toursPoints, 0x44ccff],
      [I18n.t(I18n.t('Навыки')), this.score.skillsPoints, 0xaaddaa],
    ];
    bars.forEach(([label, pts, col]) => {
      cy = barRow(label, pts, maxPts, col, cy);
    });

    // bonuses
    cy += 4;
    if (this.score.lowStressBonus > 0)
      cy = statRow('Бонус: низкий стресс', `+${this.score.lowStressBonus}`, cy, '#88ccff');
    if (this.score.schoolBonus > 0)
      cy = statRow('Бонус: школа', `+${this.score.schoolBonus}`, cy, '#88ccff');
    if (this.score.legendaryBonus > 0)
      cy = statRow('Бонус: легендарные моменты', `+${this.score.legendaryBonus}`, cy, '#f5c842');

    // penalties
    if (this.score.schoolPenalty > 0)
      cy = statRow('Штраф: провал школы', `-${this.score.schoolPenalty}`, cy, '#ff4444');
    if (this.score.burnoutPenalty > 0)
      cy = statRow('Штраф: выгорание', `-${this.score.burnoutPenalty}`, cy, '#ff4444');
    if (this.score.earlyQuitPenalty > 0)
      cy = statRow('Штраф: ранний выход', `-${this.score.earlyQuitPenalty}`, cy, '#ff4444');

    cy += 10;

    // ── TOTAL SCORE BLOCK ─────────────────────────────────────────────────────
    const totalBg = this.add.graphics();
    totalBg.fillStyle(0x000000, 0.6);
    totalBg.fillRoundedRect(padX, cy, W - padX * 2, 52, 10);
    totalBg.lineStyle(1.5, accentHex, 0.7);
    totalBg.strokeRoundedRect(padX, cy, W - padX * 2, 52, 10);

    const totalLbl = this.add.text(padX + 16, cy + 26, 'ФИНАЛЬНЫЙ СЧЁТ', {
      fontFamily: 'Arial', fontSize: '10px', fontStyle: 'bold',
      color: '#778899', letterSpacing: 3,
    }).setOrigin(0, 0.5);

    const totalVal = this.add.text(W - padX - 16, cy + 26, this.score.totalScore.toLocaleString('ru-RU'), {
      fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(W * 0.06), 20, 28)}px`, fontStyle: 'bold',
      color: '#f5c842',
      shadow: { offsetX: 0, offsetY: 0, color: '#ffcc00', blur: 14, fill: true },
    }).setOrigin(1, 0.5);

    scrollCont.add([totalBg, totalLbl, totalVal]);
    cy += 62;

    // ── BOTTOM PADDING ────────────────────────────────────────────────────────
    cy += 10;

    // scroll logic
    const totalH = cy - topY;
    const maxScroll = Math.max(0, totalH - visH);
    let scrollY = 0;

    this.input.on('wheel', (_p: unknown, _go: unknown, _dx: number, dy: number) => {
      scrollY = Phaser.Math.Clamp(scrollY + dy * 0.6, 0, maxScroll);
      scrollCont.setY(-scrollY);
    });

    // drag scroll
    let dragStart = 0;
    let scrollAtDrag = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      dragStart = p.y;
      scrollAtDrag = scrollY;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const delta = dragStart - p.y;
      scrollY = Phaser.Math.Clamp(scrollAtDrag + delta, 0, maxScroll);
      scrollCont.setY(-scrollY);
    });

    if (totalH > visH) {
      this.add.text(W / 2, topY + visH - 14, '↕ прокрути', {
        fontFamily: 'Arial', fontSize: '10px', color: '#445566',
      }).setOrigin(0.5).setAlpha(0.7);
    }

    // ── BOTTOM BUTTONS ────────────────────────────────────────────────────────
    const btnY = H - Math.max(40, Math.round(H * 0.06)) - 10;
    const btnW = Phaser.Math.Clamp(Math.round(W * 0.37), 120, 160);
    const btnH = Math.max(36, Math.round(H * 0.055));
    const gap = 10;
    const totalBtnW = btnW * 2 + gap;
    const btnStartX = (W - totalBtnW) / 2;

    const drawBtn = (bx: number, label: string, fillCol: number, borderCol: number) => {
      const g = this.add.graphics();
      g.fillStyle(fillCol, 0.85);
      g.fillRoundedRect(bx, btnY - btnH / 2, btnW, btnH, 8);
      g.lineStyle(1.5, borderCol, 0.8);
      g.strokeRoundedRect(bx, btnY - btnH / 2, btnW, btnH, 8);
      const t = this.add.text(bx + btnW / 2, btnY, label, {
        fontFamily: 'Arial', fontSize: '11px', fontStyle: 'bold',
        color: '#ffffff', letterSpacing: 1,
      }).setOrigin(0.5);
      g.setInteractive(
        new Phaser.Geom.Rectangle(bx, btnY - btnH / 2, btnW, btnH),
        Phaser.Geom.Rectangle.Contains
      );
      return { g, t };
    };

    const { g: menuG, t: menuT } = drawBtn(btnStartX, 'ГЛАВНОЕ МЕНЮ', 0x1a1a2e, 0x556677);
    const { g: retryG, t: retryT } = drawBtn(btnStartX + btnW + gap, 'ЕЩЁ РАЗ', 0x0d2e18, accentHex);

    menuG.on('pointerover', () => { menuG.clear(); menuG.fillStyle(0x2a2a3e, 1); menuG.fillRoundedRect(btnStartX, btnY - btnH / 2, btnW, btnH, 8); });
    menuG.on('pointerout', () => { menuG.clear(); menuG.fillStyle(0x1a1a2e, 0.85); menuG.fillRoundedRect(btnStartX, btnY - btnH / 2, btnW, btnH, 8); menuG.lineStyle(1.5, 0x556677, 0.8); menuG.strokeRoundedRect(btnStartX, btnY - btnH / 2, btnW, btnH, 8); });
    menuG.on('pointerdown', () => this.scene.start('MainMenuScene'));
    menuT.setInteractive().on('pointerdown', () => this.scene.start('MainMenuScene'));

    retryG.on('pointerover', () => { retryG.clear(); retryG.fillStyle(0x1a5c30, 1); retryG.fillRoundedRect(btnStartX + btnW + gap, btnY - btnH / 2, btnW, btnH, 8); });
    retryG.on('pointerout', () => { retryG.clear(); retryG.fillStyle(0x0d2e18, 0.85); retryG.fillRoundedRect(btnStartX + btnW + gap, btnY - btnH / 2, btnW, btnH, 8); retryG.lineStyle(1.5, accentHex, 0.8); retryG.strokeRoundedRect(btnStartX + btnW + gap, btnY - btnH / 2, btnW, btnH, 8); });
    retryG.on('pointerdown', () => this.scene.start('HubScene'));
    retryT.setInteractive().on('pointerdown', () => this.scene.start('HubScene'));
  }

  private getAccentHex(category: string): number {
    switch (category) {
      case 'BAD': return 0xff4444;
      case 'NEUTRAL': return 0xffaa44;
      case 'GOOD': return 0x44dd88;
      case 'GREAT': return 0x4488ff;
      case 'EXCELLENT': return 0xcc44ff;
      case 'IDEAL': return 0x00e5ff;
      default: return 0x00e5ff;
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
      default: return '#00e5ff';
    }
  }
}


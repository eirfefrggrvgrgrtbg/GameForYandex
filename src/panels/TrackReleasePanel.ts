/**
 * TrackReleasePanel — Phase A screen after drop.
 * Shows initial 10% metrics and post-release lifecycle info.
 */
import Phaser from 'phaser';
import type { ReleasedTrack } from '../core/TrackManager';
import { POST_RELEASE_DAYS } from '../data/TrackConfig';
import { RS } from '../ui/ResponsiveScale';

export default class TrackReleasePanel extends Phaser.Scene {
  private track!: ReleasedTrack;
  private dropViews = 0;
  private reviewDueDay = 0;

  constructor() {
    super('TrackReleasePanel');
  }

  init(data: { track: ReleasedTrack; dropViews: number; reviewDueDay: number }) {
    this.track = data.track;
    this.dropViews = data.dropViews;
    this.reviewDueDay = data.reviewDueDay;
  }

  create() {
    const { width, height } = this.cameras.main;
    const isMobile = RS.isMobile(width);
    const safeBottom = Math.max(52, Math.round(height * 0.075));
    const cw = Math.min(width - 20, 600);
    const daysUntilReview = Math.max(0, this.reviewDueDay - this.track.day);
    this.add.rectangle(0, 0, width, height, 0x080915).setOrigin(0);

    const fs = (base: number, lo: number, hi: number) =>
      `${Phaser.Math.Clamp(Math.round(width * base), lo, hi)}px`;

    // Title
    const titleY = Math.round(height * 0.045);
    const title = this.add.text(width / 2, titleY, '🎵 ТРЕК ДРОПНУТ!', {
      font: `bold ${fs(0.056, 18, 26)} Arial`, color: '#ffb26b'
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, alpha: { from: 0, to: 1 }, duration: 420, ease: 'Sine.Out' });

    // Track name
    const nameY = Math.round(height * 0.104);
    this.add.text(width / 2, nameY, `"${this.track.name}"`, {
      font: `bold ${fs(0.054, 17, 25)} Arial`, color: '#ffffff',
      wordWrap: { width: cw - 20 }, align: 'center',
    }).setOrigin(0.5);

    const subtitleY = Math.round(height * 0.148);
    this.add.text(width / 2, subtitleY, 'Трек начинает набирать обороты. Результат придёт постепенно.', {
      font: `${fs(0.03, 11, 14)} Arial`, color: '#8fb8ff', align: 'center', wordWrap: { width: cw - 20 }
    }).setOrigin(0.5);

    // Main info card — height relative, centered in remaining space
    const cardTop = Math.round(height * 0.185);
    const cardBottom = height - safeBottom - Math.round(height * 0.06);
    const cardH = cardBottom - cardTop;
    const cardMidY = cardTop + cardH / 2;

    this.add.rectangle(width / 2, cardMidY, cw, cardH, 0x0f1122, 0.94)
      .setOrigin(0.5).setStrokeStyle(1, 0x333344);

    // Internal layout — portions of cardH
    const row = (frac: number) => cardTop + Math.round(cardH * frac);

    this.add.text(width / 2, row(0.1), 'Начальные показатели (10% от потенциала):', {
      font: `${fs(0.03, 11, 14)} Arial`, color: '#a3b7cf'
    }).setOrigin(0.5);

    const baselineValue = this.add.text(width / 2, row(0.27), `👁 ${this.dropViews}`, {
      font: `bold ${fs(0.088, 28, 40)} Arial`, color: '#9dd8ff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: baselineValue, scale: { from: 0.92, to: 1.05 }, yoyo: true, duration: 620 });

    const initFans = this.track.accruedFanGain || 0;
    const initPop = this.track.accruedPopGain || 0;
    this.add.text(width / 2, row(0.42), `👥 +${initFans}  ⭐ +${initPop}`, {
      font: `${fs(0.038, 14, 18)} Arial`, color: '#a0ffcf'
    }).setOrigin(0.5);

    this.add.text(width / 2, row(0.55), `📈 Трек будет набирать метрики ${POST_RELEASE_DAYS} дня`, {
      font: `bold ${fs(0.034, 13, 16)} Arial`, color: '#ffcc88', align: 'center'
    }).setOrigin(0.5);

    if (daysUntilReview > 0) {
      this.add.text(width / 2, row(0.67), `📝 Критики выскажутся через ${daysUntilReview} дн.`, {
        font: `${fs(0.032, 12, 15)} Arial`, color: '#c8b8ff', align: 'center'
      }).setOrigin(0.5);
    } else {
      this.add.text(width / 2, row(0.67), '📝 Критики уже обратили внимание!', {
        font: `${fs(0.032, 12, 15)} Arial`, color: '#9fe2b4', align: 'center'
      }).setOrigin(0.5);
    }

    this.add.text(width / 2, row(0.79), 'Каждый день прослушивания и фанаты будут расти.\nДеньги за трек придут после итоговой сводки.', {
      font: `${fs(0.028, 10, 13)} Arial`, color: '#a7a7bf', align: 'center', wordWrap: { width: cw - 40 }
    }).setOrigin(0.5);

    if (this.track.featArtistName && this.track.featPlayerRevenueShare !== undefined) {
      const playerShare = Math.round(this.track.featPlayerRevenueShare * 100);
      const artistShare = this.track.featArtistCutPercent ?? Math.max(0, 100 - playerShare);
      const synergy = this.track.featSynergyPercent ?? 0;
      this.add.text(width / 2, row(0.88), `🤝 Фит: синергия ${synergy}% • твоя доля ${playerShare}% / артист ${artistShare}%`, {
        font: `${fs(0.026, 10, 12)} Arial`, color: '#9fe2b4', align: 'center', wordWrap: { width: cw - 40 }
      }).setOrigin(0.5);
    } else if (this.track.result) {
      const grade = this.track.result.grade;
      const gradeColor: Record<string, string> = { S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444' };
      this.add.text(width / 2, row(0.88), `Качество: ${this.track.quality} • Грейд: ${grade}`, {
        font: `bold ${fs(0.032, 12, 15)} Arial`, color: gradeColor[grade] ?? '#fff'
      }).setOrigin(0.5);
    }

    // Buttons
    const btnsY = height - safeBottom;
    const btnGap = isMobile ? 6 : 12;
    const btn1W = isMobile ? Math.round(width * 0.42) : 180;
    const btn2W = isMobile ? Math.round(width * 0.44) : 160;

    const histBtn = this.add.text(width / 2 - btn1W / 2 - btnGap / 2, btnsY, '📋 История', {
      font: `${fs(0.034, 13, 16)} Arial`, color: '#aaa', backgroundColor: '#222233', padding: { x: 12, y: 8 }
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    histBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });

    const contBtn = this.add.text(width / 2 + btn2W / 2 + btnGap / 2, btnsY, '✓ В Хаб', {
      font: `${fs(0.034, 13, 16)} Arial`, color: '#000', backgroundColor: '#ff8844', padding: { x: 16, y: 8 }
    }).setOrigin(0, 1).setInteractive({ useHandCursor: true });
    contBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

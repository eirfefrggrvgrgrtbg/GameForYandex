/**
 * TrackReleasePanel — Phase A screen after drop.
 * Shows initial 10% metrics and post-release lifecycle info.
 */
import Phaser from 'phaser';
import type { ReleasedTrack } from '../core/TrackManager';
import { POST_RELEASE_DAYS } from '../data/TrackConfig';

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
    const cw = Math.min(width - 20, 600);
    const daysUntilReview = Math.max(0, this.reviewDueDay - this.track.day);
    this.add.rectangle(0, 0, width, height, 0x080915).setOrigin(0);

    // Title
    const title = this.add.text(width / 2, 36, '🎵 ТРЕК ДРОПНУТ!', {
      font: 'bold 24px Arial', color: '#ffb26b'
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, alpha: { from: 0, to: 1 }, duration: 420, ease: 'Sine.Out' });

    // Track name
    this.add.text(width / 2, 86, `"${this.track.name}"`, {
      font: 'bold 23px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, 116, 'Трек начинает набирать обороты. Результат придёт постепенно.', {
      font: '13px Arial', color: '#8fb8ff', align: 'center', wordWrap: { width: cw - 20 }
    }).setOrigin(0.5);

    // Main info card
    this.add.rectangle(width / 2, height / 2 + 10, cw, 290, 0x0f1122, 0.94)
      .setOrigin(0.5).setStrokeStyle(1, 0x333344);

    // Initial metrics
    this.add.text(width / 2, height / 2 - 90, 'Начальные показатели (10% от потенциала):', {
      font: '13px Arial', color: '#a3b7cf'
    }).setOrigin(0.5);

    const baselineValue = this.add.text(width / 2, height / 2 - 45, `👁 ${this.dropViews}`, {
      font: 'bold 38px Arial', color: '#9dd8ff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: baselineValue, scale: { from: 0.92, to: 1.05 }, yoyo: true, duration: 620 });

    // Fan and pop initial gains
    const initFans = this.track.accruedFanGain || 0;
    const initPop = this.track.accruedPopGain || 0;
    this.add.text(width / 2, height / 2 - 8, `👥 +${initFans}  ⭐ +${initPop}`, {
      font: '16px Arial', color: '#a0ffcf'
    }).setOrigin(0.5);

    // Post-release lifecycle info
    this.add.text(width / 2, height / 2 + 28, `📈 Трек будет набирать метрики ${POST_RELEASE_DAYS} дня`, {
      font: 'bold 15px Arial', color: '#ffcc88', align: 'center'
    }).setOrigin(0.5);

    // Critic delay
    if (daysUntilReview > 0) {
      this.add.text(width / 2, height / 2 + 56, `📝 Критики выскажутся через ${daysUntilReview} дн.`, {
        font: '14px Arial', color: '#c8b8ff', align: 'center'
      }).setOrigin(0.5);
    } else {
      this.add.text(width / 2, height / 2 + 56, '📝 Критики уже обратили внимание!', {
        font: '14px Arial', color: '#9fe2b4', align: 'center'
      }).setOrigin(0.5);
    }

    // Explanation
    this.add.text(width / 2, height / 2 + 90, 'Каждый день прослушивания и фанаты будут расти.\nДеньги за трек придут после итоговой сводки.', {
      font: '12px Arial', color: '#a7a7bf', align: 'center', wordWrap: { width: cw - 40 }
    }).setOrigin(0.5);

    if (this.track.featArtistName && this.track.featPlayerRevenueShare !== undefined) {
      const playerShare = Math.round(this.track.featPlayerRevenueShare * 100);
      const artistShare = this.track.featArtistCutPercent ?? Math.max(0, 100 - playerShare);
      const synergy = this.track.featSynergyPercent ?? 0;
      this.add.text(width / 2, height / 2 + 116, `🤝 Фит: синергия ${synergy}% • твоя доля ${playerShare}% / артист ${artistShare}%`, {
        font: '12px Arial', color: '#9fe2b4', align: 'center', wordWrap: { width: cw - 40 }
      }).setOrigin(0.5);
    }

    // Grade preview (small)
    if (this.track.result) {
      const grade = this.track.result.grade;
      const gradeColor: Record<string, string> = { S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444' };
      this.add.text(width / 2, height / 2 + 142, `Качество: ${this.track.quality} • Грейд: ${grade}`, {
        font: 'bold 14px Arial', color: gradeColor[grade] ?? '#fff'
      }).setOrigin(0.5);
    }

    // Buttons
    const histBtn = this.add.text(width / 2 - 88, height - 45, '📋 История', {
      font: '15px Arial', color: '#aaa', backgroundColor: '#222233', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setInteractive();
    histBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });

    const contBtn = this.add.text(width / 2 + 84, height - 45, '✓ В Хаб', {
      font: '15px Arial', color: '#000', backgroundColor: '#ff8844', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive();
    contBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

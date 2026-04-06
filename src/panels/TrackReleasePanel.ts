/**
 * TrackReleasePanel — Displays the results of a track release with excitement.
 */
import Phaser from 'phaser';
import type { ReleasedTrack } from '../core/TrackManager';
import type { TrackReleaseResult } from '../data/TrackConfig';

const GRADE_COLORS: Record<TrackReleaseResult['grade'], string> = {
  S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444'
};

const GRADE_BG: Record<TrackReleaseResult['grade'], number> = {
  S: 0x1a1400, A: 0x001a0a, B: 0x001020, C: 0x1a1000, F: 0x1a0000
};

export default class TrackReleasePanel extends Phaser.Scene {
  private track!: ReleasedTrack;
  private result!: TrackReleaseResult;

  constructor() {
    super('TrackReleasePanel');
  }

  init(data: { track: ReleasedTrack; result: TrackReleaseResult }) {
    this.track = data.track;
    this.result = data.result;
  }

  create() {
    const { width, height } = this.cameras.main;
    const r = this.result;
    const gradeColor = GRADE_COLORS[r.grade];
    const gradeBg = GRADE_BG[r.grade];

    // Background
    this.add.rectangle(0, 0, width, height, gradeBg).setOrigin(0);

    // Animated title
    const title = this.add.text(width / 2, -40, '🎵 РЕЛИЗ!', {
      font: 'bold 28px Arial', color: '#fff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 36, duration: 400, ease: 'Back.out' });

    // Track name
    this.add.text(width / 2, 70, `"${this.track.name}"`, {
      font: 'bold 22px Arial', color: gradeColor
    }).setOrigin(0.5);

    // Grade — big, animated
    const gradeText = this.add.text(width / 2, height / 2 - 60, r.grade, {
      font: 'bold 120px Arial', color: gradeColor, alpha: 0
    } as any).setOrigin(0.5);
    this.tweens.add({ targets: gradeText, alpha: 1, scale: 1.1, duration: 600, yoyo: true, hold: 300 });

    // Viral badge
    if (r.viralHit) {
      const viral = this.add.text(width / 2, height / 2 + 50, '🔥 ВИРУСНЫЙ ХИТ!', {
        font: 'bold 20px Arial', color: '#ff4488',
        backgroundColor: '#1a0011', padding: { x: 12, y: 6 }
      }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: viral, alpha: 1, delay: 600, duration: 400 });

      // Particle-like circles for viral
      for (let i = 0; i < 16; i++) {
        const cx = Math.random() * width;
        const cy = Math.random() * height;
        const circle = this.add.circle(cx, cy, 4 + Math.random() * 8, 0xff4488, 0);
        this.tweens.add({ targets: circle, alpha: 0.6, x: cx + (Math.random() - 0.5) * 80, y: cy - 50 - Math.random() * 80, duration: 1200 + Math.random() * 600, delay: 700 + i * 60, ease: 'Quad.out' });
      }
    }

    // Stats panel
    const statsY = height / 2 + 80;
    this.add.rectangle(width / 2, statsY + 80, width - 20, 180, 0x000000, 0.5)
      .setOrigin(0.5).setStrokeStyle(1, 0x333344);

    const formatNum = (n: number) => n >= 1000000 ? `${(n/1000000).toFixed(1)}M` : n >= 1000 ? `${(n/1000).toFixed(1)}K` : String(n);

    const stats = [
      { label: '👁 Просмотры', value: formatNum(r.views), color: '#88CCFF' },
      { label: '👥 Новые фанаты', value: `+${formatNum(r.fanGain)}`, color: '#00FF88' },
      { label: '⭐ Популярность', value: `+${r.popularityGain}`, color: '#FFD700' },
      { label: '💵 Доход', value: `+$${r.revenue}`, color: '#aaffaa' },
    ];

    stats.forEach((s, i) => {
      const row = i % 2;
      const col = Math.floor(i / 2);
      const x = col === 0 ? width * 0.28 : width * 0.72;
      const y = statsY + 28 + row * 58;

      this.add.text(x, y, s.label, { font: '11px Arial', color: '#777' }).setOrigin(0.5);
      const valBox = this.add.text(x, y + 20, s.value, { font: 'bold 18px Arial', color: s.color }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: valBox, alpha: 1, delay: 400 + i * 150, duration: 300 });
    });

    // Summary quote
    this.add.text(width / 2, statsY + 176, `"${r.summary}"`, {
      font: 'italic 13px Arial', color: '#888', wordWrap: { width: width - 30 }, align: 'center'
    }).setOrigin(0.5);

    // Buttons
    const histBtn = this.add.text(width / 2 - 80, height - 45, '📋 История', {
      font: '15px Arial', color: '#aaa', backgroundColor: '#222233', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setInteractive();
    histBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });

    const contBtn = this.add.text(width / 2 + 70, height - 45, '✓ Готово', {
      font: '15px Arial', color: '#000', backgroundColor: '#ff8844', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive();
    contBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

/**
 * TrackHistoryPanel — Shows all released tracks and the best track.
 */
import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import type { TrackReleaseResult } from '../data/TrackConfig';
import { GameStateManager } from '../core/GameStateManager';

const GRADE_COLORS: Record<TrackReleaseResult['grade'], string> = {
  S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444'
};

const STATUS_LABELS: Record<TrackReleaseResult['status'], string> = {
  flop: 'ПРОВАЛ',
  norm: 'НОРМА',
  hit: 'ХИТ',
};

const STATUS_COLORS: Record<TrackReleaseResult['status'], string> = {
  flop: '#ff5d73',
  norm: '#9fb3c8',
  hit: '#00ff88',
};

export default class TrackHistoryPanel extends Phaser.Scene {
  constructor() {
    super('TrackHistoryPanel');
  }

  create() {
    const { width, height } = this.cameras.main;
    const cw = Math.min(width - 16, 600);
    const cx = (width - cw) / 2;
    const currentDay = GameStateManager.getInstance().getState().day;
    const tm = TrackManager.getInstance();
    const tracks = tm.getAllTracks().slice().reverse(); // newest first
    const best = tm.getBestTrack();

    // Background
    this.add.rectangle(0, 0, width, height, 0x050510, 0.8).setOrigin(0);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0510, 0x1f0f33, 0x180b29, 0x05020a, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    this.add.text(width / 2, 22, '📋 МОИ ТРЕКИ', {
      font: 'bold 20px Arial', color: '#8844ff'
    }).setOrigin(0.5);

    // Close
    const close = this.add.text(cx + cw - 16, 14, '✕', {
      font: 'bold 22px Arial', color: '#555'
    }).setOrigin(1, 0).setInteractive();
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    // Best track banner
    if (best?.result) {
      const bestResult = best.result;
      const bColor = GRADE_COLORS[bestResult.grade];
      this.add.rectangle(width / 2, 56, cw, 44, 0x111122).setOrigin(0.5)
        .setStrokeStyle(2, 0xffd700);
      this.add.text(16, 44, '🏆 ЛУЧШИЙ ТРЕК:', { font: '11px Arial', color: '#aaa' });
      this.add.text(16, 58, `"${best.name}"`, { font: 'bold 14px Arial', color: bColor });
      this.add.text(cx + cw - 8, 58, `${bestResult.grade} | ${bestResult.criticScore}/50 | ${STATUS_LABELS[bestResult.status]}`, {
        font: 'bold 13px Arial', color: bColor
      }).setOrigin(1, 0);
    }

    // Track list
    if (tracks.length === 0) {
      this.add.text(width / 2, height / 2, 'Треки ещё не выпущены.\nЗайди в Студию и начни!', {
        font: '16px Arial', color: '#555', align: 'center'
      }).setOrigin(0.5);
    }

    const startY = best ? 90 : 56;
    const rowH = 68;
    const visibleRows = Math.floor((height - startY - 60) / rowH);

    tracks.slice(0, visibleRows).forEach((track, i) => {
      const y = startY + i * rowH;
      const r = track.result;
      const gc = r ? GRADE_COLORS[r.grade] : '#9fb3c8';
      const isBest = track.id === tm.getBestTrack()?.id;

      // Row bg
      this.add.rectangle(width / 2, y + rowH / 2 - 4, cw, rowH - 6,
        isBest ? 0x111100 : 0x0d0d1e
      ).setOrigin(0.5).setStrokeStyle(1, isBest ? 0xffd700 : 0x222233);

      // Grade badge
      this.add.text(26, y + 8, r ? r.grade : '…', {
        font: 'bold 28px Arial', color: gc
      }).setOrigin(0.5);

      // Name + Day
      this.add.text(48, y + 8, `"${track.name}"`, { font: 'bold 13px Arial', color: '#fff' });
      this.add.text(48, y + 26, `День ${track.day}`, { font: '11px Arial', color: '#555' });

      // Stats
      const fmtV = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(1)}K` : String(v);
      if (track.postReleaseComplete && r) {
        this.add.text(cx + cw - 6, y + 8, `👁 ${fmtV(r.views)}`, { font: '12px Arial', color: '#88CCFF' }).setOrigin(1, 0);
        this.add.text(cx + cw - 6, y + 26, `${r.grade} | ${r.criticScore}/50 | ${STATUS_LABELS[r.status]}`, { font: '12px Arial', color: STATUS_COLORS[r.status] }).setOrigin(1, 0);
        this.add.text(cx + cw - 6, y + 46, `💵 +$${track.accruedRevenue || r.revenue} | 👥 +${fmtV(track.accruedFanGain || r.fanGain)}`, { font: '11px Arial', color: '#aaffaa' }).setOrigin(1, 0);
      } else {
        const daysLeft = Math.max(0, 4 - track.postReleaseDay);
        const daysUntilReview = Math.max(0, track.reviewDueDay - currentDay);
        this.add.text(cx + cw - 6, y + 8, `👁 ${fmtV(track.currentViews)}`, { font: '12px Arial', color: '#88CCFF' }).setOrigin(1, 0);
        const statusLine = daysUntilReview > 0
          ? `📈 День ${track.postReleaseDay + 1}/4 | ревью ${daysUntilReview} дн.`
          : `📈 День ${track.postReleaseDay + 1}/4 | осталось ${daysLeft} дн.`;
        this.add.text(cx + cw - 6, y + 26, statusLine, { font: '12px Arial', color: '#ffcc88' }).setOrigin(1, 0);
        this.add.text(cx + cw - 6, y + 46, `Набирает обороты...`, { font: '11px Arial', color: '#9999aa' }).setOrigin(1, 0);
      }

      if (r?.viralHit) {
        this.add.text(48, y + 46, '🔥 ВИРУС', { font: '11px Arial', color: '#ff4488' });
      }
    });

    if (tracks.length > visibleRows) {
      this.add.text(width / 2, height - 50, `...ещё ${tracks.length - visibleRows} тр.`, {
        font: '12px Arial', color: '#444'
      }).setOrigin(0.5);
    }

    // New track button
    const newBtn = this.add.text(width / 2, height - 24, '+ Новый трек', {
      font: '15px Arial', color: '#000', backgroundColor: '#ff8844', padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive();
    newBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackBuilderPanel');
    });
  }
}

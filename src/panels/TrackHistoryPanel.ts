/**
 * TrackHistoryPanel — Shows all released tracks and the best track.
 */
import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import type { TrackReleaseResult } from '../data/TrackConfig';

const GRADE_COLORS: Record<TrackReleaseResult['grade'], string> = {
  S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444'
};

export default class TrackHistoryPanel extends Phaser.Scene {
  constructor() {
    super('TrackHistoryPanel');
  }

  create() {
    const { width, height } = this.cameras.main;
    const tm = TrackManager.getInstance();
    const tracks = tm.getAllTracks().slice().reverse(); // newest first
    const best = tm.getBestTrack();

    // Background
    this.add.rectangle(0, 0, width, height, 0x050510).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0x8844ff).setOrigin(0.5, 0);

    // Header
    this.add.text(width / 2, 22, '📋 МОИ ТРЕКИ', {
      font: 'bold 20px Arial', color: '#8844ff'
    }).setOrigin(0.5);

    // Close
    const close = this.add.text(width - 16, 14, '✕', {
      font: 'bold 22px Arial', color: '#555'
    }).setOrigin(1, 0).setInteractive();
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    // Best track banner
    if (best) {
      const bColor = GRADE_COLORS[best.result.grade];
      this.add.rectangle(width / 2, 56, width - 16, 44, 0x111122).setOrigin(0.5)
        .setStrokeStyle(2, 0xffd700);
      this.add.text(16, 44, '🏆 ЛУЧШИЙ ТРЕК:', { font: '11px Arial', color: '#aaa' });
      this.add.text(16, 58, `"${best.name}"`, { font: 'bold 14px Arial', color: bColor });
      this.add.text(width - 16, 58, `${best.result.grade} | 👁${(best.result.views/1000).toFixed(1)}K`, {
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
      const gc = GRADE_COLORS[r.grade];
      const isBest = track.id === tm.getBestTrack()?.id;

      // Row bg
      this.add.rectangle(width / 2, y + rowH / 2 - 4, width - 16, rowH - 6,
        isBest ? 0x111100 : 0x0d0d1e
      ).setOrigin(0.5).setStrokeStyle(1, isBest ? 0xffd700 : 0x222233);

      // Grade badge
      this.add.text(26, y + 8, r.grade, {
        font: 'bold 28px Arial', color: gc
      }).setOrigin(0.5);

      // Name + Day
      this.add.text(48, y + 8, `"${track.name}"`, { font: 'bold 13px Arial', color: '#fff' });
      this.add.text(48, y + 26, `День ${track.day}`, { font: '11px Arial', color: '#555' });

      // Stats
      const fmtV = (v: number) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(1)}K` : String(v);
      this.add.text(width - 14, y + 8, `👁 ${fmtV(r.views)}`, { font: '12px Arial', color: '#88CCFF' }).setOrigin(1, 0);
      this.add.text(width - 14, y + 26, `👥 +${fmtV(r.fanGain)}`, { font: '12px Arial', color: '#00FF88' }).setOrigin(1, 0);
      this.add.text(width - 14, y + 46, `💵 +$${r.revenue}`, { font: '11px Arial', color: '#aaffaa' }).setOrigin(1, 0);

      if (r.viralHit) {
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

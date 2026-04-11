/**
 * TrackSummaryPanel — Final summary after post-release cycle completes.
 * Shows total metrics, critic reaction, and processes payout.
 */
import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';

export default class TrackSummaryPanel extends Phaser.Scene {
  private trackId = '';

  constructor() {
    super('TrackSummaryPanel');
  }

  init(data: { trackId: string }) {
    this.trackId = data.trackId;
  }

  create() {
    const { width, height } = this.cameras.main;
    const cw = Math.min(width - 20, 600);
    const tm = TrackManager.getInstance();
    const track = tm.getTrackById(this.trackId);

    if (!track || !track.result) {
      this.showError(width, height);
      return;
    }

    const result = track.result;
    const hasPayout = track.pendingPayout && track.accruedRevenue > 0;

    // Background
    this.add.rectangle(0, 0, width, height, 0x050810, 0.97).setOrigin(0);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0818, 0x1a0f33, 0x130b22, 0x050208, 1);
    bg.fillRect(0, 0, width, height);

    // Accent line
    this.add.rectangle(width / 2, 0, width, 4, 0x00e676).setOrigin(0.5, 0);

    // Title
    this.add.text(width / 2, 32, '📊 ИТОГОВАЯ СВОДКА', {
      font: 'bold 22px Arial', color: '#00e676'
    }).setOrigin(0.5);

    this.add.text(width / 2, 60, `Пост-релизный цикл завершён`, {
      font: '13px Arial', color: '#8fb8ff'
    }).setOrigin(0.5);

    // Track name
    this.add.text(width / 2, 92, `"${track.name}"`, {
      font: 'bold 20px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    // Grade badge
    const gradeColors: Record<string, number> = {
      S: 0xFFD700, A: 0x00FF88, B: 0x88CCFF, C: 0xFFAA00, F: 0xFF4444
    };
    const gradeTextColors: Record<string, string> = {
      S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444'
    };
    const gradeColor = gradeColors[result.grade] ?? 0xFFFFFF;
    const gradeTextColor = gradeTextColors[result.grade] ?? '#FFFFFF';

    this.add.circle(width / 2, 140, 28, gradeColor, 0.15).setStrokeStyle(2, gradeColor, 0.8);
    this.add.text(width / 2, 140, result.grade, {
      font: 'bold 28px Arial', color: gradeTextColor
    }).setOrigin(0.5);

    // Main metrics card
    const cardY = 185;
    const cardH = 216;
    this.add.rectangle(width / 2, cardY + cardH / 2, cw, cardH, 0x111325, 0.94)
      .setOrigin(0.5).setStrokeStyle(1.5, 0x3f3f66, 0.9);

    const leftX = width / 2 - cw / 2 + 24;
    const rightX = width / 2 + cw / 2 - 24;

    // Views
    this.add.text(leftX, cardY + 20, '👁 Прослушивания', {
      font: '13px Arial', color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 20, this.fmtViews(track.accruedViews), {
      font: 'bold 18px Arial', color: '#9dd8ff'
    }).setOrigin(1, 0);

    // Fans
    this.add.text(leftX, cardY + 54, '👥 Новые фанаты', {
      font: '13px Arial', color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 54, `+${this.fmtViews(track.accruedFanGain)}`, {
      font: 'bold 18px Arial', color: '#a0ffcf'
    }).setOrigin(1, 0);

    // Popularity
    this.add.text(leftX, cardY + 88, '⭐ Популярность', {
      font: '13px Arial', color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 88, `+${track.accruedPopGain}`, {
      font: 'bold 18px Arial', color: '#ffd166'
    }).setOrigin(1, 0);

    // Revenue
    this.add.text(leftX, cardY + 122, '💵 Доход', {
      font: '13px Arial', color: '#a3b7cf'
    });
    const revenueText = hasPayout ? `$${track.accruedRevenue}` : 'не монетизирован';
    const revenueColor = hasPayout ? '#88ffaa' : '#777';
    this.add.text(rightX, cardY + 122, revenueText, {
      font: 'bold 18px Arial', color: revenueColor
    }).setOrigin(1, 0);

    if (track.featArtistName && track.featPlayerRevenueShare !== undefined) {
      const playerShare = Math.round(track.featPlayerRevenueShare * 100);
      const artistShare = track.featArtistCutPercent ?? Math.max(0, 100 - playerShare);
      const synergy = track.featSynergyPercent ?? 0;
      this.add.text(leftX, cardY + 146, `🤝 Синергия ${synergy}% • твоя доля ${playerShare}% / артист ${artistShare}%`, {
        font: '12px Arial', color: '#9fe2b4'
      });
    }

    // Status
    const statusLabels: Record<string, string> = { flop: 'ПРОВАЛ', norm: 'НОРМА', hit: 'ХИТ' };
    const statusColors: Record<string, string> = { flop: '#ff5d73', norm: '#9fb3c8', hit: '#00ff88' };
    this.add.text(leftX, cardY + 168, 'Статус:', {
      font: '13px Arial', color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 168, statusLabels[result.status] ?? '—', {
      font: 'bold 18px Arial', color: statusColors[result.status] ?? '#fff'
    }).setOrigin(1, 0);

    this.add.text(leftX, cardY + 192, 'Вердикт:', {
      font: '12px Arial', color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 192, result.verdict ?? '—', {
      font: 'bold 12px Arial', color: '#d7ffe8'
    }).setOrigin(1, 0);

    // Critic reaction
    const criticY = cardY + cardH + 18;
    if (track.criticReaction) {
      this.add.text(width / 2, criticY, `"${track.criticReaction}"`, {
        font: 'italic 13px Arial', color: '#e7b7ff', align: 'center',
        wordWrap: { width: cw - 30 }
      }).setOrigin(0.5);
    }

    if (result.insights && result.insights.length > 0) {
      this.add.text(width / 2, criticY + 26, `Причины: ${result.insights.slice(0, 2).join(' | ')}`, {
        font: '11px Arial', color: '#b8c5e8', align: 'center', wordWrap: { width: cw - 24 }
      }).setOrigin(0.5);
    }

    // Viral badge
    if (result.viralHit) {
      this.add.text(width / 2, criticY + 52, '🔥 ВИРУСНЫЙ ХИТ!', {
        font: 'bold 14px Arial', color: '#ff4488'
      }).setOrigin(0.5);
    }

    // Payout button or notification
    const btnY = height - 60;
    if (hasPayout) {
      const payoutBtn = this.add.text(width / 2, btnY, `💰 ПОЛУЧИТЬ $${track.accruedRevenue}`, {
        font: 'bold 18px Arial', color: '#0b0b0b', backgroundColor: '#00e676',
        padding: { x: 24, y: 12 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      payoutBtn.on('pointerover', () => payoutBtn.setBackgroundColor('#33ff99'));
      payoutBtn.on('pointerout', () => payoutBtn.setBackgroundColor('#00e676'));
      payoutBtn.on('pointerdown', () => {
        const payoutResult = tm.consumePayout(this.trackId);
        if (payoutResult) {
          const gsm = GameStateManager.getInstance();
          const state = gsm.getState();
          state.money += payoutResult.amount;
          gsm.save();
        }

        this.tweens.add({
          targets: payoutBtn,
          scale: 0.95, yoyo: true, duration: 100,
          onComplete: () => {
            this.scene.stop();
            this.scene.resume('HubScene');
          }
        });
      });
    } else {
      const closeBtn = this.add.text(width / 2, btnY, '✓ Закрыть', {
        font: '16px Arial', color: '#0b0b0b', backgroundColor: '#ff8844',
        padding: { x: 20, y: 10 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      closeBtn.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });
    }
  }

  private showError(width: number, height: number) {
    this.add.rectangle(0, 0, width, height, 0x05050a, 0.95).setOrigin(0);
    this.add.text(width / 2, height / 2 - 20, 'Сводка недоступна', {
      font: 'bold 22px Arial', color: '#ffb4b4'
    }).setOrigin(0.5);

    const close = this.add.text(width / 2, height / 2 + 40, 'Вернуться', {
      font: '16px Arial', color: '#0b0b0b', backgroundColor: '#ff8844',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private fmtViews(v: number): string {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
    return String(v);
  }
}

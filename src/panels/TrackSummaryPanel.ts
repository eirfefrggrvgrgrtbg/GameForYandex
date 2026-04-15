/**
 * TrackSummaryPanel — Final summary after post-release cycle completes.
 * Shows total metrics, critic reaction, and processes payout.
 */
import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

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
    const isCompact = RS.isMobile(width) || height < 700;

    // Background
    this.add.rectangle(0, 0, width, height, 0x050810, 0.97).setOrigin(0);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0818, 0x1a0f33, 0x130b22, 0x050208, 1);
    bg.fillRect(0, 0, width, height);

    // Accent line
    this.add.rectangle(width / 2, 0, width, 4, 0x00e676).setOrigin(0.5, 0);

    // Title
    const titleY = isCompact ? 18 : 32;
    this.add.text(width / 2, titleY, '📊 ИТОГОВАЯ СВОДКА', {
      font: `bold ${isCompact ? 18 : 22}px Arial`, color: '#00e676'
    }).setOrigin(0.5);

    const subY = isCompact ? 38 : 60;
    this.add.text(width / 2, subY, `Пост-релизный цикл завершён`, {
      font: `${isCompact ? 11 : 13}px Arial`, color: '#8fb8ff'
    }).setOrigin(0.5);

    // Track name
    const nameY = isCompact ? 56 : 92;
    this.add.text(width / 2, nameY, `"${track.name}"`, {
      font: `bold ${isCompact ? 16 : 20}px Arial`, color: '#ffffff',
      wordWrap: { width: cw - 20 },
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

    const gradeY = isCompact ? nameY + 28 : 140;
    const gradeR = isCompact ? 20 : 28;
    this.add.circle(width / 2, gradeY, gradeR, gradeColor, 0.15).setStrokeStyle(2, gradeColor, 0.8);
    this.add.text(width / 2, gradeY, result.grade, {
      font: `bold ${isCompact ? 20 : 28}px Arial`, color: gradeTextColor
    }).setOrigin(0.5);

    // Main metrics card
    const cardY = isCompact ? gradeY + gradeR + 10 : 185;
    const rowGap = isCompact ? 32 : 34;
    const cardH = isCompact ? rowGap * 5 + 30 : 216;
    this.add.rectangle(width / 2, cardY + cardH / 2, cw, cardH, 0x111325, 0.94)
      .setOrigin(0.5).setStrokeStyle(1.5, 0x3f3f66, 0.9);

    const leftX = width / 2 - cw / 2 + 24;
    const rightX = width / 2 + cw / 2 - 24;
    const labelFs = isCompact ? 11 : 13;
    const valueFs = isCompact ? 14 : 18;

    // Views
    this.add.text(leftX, cardY + 12, '👁 Прослушивания', {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 12, this.fmtViews(track.accruedViews), {
      font: `bold ${valueFs}px Arial`, color: '#9dd8ff'
    }).setOrigin(1, 0);

    // Fans
    this.add.text(leftX, cardY + 12 + rowGap, '👥 Новые фанаты', {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 12 + rowGap, `+${this.fmtViews(track.accruedFanGain)}`, {
      font: `bold ${valueFs}px Arial`, color: '#a0ffcf'
    }).setOrigin(1, 0);

    // Popularity
    this.add.text(leftX, cardY + 12 + rowGap * 2, '⭐ Популярность', {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 12 + rowGap * 2, `+${track.accruedPopGain}`, {
      font: `bold ${valueFs}px Arial`, color: '#ffd166'
    }).setOrigin(1, 0);

    // Revenue
    this.add.text(leftX, cardY + 12 + rowGap * 3, '💵 Доход', {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    const revenueText = hasPayout ? `$${track.accruedRevenue}` : 'не монетизирован';
    const revenueColor = hasPayout ? '#88ffaa' : '#777';
    this.add.text(rightX, cardY + 12 + rowGap * 3, revenueText, {
      font: `bold ${valueFs}px Arial`, color: revenueColor
    }).setOrigin(1, 0);

    if (track.featArtistName && track.featPlayerRevenueShare !== undefined) {
      const playerShare = Math.round(track.featPlayerRevenueShare * 100);
      const artistShare = track.featArtistCutPercent ?? Math.max(0, 100 - playerShare);
      const synergy = track.featSynergyPercent ?? 0;
      this.add.text(leftX, cardY + 12 + rowGap * 4, `🤝 ${synergy}% • ${playerShare}%/${artistShare}%`, {
        font: `${Math.max(9, labelFs - 1)}px Arial`, color: '#9fe2b4',
        wordWrap: { width: cw - 32 },
      });
    }

    // Status
    const statusLabels: Record<string, string> = { flop: I18n.t(I18n.t('ПРОВАЛ')), norm: I18n.t(I18n.t('НОРМА')), hit: I18n.t(I18n.t('ХИТ')) };
    const statusColors: Record<string, string> = { flop: '#ff5d73', norm: '#9fb3c8', hit: '#00ff88' };
    const statusRowIdx = track.featArtistName ? 5 : 4;
    this.add.text(leftX, cardY + 12 + rowGap * statusRowIdx, I18n.t(I18n.t('Статус:')), {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 12 + rowGap * statusRowIdx, statusLabels[result.status] ?? '—', {
      font: `bold ${valueFs}px Arial`, color: statusColors[result.status] ?? '#fff'
    }).setOrigin(1, 0);

    this.add.text(leftX, cardY + 14 + rowGap * (statusRowIdx + 1), I18n.t(I18n.t('Вердикт:')), {
      font: `${labelFs}px Arial`, color: '#a3b7cf'
    });
    this.add.text(rightX, cardY + 14 + rowGap * (statusRowIdx + 1), result.verdict ?? '—', {
      font: `bold ${Math.max(10, labelFs)}px Arial`, color: '#d7ffe8',
      wordWrap: { width: cw / 2 - 10 },
    }).setOrigin(1, 0);

    // Critic reaction
    const criticY = cardY + cardH + (isCompact ? 10 : 18);
    if (track.criticReaction) {
      this.add.text(width / 2, criticY, `"${track.criticReaction}"`, {
        font: `italic ${isCompact ? 11 : 13}px Arial`, color: '#e7b7ff', align: 'center',
        wordWrap: { width: cw - 30 }
      }).setOrigin(0.5);
    }

    if (result.insights && result.insights.length > 0) {
      this.add.text(width / 2, criticY + (isCompact ? 20 : 26), `Причины: ${result.insights.slice(0, 2).join(' | ')}`, {
        font: `${isCompact ? 10 : 11}px Arial`, color: '#b8c5e8', align: 'center', wordWrap: { width: cw - 24 }
      }).setOrigin(0.5);
    }

    // Viral badge
    if (result.viralHit) {
      this.add.text(width / 2, criticY + (isCompact ? 36 : 48), '🔥 ВИРУСНЫЙ ХИТ!', {
        font: `bold ${isCompact ? 12 : 14}px Arial`, color: '#ff4488'
      }).setOrigin(0.5);
    }

    // Rewarded Ad Button
    const btnY = height - Math.max(46, Math.round(height * 0.075));
    const adBtnY = btnY - Math.max(45, Math.round(height * 0.065));

    this.offerRewardedPayoutBonus(track, hasPayout);

    // Payout button or notification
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
    this.add.text(width / 2, height / 2 - 20, I18n.t(I18n.t('Сводка недоступна')), {
      font: 'bold 22px Arial', color: '#ffb4b4'
    }).setOrigin(0.5);

    const close = this.add.text(width / 2, height / 2 + 40, I18n.t(I18n.t('Вернуться')), {
      font: '16px Arial', color: '#0b0b0b', backgroundColor: '#ff8844',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private offerRewardedPayoutBonus(track: NonNullable<ReturnType<TrackManager['getTrackById']>>, hasPayout: boolean) {
    if (!hasPayout || track.adBoostedSummary || track.accruedRevenue <= 0) {
      return;
    }

    const baseAmount = track.accruedRevenue;

    this.time.delayedCall(160, () => {
      if (!this.scene.isActive('TrackSummaryPanel') || this.scene.isActive('ResultRewardModal')) {
        return;
      }

      this.scene.launch('ResultRewardModal', {
        title: I18n.t(I18n.t('Итоги релиза')),
        baseRewardLines: [
          `Выплата за трек готова: $${baseAmount}`,
          `Прослушивания: ${this.fmtViews(track.accruedViews)} | Фанаты: +${this.fmtViews(track.accruedFanGain)}`,
        ],
        adDescription: 'Это необязательная реклама. Выплату можно забрать без просмотра.',
        adButtonText: `Смотреть рекламу: удвоить выплату за трек +$${baseAmount}`,
        continueText: I18n.t(I18n.t('Продолжить без рекламы')),
        onReward: () => {
          if (track.adBoostedSummary) {
            return;
          }
          track.adBoostedSummary = true;
          track.accruedRevenue += baseAmount;
          GameStateManager.getInstance().save();
          this.scene.restart({ trackId: this.trackId });
        },
      });
      this.scene.bringToTop('ResultRewardModal');
    });
  }

  private fmtViews(v: number): string {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
    return String(v);
  }
}

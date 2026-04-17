import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { I18n } from '../i18n/I18n';

export default class TrackReviewPanel extends Phaser.Scene {
  private trackId = '';

  constructor() {
    super('TrackReviewPanel');
  }

  init(data: { trackId: string }) {
    this.trackId = data.trackId;
  }

  create() {
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const safeB  = Math.max(52, Math.round(height * 0.082));
    const inset  = Math.max(12, Math.round(width * 0.036));
    const cardW  = width - inset * 2;
    const cardX  = inset;

    const track = TrackManager.getInstance().getTrackById(this.trackId);
    if (!track || !track.result) {
      this.add.rectangle(0, 0, width, height, 0x05050a, 0.95).setOrigin(0);
      this.add.text(cx, height / 2 - 20, I18n.t('Ревью недоступно'), {
        font: 'bold 22px Arial', color: '#ffb4b4'
      }).setOrigin(0.5);
      const close = this.add.text(cx, height / 2 + 40, I18n.t('Вернуться'), {
        font: '16px Arial', color: '#0b0b0b', backgroundColor: '#ff8844', padding: { x: 20, y: 10 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      close.on('pointerdown', () => { this.scene.stop(); this.scene.resume('HubScene'); });
      return;
    }

    const result = track.result;
    const stage  = GameStateManager.getInstance().getState().stage;
    const criticReaction = track.criticReaction ?? this.getFallbackCriticText(result.criticScore);
    const statusLabels: Record<'flop' | 'norm' | 'hit', string> = { flop: I18n.t('ПРОВАЛ'), norm: I18n.t('НОРМА'), hit: I18n.t('ХИТ') };

    // ── Background ───────────────────────────────────────────────────
    this.add.rectangle(0, 0, width, height, 0x060814, 0.97).setOrigin(0);
    this.add.rectangle(cx, 0, width, 4, 0xff8844).setOrigin(0.5, 0);

    // ── Header ───────────────────────────────────────────────────────
    const hFs   = Phaser.Math.Clamp(Math.round(width * 0.052), 17, 22);
    const subFs = Phaser.Math.Clamp(Math.round(width * 0.030), 10, 13);
    const titleY = Math.round(height * 0.033);
    this.add.text(cx, titleY, 'ЛЕНТА КРИТИКОВ', {
      font: `bold ${hFs}px Arial`, color: '#ffb26b'
    }).setOrigin(0.5);

    const subtitle = stage >= 3
      ? `Индустрия обсуждает: "${track.name}"`
      : `Критики заметили: "${track.name}"`;
    this.add.text(cx, titleY + hFs + 5, subtitle, {
      font: `${subFs}px Arial`, color: '#cccccc', align: 'center',
      wordWrap: { width: cardW }
    }).setOrigin(0.5);

    // ── Main card ────────────────────────────────────────────────────
    const cardTop = Math.round(height * 0.115);
    const cardBot = height - safeB - Math.round(height * 0.065);
    const cH      = cardBot - cardTop;
    this.add.rectangle(cx, cardTop + cH / 2, cardW, cH, 0x0e1020, 0.96)
      .setOrigin(0.5).setStrokeStyle(1.5, 0x3f3f66, 0.9);

    // ── Breakdown rows (two-line: label+score / bar) ─────────────────
    const labelFs = Phaser.Math.Clamp(Math.round(width * 0.028), 10, 12);
    const scoreFs = Phaser.Math.Clamp(Math.round(width * 0.034), 12, 14);
    const barH    = Math.max(7, Math.round(height * 0.011));
    const rowH    = labelFs + barH + 14;

    const rows = [
      { label: I18n.t('РИФМЫ / ОБРАЗЫ'),             value: result.criticBreakdown?.rhymesImagery       ?? 0, color: '#8ecae6' },
      { label: I18n.t('СТРУКТУРА / РИТМИКА'),         value: result.criticBreakdown?.structureRhythm     ?? 0, color: '#7de2d1' },
      { label: I18n.t('РЕАЛИЗАЦИЯ СТИЛЯ'),            value: result.criticBreakdown?.styleImplementation ?? 0, color: '#ffd166' },
      { label: I18n.t('ИНДИВИДУАЛЬНОСТЬ / ХАРИЗМА'),  value: result.criticBreakdown?.individualityCharisma ?? 0, color: '#ef476f' },
      { label: I18n.t('АТМОСФЕРА / ВАЙБ'),            value: result.criticBreakdown?.atmosphereVibe      ?? 0, color: '#c77dff' },
    ];

    const rowsTop   = cardTop + Math.round(cH * 0.045);
    const barInnerW = cardW - 32;

    rows.forEach((row, i) => {
      const ry   = rowsTop + i * rowH;
      const barY = ry + labelFs + 3;

      // Label (left, top)
      this.add.text(cardX + 16, ry, row.label, {
        font: `bold ${labelFs}px Arial`, color: '#d4d7f1'
      }).setOrigin(0, 0);

      // Score badge (right, top)
      this.add.text(cardX + cardW - 16, ry, `${row.value}/10`, {
        font: `bold ${scoreFs}px Arial`, color: row.color
      }).setOrigin(1, 0);

      // Bar background (full inner width)
      this.add.rectangle(cardX + 16, barY, barInnerW, barH, 0x1c2040, 0.95).setOrigin(0, 0);

      // Bar fill (animated)
      const fillW = Math.max(barH, Math.round((row.value / 10) * barInnerW));
      const fill  = this.add.rectangle(
        cardX + 16, barY, fillW, barH,
        Phaser.Display.Color.HexStringToColor(row.color).color, 0.95
      ).setOrigin(0, 0).setScale(0, 1);
      this.tweens.add({ targets: fill, scaleX: 1, duration: 300, delay: 150 + i * 110, ease: 'Sine.Out' });
    });

    // ── Stats section ────────────────────────────────────────────────
    let yc = rowsTop + rows.length * rowH + Math.round(cH * 0.03);
    this.add.rectangle(cx, yc, cardW - 24, 1, 0x3a3f5c, 0.8).setOrigin(0.5, 0);
    yc += 10;

    const totFs  = Phaser.Math.Clamp(Math.round(width * 0.042), 14, 18);
    const sFs    = Phaser.Math.Clamp(Math.round(width * 0.030), 10, 13);

    this.add.text(cx, yc, `ОЦЕНКА КРИТИКОВ: ${result.criticScore}/50`, {
      font: `bold ${totFs}px Arial`, color: '#ffcc88'
    }).setOrigin(0.5, 0);
    yc += totFs + 7;

    const verdict = result.verdict ?? this.getFallbackVerdict(result.criticScore);
    this.add.text(cx, yc, `Вердикт: ${result.grade} • ${verdict}`, {
      font: `bold ${sFs}px Arial`, color: '#a0ffcf'
    }).setOrigin(0.5, 0);
    yc += sFs + 5;

    const isComplete  = track.postReleaseComplete;
    const metricsLbl  = isComplete ? 'Итого' : 'Текущие';
    this.add.text(cx, yc,
      `${statusLabels[result.status]}  •  ${metricsLbl}: 👁 ${this.fmtViews(track.accruedViews)}  👥 +${track.accruedFanGain}  ⭐ +${track.accruedPopGain}`,
      { font: `${sFs}px Arial`, color: '#9fd6ff', align: 'center', wordWrap: { width: cardW - 32 } }
    ).setOrigin(0.5, 0);
    yc += sFs * 2 + 4;

    this.add.text(cx, yc, `"${criticReaction}"`, {
      font: `italic ${sFs}px Arial`, color: '#e7b7ff', align: 'center',
      wordWrap: { width: cardW - 40 }
    }).setOrigin(0.5, 0);
    yc += sFs * 2 + 6;

    const insights = (result.insights && result.insights.length > 0)
      ? result.insights.slice(0, 2)
      : this.getFallbackInsights(result.criticScore);
    const adAreaTop = cardBot - 34;
    if (yc + sFs * 3 < adAreaTop - 4) {
      this.add.text(cardX + 16, yc, `• ${insights.join('\n• ')}`, {
        font: `${Math.round(sFs * 0.87)}px Arial`, color: '#c9d0f1',
        align: 'left', wordWrap: { width: cardW - 40 }
      }).setOrigin(0, 0);
    }

    // ── Ad button ────────────────────────────────────────────────────
    if (!track.adBoosted) {
      const adBtn = this.add.text(cx, adAreaTop, '📢 Рекламный буст ×1.5  [РЕКЛАМА]', {
        font: `bold ${sFs}px Arial`, color: '#0b0b0b',
        backgroundColor: '#ffd166', padding: { x: 12, y: 7 },
      }).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      adBtn.on('pointerdown', () => {
        adBtn.disableInteractive();
        const adResult = TrackManager.getInstance().applyReleaseAdBoost(this.trackId);
        UIFactory.createFeedbackToast(
          this, cx, height - safeB - 10,
          adResult.ok ? I18n.t('РЕКЛАМНЫЙ БУСТ ×1.5') : I18n.t('РЕКЛАМНЫЙ БУСТ'),
          adResult.message, !adResult.ok,
        );
        if (adResult.ok) {
          this.time.delayedCall(600, () => this.scene.restart({ trackId: this.trackId }));
        }
      });
    } else {
      this.add.text(cx, adAreaTop, '✅ Рекламный буст применён (×1.5)', {
        font: `${sFs}px Arial`, color: '#9fe2b4'
      }).setOrigin(0.5, 0.5);
    }

    // ── Buttons ──────────────────────────────────────────────────────
    const btnY   = height - safeB;
    const btnFs  = Phaser.Math.Clamp(Math.round(width * 0.036), 13, 15);

    const historyBtn = this.add.text(cx - 6, btnY, '📋 История', {
      font: `${btnFs}px Arial`, color: '#aaaaaa',
      backgroundColor: '#1e2133', padding: { x: 12, y: 10 }
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    historyBtn.on('pointerdown', () => { this.scene.stop(); this.scene.launch('TrackHistoryPanel'); });

    const closeBtn = this.add.text(cx + 6, btnY, '✓ Продолжить', {
      font: `bold ${btnFs}px Arial`, color: '#0b0b0b',
      backgroundColor: '#ff8844', padding: { x: 12, y: 10 }
    }).setOrigin(0, 1).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => { this.scene.stop(); this.scene.resume('HubScene'); });
  }

  private getFallbackCriticText(criticScore: number): string {
    const percent = (criticScore / 50) * 100;
    if (percent < 20) return 'Звучит как запись на тапок. Тебе лучше вернуться к домашке.';
    if (percent < 40) return 'Биты мимо, флоу деревянный. Но амбиции есть.';
    if (percent < 60) return 'Слушать можно, но забудется через минуту. Средняк.';
    if (percent < 80) return 'А вот это уже уровень. Местами качает очень сильно.';
    return 'Бэнгер. Идеальное сведение и сумасшедшая харизма.';
  }

  private getFallbackVerdict(criticScore: number): string {
    if (criticScore >= 48) return 'ХИТ / ПОЧТИ ИДЕАЛ';
    if (criticScore >= 43) return 'ОЧЕНЬ СИЛЬНЫЙ РЕЛИЗ';
    if (criticScore >= 35) return 'ХОРОШИЙ РЕЛИЗ';
    if (criticScore >= 25) return 'СРЕДНИЙ РЕЗУЛЬТАТ';
    if (criticScore >= 15) return 'СЛАБЫЙ РЕЛИЗ';
    return I18n.t('ПРОВАЛ');
  }

  private getFallbackInsights(criticScore: number): string[] {
    if (criticScore >= 43) {
      return [
        'Сильные критерии качества дали высокий итоговый балл.',
        'Аудитория получила релиз, который реально цепляет.',
      ];
    }
    if (criticScore >= 25) {
      return [
        'Трек получился рабочим, но без яркого преимущества.',
        'Для роста нужен сильнее материал или более точное промо.',
      ];
    }
    return [
      'Критики увидели слабые места в качестве релиза.',
      'Нужны сильнее музыка, подача и поддержка промо.',
    ];
  }

  private fmtViews(v: number): string {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
    return String(v);
  }
}

import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';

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
    const cw = Math.min(width - 24, Math.round(width * 0.92));
    const panelTop = Math.round(height * 0.11);
    const panelH = Math.round(height * 0.74);
    const panelBottom = panelTop + panelH;

    const track = TrackManager.getInstance().getTrackById(this.trackId);
    if (!track || !track.result) {
      this.add.rectangle(0, 0, width, height, 0x05050a, 0.95).setOrigin(0);
      this.add.text(width / 2, height / 2 - 20, 'Ревью недоступно', {
        font: 'bold 22px Arial', color: '#ffb4b4'
      }).setOrigin(0.5);

      const close = this.add.text(width / 2, height / 2 + 40, 'Вернуться', {
        font: '16px Arial', color: '#0b0b0b', backgroundColor: '#ff8844', padding: { x: 20, y: 10 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      close.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });
      return;
    }

    const result = track.result;
    const stage = GameStateManager.getInstance().getState().stage;

    // Use the stage-aware critic reaction stored on the track
    const criticReaction = track.criticReaction ?? this.getFallbackCriticText(result.criticScore);
    
    const statusLabels: Record<'flop' | 'norm' | 'hit', string> = {
      flop: 'ПРОВАЛ',
      norm: 'НОРМА',
      hit: 'ХИТ',
    };

    this.add.rectangle(0, 0, width, height, 0x060814, 0.96).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xff8844).setOrigin(0.5, 0);

    this.add.text(width / 2, Math.round(height * 0.04), 'ЛЕНТА КРИТИКОВ', {
      font: 'bold 24px Arial', color: '#ffb26b'
    }).setOrigin(0.5);

    // Stage-aware subtitle
    const subtitle = stage >= 3
      ? `Индустрия обсуждает новый дроп: "${track.name}"`
      : `Критики заметили трек: "${track.name}"`;

    this.add.text(width / 2, Math.round(height * 0.075), subtitle, {
      font: 'bold 15px Arial', color: '#ffffff', align: 'center', wordWrap: { width: cw }
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, panelTop + panelH / 2, cw, panelH, 0x111325, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(1.5, 0x3f3f66, 0.9);

    const rows = [
      { label: 'РИФМЫ / ОБРАЗЫ', value: result.criticBreakdown.rhymesImagery, color: '#8ecae6' },
      { label: 'СТРУКТУРА / РИТМИКА', value: result.criticBreakdown.structureRhythm, color: '#7de2d1' },
      { label: 'РЕАЛИЗАЦИЯ СТИЛЯ', value: result.criticBreakdown.styleImplementation, color: '#ffd166' },
      { label: 'ИНДИВИДУАЛЬНОСТЬ / ХАРИЗМА', value: result.criticBreakdown.individualityCharisma, color: '#ef476f' },
      { label: 'АТМОСФЕРА / ВАЙБ', value: result.criticBreakdown.atmosphereVibe, color: '#c77dff' },
    ];

    const startY = panelTop + Math.round(panelH * 0.14);
    const rowH = Math.max(42, Math.round(panelH * 0.11));

    rows.forEach((row, i) => {
      const y = startY + i * rowH;

      this.add.text(width / 2 - cw / 2 + 20, y, row.label, {
        font: 'bold 12px Arial', color: '#d4d7f1'
      }).setOrigin(0, 0.5);

      const barX = width / 2 + 18;
      const barW = cw / 2 - 56;
      this.add.rectangle(barX, y, barW, 14, 0x20243a, 0.95).setOrigin(0, 0.5);

      const fillW = Math.max(8, Math.round((row.value / 10) * barW));
      const fill = this.add.rectangle(barX, y, fillW, 14, Phaser.Display.Color.HexStringToColor(row.color).color, 0.98)
        .setOrigin(0, 0.5)
        .setScale(0, 1);
      this.tweens.add({
        targets: fill,
        scaleX: 1,
        duration: 280,
        delay: 200 + i * 120,
        ease: 'Sine.Out',
      });

      this.add.text(width / 2 + cw / 2 - 14, y, `${row.value}/10`, {
        font: 'bold 14px Arial', color: row.color
      }).setOrigin(1, 0.5);
    });

    const scoreY = startY + rowH * rows.length + Math.round(panelH * 0.05);

    const adAreaH = track.adBoosted ? 26 : 42;
    const contentBottom = panelBottom - adAreaH - 18;
    const availableH = Math.max(118, contentBottom - scoreY);

    const scoreText = this.add.text(width / 2, scoreY, `ИТОГОВАЯ ОЦЕНКА КРИТИКОВ: ${result.criticScore}/50`, {
      font: `bold ${Math.min(20, Math.max(14, Math.round(availableH * 0.12)))}px Arial`, color: '#ffcc88'
    }).setOrigin(0.5, 0);

    const verdict = result.verdict ?? this.getFallbackVerdict(result.criticScore);
    let yCursor = scoreText.y + scoreText.height + 8;

    const verdictText = this.add.text(width / 2, yCursor, `Вердикт: ${result.grade} • ${verdict}`, {
      font: 'bold 12px Arial', color: '#a0ffcf'
    }).setOrigin(0.5, 0);
    yCursor += verdictText.height + 4;

    const responseText = this.add.text(width / 2, yCursor, `Отклик: ${statusLabels[result.status]}`, {
      font: '12px Arial', color: '#9fd6ff'
    }).setOrigin(0.5, 0);
    yCursor += responseText.height + 4;

    const isComplete = track.postReleaseComplete;
    const metricsLabel = isComplete ? 'Итого' : 'Текущие';
    const metricsText = this.add.text(width / 2, yCursor, `${metricsLabel}: 👁 ${this.fmtViews(track.accruedViews)}   👥 +${track.accruedFanGain}   ⭐ +${track.accruedPopGain}`, {
      font: '12px Arial', color: '#cbe0ff', align: 'center'
    }).setOrigin(0.5, 0);
    yCursor += metricsText.height + 6;

    const reactionText = this.add.text(width / 2, yCursor, `"${criticReaction}"`, {
      font: 'italic 11px Arial', color: '#e7b7ff', align: 'center', wordWrap: { width: cw - 44 }
    }).setOrigin(0.5, 0);
    yCursor += reactionText.height + 8;

    const insights = (result.insights && result.insights.length > 0)
      ? result.insights.slice(0, 2)
      : this.getFallbackInsights(result.criticScore);
    this.add.text(width / 2 - cw / 2 + 34, yCursor, 'Почему такой результат:', {
      font: 'bold 10px Arial', color: '#d8def8'
    }).setOrigin(0, 0);
    this.add.text(width / 2 - cw / 2 + 34, yCursor + 14, `• ${insights.join('\n• ')}`, {
      font: '10px Arial', color: '#c9d0f1', align: 'left', wordWrap: { width: cw - 68 }
    }).setOrigin(0, 0);

    const adY = panelBottom - 30;
    if (!track.adBoosted) {
      const adBtn = this.add.text(width / 2, adY, '📢 Рекламный буст ×1.5 [СМОТРЕТЬ РЕКЛАМУ]', {
        font: 'bold 12px Arial',
        color: '#0b0b0b',
        backgroundColor: '#ffd166',
        padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      adBtn.on('pointerdown', () => {
        adBtn.disableInteractive(); // prevent double-tap
        const adResult = TrackManager.getInstance().applyReleaseAdBoost(this.trackId);
        UIFactory.createFeedbackToast(
          this,
          width / 2,
          height - 78,
          adResult.ok ? 'РЕКЛАМНЫЙ БУСТ ×1.5' : 'РЕКЛАМНЫЙ БУСТ',
          adResult.message,
          !adResult.ok,
        );

        if (adResult.ok) {
          this.time.delayedCall(600, () => this.scene.restart({ trackId: this.trackId }));
        }
      });
    } else {
      this.add.text(width / 2, adY, '✅ Рекламный буст применён (×1.5)', {
        font: '12px Arial', color: '#9fe2b4'
      }).setOrigin(0.5);
    }

    const buttonsY = height - 30;
    const historyBtn = this.add.text(width / 2 - 84, buttonsY, '📋 История', {
      font: '15px Arial', color: '#aaa', backgroundColor: '#222233', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    historyBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });

    const closeBtn = this.add.text(width / 2 + 86, buttonsY, '✓ Продолжить', {
      font: '15px Arial', color: '#0b0b0b', backgroundColor: '#ff8844', padding: { x: 14, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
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
    return 'ПРОВАЛ';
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

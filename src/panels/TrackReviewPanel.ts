import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import { UIFactory } from '../ui/UIFactory';

export default class TrackReviewPanel extends Phaser.Scene {
  private trackId = '';

  private getHarshCriticText(criticScore: number): string {
    const percent = (criticScore / 50) * 100;

    if (percent < 20) {
      return 'Звучит как запись на тапок. Тебе лучше вернуться к домашке.';
    }
    if (percent < 40) {
      return 'Биты мимо, флоу деревянный. Но амбиции есть.';
    }
    if (percent < 60) {
      return 'Слушать можно, но забудется через минуту. Средняк.';
    }
    if (percent < 80) {
      return 'А вот это уже уровень. Местами качает очень сильно.';
    }
    return 'Бэнгер. Идеальное сведение и сумасшедшая харизма.';
  }

  constructor() {
    super('TrackReviewPanel');
  }

  init(data: { trackId: string }) {
    this.trackId = data.trackId;
  }

  create() {
    const { width, height } = this.cameras.main;
    const cw = Math.min(width - 20, 640);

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
    const harshReview = this.getHarshCriticText(result.criticScore);
    const statusLabels: Record<'flop' | 'norm' | 'hit', string> = {
      flop: 'ПРОВАЛ',
      norm: 'НОРМА',
      hit: 'ХИТ',
    };

    this.add.rectangle(0, 0, width, height, 0x060814, 0.96).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xff8844).setOrigin(0.5, 0);

    this.add.text(width / 2, 30, 'ЛЕНТА КРИТИКОВ', {
      font: 'bold 21px Arial', color: '#ffb26b'
    }).setOrigin(0.5);

    this.add.text(width / 2, 56, `Критики оценили трек: "${track.name}"`, {
      font: 'bold 14px Arial', color: '#ffffff', align: 'center', wordWrap: { width: cw }
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, height / 2 + 8, cw, 336, 0x111325, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(1.5, 0x3f3f66, 0.9);

    const rows = [
      { label: 'РИФМЫ / ОБРАЗЫ', value: result.criticBreakdown.rhymesImagery, color: '#8ecae6' },
      { label: 'СТРУКТУРА / РИТМИКА', value: result.criticBreakdown.structureRhythm, color: '#7de2d1' },
      { label: 'РЕАЛИЗАЦИЯ СТИЛЯ', value: result.criticBreakdown.styleImplementation, color: '#ffd166' },
      { label: 'ИНДИВИДУАЛЬНОСТЬ / ХАРИЗМА', value: result.criticBreakdown.individualityCharisma, color: '#ef476f' },
      { label: 'АТМОСФЕРА / ВАЙБ', value: result.criticBreakdown.atmosphereVibe, color: '#c77dff' },
    ];

    const startY = 108;
    const rowH = 50;

    rows.forEach((row, i) => {
      const y = startY + i * rowH;

      this.add.text(width / 2 - cw / 2 + 16, y, row.label, {
        font: 'bold 12px Arial', color: '#d4d7f1'
      }).setOrigin(0, 0.5);

      const barX = width / 2 + 12;
      const barW = cw / 2 - 46;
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

    this.add.text(width / 2, 368, `ИТОГОВАЯ ОЦЕНКА КРИТИКОВ: ${result.criticScore}/50`, {
      font: 'bold 22px Arial', color: '#ffcc88'
    }).setOrigin(0.5);

    this.add.text(width / 2, 398, `Итог: ${result.grade} • ${statusLabels[result.status]}`, {
      font: 'bold 14px Arial', color: '#a0ffcf'
    }).setOrigin(0.5);

    this.add.text(width / 2, 430, `👁 ${result.views}   👥 +${result.fanGain}   ⭐ +${result.popularityGain}   💵 +$${result.revenue}`, {
      font: '13px Arial', color: '#cbe0ff', align: 'center'
    }).setOrigin(0.5);

    this.add.text(width / 2, 456, `"${harshReview}"`, {
      font: 'italic 12px Arial', color: '#e7b7ff', align: 'center', wordWrap: { width: cw - 30 }
    }).setOrigin(0.5);

    this.add.text(width / 2, 478, `Сводка: ${result.summary}`, {
      font: '11px Arial', color: '#9ea5cc', align: 'center', wordWrap: { width: cw - 32 }
    }).setOrigin(0.5);

    if (!track.adBoosted) {
      const adBtn = this.add.text(width / 2, 510, 'Продвинуть трек (реклама) [СМОТРЕТЬ РЕКЛАМУ]', {
        font: 'bold 13px Arial',
        color: '#0b0b0b',
        backgroundColor: '#ffd166',
        padding: { x: 12, y: 8 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      adBtn.on('pointerdown', () => {
        const adResult = TrackManager.getInstance().applyReleaseAdBoost(this.trackId);
        UIFactory.createFeedbackToast(
          this,
          width / 2,
          height - 96,
          adResult.ok ? 'РЕКЛАМНЫЙ БУСТ ПРИМЕНЁН' : 'РЕКЛАМНЫЙ БУСТ',
          adResult.message,
          !adResult.ok,
        );

        if (adResult.ok) {
          this.time.delayedCall(550, () => this.scene.restart({ trackId: this.trackId }));
        }
      });
    } else {
      this.add.text(width / 2, 510, 'Рекламный буст уже активен (+20%)', {
        font: '12px Arial', color: '#9fe2b4'
      }).setOrigin(0.5);
    }

    const historyBtn = this.add.text(width / 2 - 84, height - 30, '📋 История', {
      font: '15px Arial', color: '#aaa', backgroundColor: '#222233', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    historyBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackHistoryPanel');
    });

    const closeBtn = this.add.text(width / 2 + 86, height - 30, '✓ Продолжить', {
      font: '15px Arial', color: '#0b0b0b', backgroundColor: '#ff8844', padding: { x: 14, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

/**
 * TrackReleasePanel — Phase A screen after drop.
 */
import Phaser from 'phaser';
import type { ReleasedTrack } from '../core/TrackManager';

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
    const daysUntilReview = Math.max(1, this.reviewDueDay - this.track.day);
    this.add.rectangle(0, 0, width, height, 0x080915).setOrigin(0);

    const title = this.add.text(width / 2, 36, 'ФАЗА A • ПЕРВЫЙ ДРОП', {
      font: 'bold 24px Arial', color: '#ffb26b'
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, alpha: { from: 0, to: 1 }, duration: 420, ease: 'Sine.Out' });

    this.add.text(width / 2, 86, `"${this.track.name}"`, {
      font: 'bold 23px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, 116, 'Трек опубликован. Идёт первый органический сбор.', {
      font: '13px Arial', color: '#8fb8ff', align: 'center'
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, height / 2 + 10, cw, 250, 0x0f1122, 0.94)
      .setOrigin(0.5).setStrokeStyle(1, 0x333344);

    this.add.text(width / 2, height / 2 - 74, 'Текущие показатели (до ревью):', {
      font: '13px Arial', color: '#a3b7cf'
    }).setOrigin(0.5);

    const baselineValue = this.add.text(width / 2, height / 2 - 28, `👁 ${this.dropViews}`, {
      font: 'bold 38px Arial', color: '#9dd8ff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: baselineValue, scale: { from: 0.92, to: 1.05 }, yoyo: true, duration: 620 });

    this.add.text(width / 2, height / 2 + 20, `До оценки критиков: ${daysUntilReview} дн.`, {
      font: 'bold 16px Arial', color: '#ffcc88', align: 'center'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 58, 'После этого откроется таблица оценок из 5 категорий\nи начнётся основной рост просмотров.', {
      font: '13px Arial', color: '#a7a7bf', align: 'center'
    }).setOrigin(0.5);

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

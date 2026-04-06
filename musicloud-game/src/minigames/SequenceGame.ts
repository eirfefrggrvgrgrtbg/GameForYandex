/**
 * SequenceGame — Memory/sequence mini-game.
 * Watch the sequence of buttons light up, then repeat it.
 * Great for: beatmaking, visual.
 */
import Phaser from 'phaser';
import { calcResult, MinigameConfig, GRADE_COLORS } from './MinigameManager';
import { GameStateManager } from '../core/GameStateManager';

const COLORS = [0xff4444, 0x44ff88, 0x4488ff, 0xffcc00];
const LABELS = ['🔴', '🟢', '🔵', '🟡'];
const SEQ_LENGTH = 5;

export default class SequenceGame extends Phaser.Scene {
  private config!: MinigameConfig;
  private onComplete!: (exp: number, grade: string) => void;

  private sequence: number[] = [];
  private playerSeq: number[] = [];
  private buttons: Phaser.GameObjects.Rectangle[] = [];
  private labelObjects: Phaser.GameObjects.Text[] = [];
  private isShowingSeq = true;
  private mistakes = 0;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('SequenceGame');
  }

  init(data: { config: MinigameConfig; onComplete: (exp: number, grade: string) => void }) {
    this.config = data.config;
    this.onComplete = data.onComplete;
    this.sequence = [];
    this.playerSeq = [];
    this.isShowingSeq = true;
    this.mistakes = 0;
    this.buttons = [];
    this.labelObjects = [];
    // Generate random sequence
    for (let i = 0; i < SEQ_LENGTH; i++) {
      this.sequence.push(Math.floor(Math.random() * 4));
    }
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width, height, 0x0a0a1a).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xffcc00).setOrigin(0.5, 0);

    this.add.text(width / 2, 30, 'ЗАПОМНИ РИМ', {
      font: 'bold 20px Arial', color: '#ffcc00'
    }).setOrigin(0.5);
    this.add.text(width / 2, 58, 'Повтори последовательность!', {
      font: '13px Arial', color: '#aaa'
    }).setOrigin(0.5);

    this.statusText = this.add.text(width / 2, 85, '👁 Смотри...', {
      font: '16px Arial', color: '#fff'
    }).setOrigin(0.5);

    // Create 4 buttons in 2×2 grid
    const bw = 100, bh = 100, gap = 20;
    const startX = width / 2 - bw - gap / 2;
    const startY = height / 2 - bh - gap / 2;

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = startX + col * (bw + gap) + bw / 2;
      const by = startY + row * (bh + gap) + bh / 2;

      const btn = this.add.rectangle(bx, by, bw, bh, COLORS[i], 0.25)
        .setStrokeStyle(3, COLORS[i])
        .setInteractive();
      btn.setName(`btn_${i}`);

      const lbl = this.add.text(bx, by, LABELS[i], {
        font: '32px Arial'
      }).setOrigin(0.5);

      this.buttons.push(btn);
      this.labelObjects.push(lbl);

      const idx = i;
      btn.on('pointerdown', () => this.onBtnPress(idx));
    }

    // Start sequence playback after short delay
    this.time.delayedCall(800, () => this.playSequence());
  }

  private playSequence(step = 0) {
    if (step >= this.sequence.length) {
      // Sequence finished - player's turn
      this.isShowingSeq = false;
      this.statusText.setText('👆 Твоя очередь!');
      this.statusText.setColor('#00ff88');
      return;
    }
    const btn = this.buttons[this.sequence[step]];
    // Highlight
    btn.setFillStyle(COLORS[this.sequence[step]], 0.9);
    this.cameras.main.flash(80, 255, 255, 255, true);
    this.time.delayedCall(400, () => {
      btn.setFillStyle(COLORS[this.sequence[step]], 0.25);
      this.time.delayedCall(200, () => this.playSequence(step + 1));
    });
  }

  private onBtnPress(idx: number) {
    if (this.isShowingSeq) return;
    const expected = this.sequence[this.playerSeq.length];

    // Flash the pressed button
    this.buttons[idx].setFillStyle(COLORS[idx], 0.85);
    this.time.delayedCall(200, () => this.buttons[idx].setFillStyle(COLORS[idx], 0.25));

    if (idx !== expected) {
      this.mistakes++;
      this.cameras.main.shake(150, 0.01);
      this.statusText.setText('❌ Ошибка!').setColor('#ff4444');
      if (this.mistakes >= 2) {
        this.time.delayedCall(600, () => this.finish());
        return;
      }
      // Reset player sequence for this attempt
      this.playerSeq = [];
      this.time.delayedCall(600, () => {
        this.statusText.setText('👆 Ещё раз!').setColor('#ffaa00');
      });
      return;
    }

    this.playerSeq.push(idx);
    if (this.playerSeq.length === this.sequence.length) {
      this.statusText.setText('✅ Готово!').setColor('#00ff88');
      this.time.delayedCall(600, () => this.finish());
    }
  }

  private finish() {
    const completed = this.playerSeq.length === this.sequence.length;
    const score = completed ? Math.max(0, 1 - this.mistakes * 0.4) : Math.max(0, (this.playerSeq.length / this.sequence.length) - this.mistakes * 0.2);
    const result = calcResult(score, this.config.baseExp);

    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.75).setOrigin(0);
    this.add.text(width / 2, height / 2 - 80, 'РЕЗУЛЬТАТ', { font: 'bold 22px Arial', color: '#fff' }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 10, result.grade, {
      font: 'bold 100px Arial', color: GRADE_COLORS[result.grade]
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60, `+${result.expGained} опыта`, { font: '18px Arial', color: '#ccc' }).setOrigin(0.5);

    const cont = this.add.text(width / 2, height / 2 + 110, '[ Продолжить ]', {
      font: '18px Arial', color: '#ffcc00', backgroundColor: '#111100', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    cont.on('pointerdown', () => {
      GameStateManager.getInstance().addSkillExp(this.config.targetSkill, result.expGained);
      this.scene.stop();
      this.onComplete(result.expGained, result.grade);
    });
  }
}

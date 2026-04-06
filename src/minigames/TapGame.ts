/**
 * TapGame — Spam-tap minigame.
 * Tap as many times as possible within the time limit.
 * Works with both mouse click and touch.
 */
import Phaser from 'phaser';
import { calcResult, MinigameConfig, GRADE_COLORS } from './MinigameManager';
import { GameStateManager } from '../core/GameStateManager';

const DURATION = 8000; // 8 seconds
const TARGET_TAPS = 25;

export default class TapGame extends Phaser.Scene {
  private config!: MinigameConfig;
  private onComplete!: (expGained: number, grade: string) => void;

  private taps = 0;
  private timeLeft = DURATION;
  private timerEvent!: Phaser.Time.TimerEvent;
  private tapZone!: Phaser.GameObjects.Rectangle;
  private tapText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;

  constructor() {
    super('TapGame');
  }

  init(data: { config: MinigameConfig; onComplete: (exp: number, grade: string) => void }) {
    this.config = data.config;
    this.onComplete = data.onComplete;
    this.taps = 0;
    this.timeLeft = DURATION;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(0, 0, width, height, 0x0a0a1a).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xff4488).setOrigin(0.5, 0);

    // Title
    this.add.text(width / 2, 30, 'БЫСТРЫЙ ПОТОК', {
      font: 'bold 20px Arial', color: '#ff4488'
    }).setOrigin(0.5);
    this.add.text(width / 2, 58, 'Нажимай как можно быстрее!', {
      font: '13px Arial', color: '#aaa'
    }).setOrigin(0.5);

    // Timer bar background
    this.add.rectangle(width / 2, 90, width - 20, 10, 0x222233).setOrigin(0.5);
    this.progressBar = this.add.graphics();

    // Timer text
    this.timerText = this.add.text(width / 2, 110, '8.0', {
      font: '18px monospace', color: '#ffffff'
    }).setOrigin(0.5);

    // Tap count display
    this.tapText = this.add.text(width / 2, height / 2 - 60, '0', {
      font: 'bold 80px Arial', color: '#ff4488'
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 40, `Цель: ${TARGET_TAPS} тапов`, {
      font: '16px Arial', color: '#666'
    }).setOrigin(0.5);

    // Giant tap zone
    this.tapZone = this.add.rectangle(width / 2, height / 2 + 160, 220, 100, 0xff4488, 0.2)
      .setStrokeStyle(3, 0xff4488)
      .setInteractive();

    this.add.text(width / 2, height / 2 + 160, '👆 ТАП', {
      font: 'bold 22px Arial', color: '#ff4488'
    }).setOrigin(0.5);

    this.tapZone.on('pointerdown', () => this.onTap());

    // Also allow tapping anywhere
    this.input.on('pointerdown', (_ptr: Phaser.Input.Pointer, gameObjects: Phaser.GameObjects.GameObject[]) => {
      if (gameObjects.length === 0) this.onTap(); // if not on a specific go
    });

    // Start countdown timer
    this.timerEvent = this.time.addEvent({
      delay: 50,
      loop: true,
      callback: this.tick,
      callbackScope: this
    });
  }

  private onTap() {
    if (this.timeLeft <= 0) return;
    this.taps++;
    this.tapText.setText(String(this.taps));
    this.cameras.main.shake(40, 0.003);
    // Pulse animation
    this.tweens.add({
      targets: this.tapZone,
      scaleX: 1.05, scaleY: 1.05,
      duration: 60,
      yoyo: true
    });
  }

  private tick() {
    this.timeLeft -= 50;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.timerEvent.remove();
      this.finish();
      return;
    }

    const pct = this.timeLeft / DURATION;
    this.timerText.setText((this.timeLeft / 1000).toFixed(1));

    const color = pct > 0.5 ? 0x00ff88 : pct > 0.25 ? 0xffaa00 : 0xff4444;
    const w = this.cameras.main.width;
    this.progressBar.clear();
    this.progressBar.fillStyle(color);
    this.progressBar.fillRect(10, 85, (w - 20) * pct, 10);
  }

  private finish() {
    const score = Math.min(1, this.taps / TARGET_TAPS);
    const result = calcResult(score, this.config.baseExp);

    // Grade overlay
    const { width, height } = this.cameras.main;
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const gradeColor = GRADE_COLORS[result.grade];

    this.add.text(width / 2, height / 2 - 70, 'РЕЗУЛЬТАТ', {
      font: 'bold 22px Arial', color: '#fff'
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 10, result.grade, {
      font: 'bold 100px Arial', color: gradeColor
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60, `${this.taps} тапов | +${result.expGained} опыта`, {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);
    const cont = this.add.text(width / 2, height / 2 + 110, '[ Продолжить ]', {
      font: '18px Arial', color: '#ff4488', backgroundColor: '#220011', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    cont.on('pointerdown', () => {
      GameStateManager.getInstance().addSkillExp(this.config.targetSkill, result.expGained);
      this.scene.stop();
      this.onComplete(result.expGained, result.grade);
    });
    overlay.on('pointerdown', () => {}); // eat clicks
  }
}

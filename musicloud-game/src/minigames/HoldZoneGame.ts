/**
 * HoldZoneGame — Keep the moving cursor inside the green zone.
 * Hold to move cursor up, release to let it drift down.
 * Great for: performance, voice control.
 */
import Phaser from 'phaser';
import { calcResult, MinigameConfig, GRADE_COLORS } from './MinigameManager';
import { GameStateManager } from '../core/GameStateManager';

const DURATION = 10000;
const ZONE_TOP = 0.30;
const ZONE_BOT = 0.65;

export default class HoldZoneGame extends Phaser.Scene {
  private config!: MinigameConfig;
  private onComplete!: (exp: number, grade: string) => void;

  private cursorY = 0.5;  // 0 (top) to 1 (bottom)
  private isHolding = false;
  private timeInZone = 0;
  private totalTime = 0;
  private timeLeft = DURATION;
  private timerEvent!: Phaser.Time.TimerEvent;
  private cursorGraphics!: Phaser.GameObjects.Graphics;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private trackX = 0;
  private trackH = 0;
  private trackTopY = 0;

  constructor() {
    super('HoldZoneGame');
  }

  init(data: { config: MinigameConfig; onComplete: (exp: number, grade: string) => void }) {
    this.config = data.config;
    this.onComplete = data.onComplete;
    this.cursorY = 0.5;
    this.isHolding = false;
    this.timeInZone = 0;
    this.totalTime = 0;
    this.timeLeft = DURATION;
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width, height, 0x1a0a1a).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xaa88ff).setOrigin(0.5, 0);

    this.add.text(width / 2, 30, 'УДЕРЖИ ГОЛОС', {
      font: 'bold 20px Arial', color: '#aa88ff'
    }).setOrigin(0.5);
    this.add.text(width / 2, 58, 'Держи нажатие чтобы поднять курсор!', {
      font: '13px Arial', color: '#aaa'
    }).setOrigin(0.5);

    // Vertical track
    this.trackX = width / 2;
    this.trackTopY = 100;
    this.trackH = height - 220;
    const trackW = 60;

    // Track background
    this.add.rectangle(this.trackX, this.trackTopY + this.trackH / 2, trackW, this.trackH, 0x222233).setOrigin(0.5);

    // Green zone
    const zoneTopY = this.trackTopY + ZONE_TOP * this.trackH;
    const zoneBotY = this.trackTopY + ZONE_BOT * this.trackH;
    const zoneH = zoneBotY - zoneTopY;
    this.add.rectangle(this.trackX, zoneTopY + zoneH / 2, trackW, zoneH, 0x00ff4422)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0x00ff88);
    this.add.text(this.trackX + 50, zoneTopY + zoneH / 2, '◀ ЗОНА', {
      font: '11px Arial', color: '#00ff88'
    }).setOrigin(0, 0.5);

    this.timerText = this.add.text(width / 2, height - 90, '10.0', {
      font: '20px monospace', color: '#fff'
    }).setOrigin(0.5);
    this.scoreText = this.add.text(width / 2, height - 65, '0%', {
      font: '14px Arial', color: '#aaa'
    }).setOrigin(0.5);

    // Hold button
    const btn = this.add.rectangle(width / 2, height - 30, 200, 40, 0xaa88ff, 0.15)
      .setStrokeStyle(2, 0xaa88ff)
      .setInteractive();
    this.add.text(width / 2, height - 30, '👊 ДЕРЖИ', { font: 'bold 18px Arial', color: '#aa88ff' }).setOrigin(0.5);

    // Pointer hold
    btn.on('pointerdown', () => { this.isHolding = true; });
    this.input.on('pointerup', () => { this.isHolding = false; });
    this.input.on('pointerdown', () => { this.isHolding = true; });

    this.cursorGraphics = this.add.graphics();

    this.timerEvent = this.time.addEvent({
      delay: 50,
      loop: true,
      callback: this.tick,
      callbackScope: this
    });
  }

  private tick() {
    this.timeLeft -= 50;
    this.totalTime += 50;

    // Physics: hold pushes up, gravity pulls down
    const drift = this.isHolding ? -0.025 : 0.018;
    this.cursorY = Phaser.Math.Clamp(this.cursorY + drift, 0, 1);

    // Check if in zone
    const inZone = this.cursorY >= ZONE_TOP && this.cursorY <= ZONE_BOT;
    if (inZone) this.timeInZone += 50;

    // Render
    const cy = this.trackTopY + this.cursorY * this.trackH;
    this.cursorGraphics.clear();
    this.cursorGraphics.fillStyle(inZone ? 0x00ff88 : 0xff4488);
    this.cursorGraphics.fillRect(this.trackX - 30, cy - 12, 60, 24);

    const pct = Math.round((this.timeInZone / this.totalTime) * 100);
    this.timerText.setText((this.timeLeft / 1000).toFixed(1));
    this.scoreText.setText(`В зоне: ${pct}%`);

    if (this.timeLeft <= 0) {
      this.timerEvent.remove();
      this.isHolding = false;
      this.time.delayedCall(300, () => this.finish());
    }
  }

  private finish() {
    const score = this.timeInZone / DURATION;
    const result = calcResult(score, this.config.baseExp);
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width, height, 0x000000, 0.75).setOrigin(0);
    this.add.text(width / 2, height / 2 - 80, 'РЕЗУЛЬТАТ', { font: 'bold 22px Arial', color: '#fff' }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 10, result.grade, {
      font: 'bold 100px Arial', color: GRADE_COLORS[result.grade]
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60, `+${result.expGained} опыта`, { font: '18px Arial', color: '#ccc' }).setOrigin(0.5);

    const cont = this.add.text(width / 2, height / 2 + 110, '[ Продолжить ]', {
      font: '18px Arial', color: '#aa88ff', backgroundColor: '#110022', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    cont.on('pointerdown', () => {
      GameStateManager.getInstance().addSkillExp(this.config.targetSkill, result.expGained);
      this.scene.stop();
      this.onComplete(result.expGained, result.grade);
    });
  }
}

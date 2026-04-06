/**
 * TimingGame — Hit the moving bar in the green zone.
 * Player must press at the right moment. 3 attempts.
 * Great for: mixing, flow.
 */
import Phaser from 'phaser';
import { calcResult, MinigameConfig, GRADE_COLORS } from './MinigameManager';
import { GameStateManager } from '../core/GameStateManager';

const ROUNDS = 3;
const BAR_SPEED_BASE = 0.9; // 0 to 1 oscillation speed multiplier

export default class TimingGame extends Phaser.Scene {
  private config!: MinigameConfig;
  private onComplete!: (exp: number, grade: string) => void;

  private barPos = 0; // 0 to 1 oscillating value
  private barDir = 1;
  private round = 0;
  private hits: number[] = [];
  private barGraphics!: Phaser.GameObjects.Graphics;
  private roundText!: Phaser.GameObjects.Text;
  private speed = BAR_SPEED_BASE;
  private locked = false;

  constructor() {
    super('TimingGame');
  }

  init(data: { config: MinigameConfig; onComplete: (exp: number, grade: string) => void }) {
    this.config = data.config;
    this.onComplete = data.onComplete;
    this.round = 0;
    this.hits = [];
    this.barPos = 0;
    this.barDir = 1;
    this.locked = false;
    this.speed = BAR_SPEED_BASE + (this.config.skillLevel || 1) * 0.02;
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width, height, 0x0a1a0a).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0x00ff88).setOrigin(0.5, 0);

    this.add.text(width / 2, 30, 'ПОПАДИ В ТАКТ', {
      font: 'bold 20px Arial', color: '#00ff88'
    }).setOrigin(0.5);
    this.add.text(width / 2, 58, 'Нажми когда ползунок в зелёной зоне!', {
      font: '13px Arial', color: '#aaa'
    }).setOrigin(0.5);

    this.roundText = this.add.text(width / 2, 85, `Раунд 1 / ${ROUNDS}`, {
      font: '15px Arial', color: '#fff'
    }).setOrigin(0.5);

    // Result dots
    for (let i = 0; i < ROUNDS; i++) {
      this.add.circle(width / 2 - (ROUNDS - 1) * 18 + i * 36, 110, 10, 0x333355)
        .setName(`dot_${i}`);
    }

    // Bar track
    const trackY = height / 2;
    const trackW = width - 60;
    this.add.rectangle(width / 2, trackY, trackW, 30, 0x222233).setOrigin(0.5);
    // Green zone (center 30%)
    const zoneW = trackW * 0.30;
    this.add.rectangle(width / 2, trackY, zoneW, 30, 0x00ff4422).setOrigin(0.5)
      .setStrokeStyle(2, 0x00ff88);

    this.barGraphics = this.add.graphics();

    // Big tap button
    const btn = this.add.rectangle(width / 2, trackY + 120, 200, 70, 0x00ff88, 0.15)
      .setStrokeStyle(3, 0x00ff88)
      .setInteractive();
    this.add.text(width / 2, trackY + 120, '🎤 БИТ!', {
      font: 'bold 24px Arial', color: '#00ff88'
    }).setOrigin(0.5);

    btn.on('pointerdown', () => this.onHit());
    this.input.keyboard?.on('keydown-SPACE', () => this.onHit());

    this.add.text(width / 2, height - 30, '(пробел или нажми)', {
      font: '12px Arial', color: '#444'
    }).setOrigin(0.5);
  }

  update(_t: number, delta: number) {
    if (this.locked) return;
    const speed = this.speed * (delta / 1000);
    this.barPos += speed * this.barDir;
    if (this.barPos >= 1 || this.barPos <= 0) this.barDir *= -1;
    this.barPos = Phaser.Math.Clamp(this.barPos, 0, 1);

    const { width, height } = this.cameras.main;
    const trackY = height / 2;
    const trackW = width - 60;
    const barX = (width / 2 - trackW / 2) + this.barPos * trackW;
    const isInZone = this.barPos > 0.35 && this.barPos < 0.65;

    this.barGraphics.clear();
    this.barGraphics.fillStyle(isInZone ? 0xffff00 : 0xff4488);
    this.barGraphics.fillRect(barX - 8, trackY - 15, 16, 30);
  }

  private onHit() {
    if (this.locked) return;
    // Score = distance from center (0.5), max 0.15 each side for perfect
    const dist = Math.abs(this.barPos - 0.5);
    const hitScore = Math.max(0, 1 - dist / 0.5);
    this.hits.push(hitScore);

    // Flash feedback
    const { width, height } = this.cameras.main;
    const label = hitScore > 0.8 ? 'ИДЕАЛЬНО! 🔥' : hitScore > 0.5 ? 'ХОРОШО!' : hitScore > 0.2 ? 'НОРМАЛЬНО' : 'МИМО';
    const color = hitScore > 0.8 ? '#FFD700' : hitScore > 0.5 ? '#00ff88' : hitScore > 0.2 ? '#ffaa00' : '#ff4444';
    const t = this.add.text(width / 2, height / 2 + 70, label, {
      font: 'bold 22px Arial', color
    }).setOrigin(0.5).setAlpha(1);
    this.tweens.add({ targets: t, alpha: 0, y: height / 2 + 40, duration: 800, onComplete: () => t.destroy() });

    this.round++;
    if (this.round < ROUNDS) {
      this.roundText.setText(`Раунд ${this.round + 1} / ${ROUNDS}`);
    } else {
      this.locked = true;
      this.time.delayedCall(900, () => this.finish());
    }
  }

  private finish() {
    const avg = this.hits.reduce((a, b) => a + b, 0) / this.hits.length;
    const result = calcResult(avg, this.config.baseExp);

    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.75).setOrigin(0);
    this.add.text(width / 2, height / 2 - 80, 'РЕЗУЛЬТАТ', { font: 'bold 22px Arial', color: '#fff' }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 10, result.grade, {
      font: 'bold 100px Arial', color: GRADE_COLORS[result.grade]
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60, `+${result.expGained} опыта`, { font: '18px Arial', color: '#ccc' }).setOrigin(0.5);

    const cont = this.add.text(width / 2, height / 2 + 110, '[ Продолжить ]', {
      font: '18px Arial', color: '#00ff88', backgroundColor: '#002211', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    cont.on('pointerdown', () => {
      GameStateManager.getInstance().addSkillExp(this.config.targetSkill, result.expGained);
      this.scene.stop();
      this.onComplete(result.expGained, result.grade);
    });
  }
}

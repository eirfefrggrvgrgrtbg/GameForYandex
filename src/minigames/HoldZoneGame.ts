/**
 * HoldZoneGame — удержание курсора в зоне.
 * Tier 0-1: широкая статичная зона.
 * Tier 2: нормальная зона, пропадают бонусы при промахе.
 * Tier 3+: движущаяся зона + ложная (красная) зона сверху.
 * Tier 4+: очень узкая зона, сильная гравитация.
 * Награда: только EXP навыка + бонус к качеству трека.
 */
import Phaser from 'phaser';
import {
  calcResult,
  getDifficultyConfig,
  type MinigameConfig,
  type MinigameResult,
  GRADE_COLORS,
} from './MinigameManager';

const FAKE_ZONE_CENTER = 0.12; // fraction: fake zone at the top

export default class HoldZoneGame extends Phaser.Scene {
  private cfg!: MinigameConfig;
  private onComplete!: (result: MinigameResult) => void;

  private cursorY = 0.5;
  private isHolding = false;
  private timeInZone = 0;
  private totalTime = 0;
  private timeLeft = 0;
  private done = false;
  private timerEvent!: Phaser.Time.TimerEvent;

  // Zone state
  private zoneCenter = 0.5;
  private zoneMoveDir = 1;

  // Combo (counted in 50ms ticks inside zone)
  private comboTicks = 0;
  private maxComboTicks = 0;

  // Graphics
  private zoneGraphics!: Phaser.GameObjects.Graphics;
  private cursorGraphics!: Phaser.GameObjects.Graphics;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private trackX = 0;
  private trackH = 0;
  private trackTopY = 0;
  private trackW = 56;

  constructor() { super('HoldZoneGame'); }

  init(data: { config: MinigameConfig; onComplete: (result: MinigameResult) => void }) {
    this.cfg = data.config;
    this.onComplete = data.onComplete;
    this.cursorY = 0.5;
    this.isHolding = false;
    this.timeInZone = 0;
    this.totalTime = 0;
    this.done = false;
    this.zoneCenter = 0.5;
    this.zoneMoveDir = 1;
    this.comboTicks = 0;
    this.maxComboTicks = 0;
  }

  create() {
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    this.timeLeft = diff.holdDuration;

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const isSmall = width < 480;

    this.add.rectangle(0, 0, width, height, 0x06060f).setOrigin(0);
    this.add.rectangle(cx, 0, width, 5, diff.accentColor).setOrigin(0.5, 0);

    this.add.text(width - 10, 8, diff.label, {
      font: `bold ${isSmall ? 11 : 12}px Arial`, color: diff.accentHex,
    }).setOrigin(1, 0);

    this.add.text(cx, 28, '🎙 ДЕРЖИ ГОЛОС', { font: `bold ${isSmall ? 17 : 20}px Arial`, color: diff.accentHex }).setOrigin(0.5);
    this.add.text(cx, 52, 'Держи курсор в ЗЕЛЁНОЙ зоне!', { font: `${isSmall ? 11 : 12}px Arial`, color: '#aaa' }).setOrigin(0.5);

    if (diff.holdFakeZone) {
      this.add.text(cx + 40, 72, '⚠ Красная зона — ловушка!', {
        font: '11px Arial', color: '#ff4444',
      }).setOrigin(0, 0.5);
    }

    // Vertical track
    this.trackX = cx;
    this.trackTopY = 90;
    // Leave enough room below track for: timer(22px), score(20px), combo(20px), button(52px), safe-zone(20px) = 134px
    const bottomSafe = Math.max(134, Math.round(height * 0.22));
    this.trackH = Math.max(120, height - this.trackTopY - bottomSafe);
    this.add.rectangle(this.trackX, this.trackTopY + this.trackH / 2, this.trackW, this.trackH, 0x1a1a2e).setOrigin(0.5);

    this.zoneGraphics = this.add.graphics();
    this.cursorGraphics = this.add.graphics();

    const belowTrack = this.trackTopY + this.trackH;
    this.timerText = this.add.text(cx, belowTrack + 14, (diff.holdDuration / 1000).toFixed(1), {
      font: '18px monospace', color: '#fff',
    }).setOrigin(0.5);
    this.scoreText = this.add.text(cx, belowTrack + 36, 'В зоне: 0%', {
      font: '14px Arial', color: '#aaa',
    }).setOrigin(0.5);
    this.comboText = this.add.text(cx, belowTrack + 56, '', {
      font: 'bold 14px Arial', color: '#FFD700',
    }).setOrigin(0.5);

    // Hold button \u2014 safe zone from bottom
    const btnW = Math.min(Math.round(width * 0.55), 240);
    const btnH = Math.max(48, Math.round(height * 0.072));
    const btnY = height - Math.max(52, Math.round(height * 0.075));
    const btn = this.add
      .rectangle(cx, btnY, btnW, btnH, 0x1a1a2e)
      .setStrokeStyle(2, diff.accentColor)
      .setInteractive();
    this.add.text(cx, btnY, '👊  ДЕРЖИ', {
      font: `bold ${isSmall ? 15 : 16}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5);

    // Mobile-friendly: treat any touch anywhere on screen as hold
    btn.on('pointerdown', () => { this.isHolding = true; });
    btn.on('pointerup',   () => { this.isHolding = false; });
    this.input.on('pointerdown', () => { this.isHolding = true; });
    this.input.on('pointerup',   () => { this.isHolding = false; });
    this.input.on('pointerout',  () => { this.isHolding = false; });

    this.timerEvent = this.time.addEvent({
      delay: 50, loop: true, callback: this.tick, callbackScope: this,
    });
  }

  // ── Tick ─────────────────────────────────────────────────────────────────

  private tick() {
    if (this.done) return;
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    const difficultyMult = diff.tier >= 5 ? 1.8 : 1.5;

    this.timeLeft -= 50;
    this.totalTime += 50;

    // Cursor physics: hold pushes up, gravity pulls down; harder at higher tiers
    const holdPower = (0.014 + diff.tier * 0.0015) * difficultyMult;
    const gravity   = (0.007 + diff.tier * 0.0008) * difficultyMult;
    // Also check activePointer.isDown as fallback for mobile
    const holding = this.isHolding || this.input.activePointer.isDown;
    const drift = holding ? -holdPower : gravity;
    this.cursorY = Phaser.Math.Clamp(this.cursorY + drift, 0, 1);

    // Move zone (tier 3+)
    if (diff.holdZoneMoving) {
      const halfFrac = diff.holdZoneFrac / 2;
      const moveSpeed = (0.002 + diff.tier * 0.0008) * difficultyMult;
      this.zoneCenter += this.zoneMoveDir * moveSpeed;
      const minCenter = halfFrac + 0.08;
      const maxCenter = 1 - halfFrac - 0.08;
      if (this.zoneCenter >= maxCenter || this.zoneCenter <= minCenter) {
        this.zoneMoveDir *= -1;
      }
      this.zoneCenter = Phaser.Math.Clamp(this.zoneCenter, minCenter, maxCenter);
    }

    // Hit detection
    const halfFrac = diff.holdZoneFrac / 2;
    const inZone =
      this.cursorY >= this.zoneCenter - halfFrac &&
      this.cursorY <= this.zoneCenter + halfFrac;

    const fakeFrac = diff.holdZoneFrac * 0.45;
    const inFake =
      diff.holdFakeZone &&
      this.cursorY >= FAKE_ZONE_CENTER - fakeFrac &&
      this.cursorY <= FAKE_ZONE_CENTER + fakeFrac;

    if (inZone && !inFake) {
      this.timeInZone += 50;
      this.comboTicks++;
      if (this.comboTicks > this.maxComboTicks) this.maxComboTicks = this.comboTicks;
    } else {
      this.comboTicks = 0;
    }

    // Draw
    this.drawZone(diff, inZone, inFake);

    // UI
    const pct = this.totalTime > 0 ? Math.round((this.timeInZone / this.totalTime) * 100) : 0;
    this.timerText.setText((Math.max(0, this.timeLeft) / 1000).toFixed(1));
    this.scoreText.setText(`В зоне: ${pct}%`);

    const combSec = Math.floor(this.comboTicks * 50 / 1000);
    if (diff.comboEnabled && combSec >= 2) {
      this.comboText.setText(`🔥 ${combSec}с в зоне подряд`);
    } else {
      this.comboText.setText('');
    }

    if (this.timeLeft <= 0) {
      this.timerEvent.remove();
      this.isHolding = false;
      this.time.delayedCall(200, () => this.finish());
    }
  }

  private drawZone(diff: ReturnType<typeof getDifficultyConfig>, inZone: boolean, inFake: boolean) {
    this.zoneGraphics.clear();
    this.cursorGraphics.clear();

    const tx = this.trackX - this.trackW / 2;
    const halfFrac = diff.holdZoneFrac / 2;

    // Real zone
    const zTopY = this.trackTopY + (this.zoneCenter - halfFrac) * this.trackH;
    const zH = diff.holdZoneFrac * this.trackH;
    this.zoneGraphics.fillStyle(0x00ff8822);
    this.zoneGraphics.fillRoundedRect(tx, zTopY, this.trackW, zH, 5);
    this.zoneGraphics.lineStyle(2, 0x00ff88);
    this.zoneGraphics.strokeRoundedRect(tx, zTopY, this.trackW, zH, 5);

    // Fake zone (tier 3+)
    if (diff.holdFakeZone) {
      const fakeFrac = diff.holdZoneFrac * 0.45;
      const fakeTopY = this.trackTopY + (FAKE_ZONE_CENTER - fakeFrac) * this.trackH;
      const fakeH = fakeFrac * 2 * this.trackH;
      this.zoneGraphics.fillStyle(0xff222222);
      this.zoneGraphics.fillRoundedRect(tx, fakeTopY, this.trackW, fakeH, 5);
      this.zoneGraphics.lineStyle(2, 0xff4444);
      this.zoneGraphics.strokeRoundedRect(tx, fakeTopY, this.trackW, fakeH, 5);
    }

    // Zone label indicating perfectness
    const zoneLabel = inFake ? '⚠ ЛОВУШКА' : inZone ? '✓' : '';
    if (zoneLabel) {
      this.zoneGraphics.fillStyle(inFake ? 0xff444444 : 0x00ff8844);
      // just draw cursor differently
    }

    // Cursor
    const cy = this.trackTopY + this.cursorY * this.trackH;
    const cursorColor = inFake ? 0xff4444 : inZone ? 0x00ff88 : 0xffffff;
    this.cursorGraphics.fillStyle(cursorColor, 0.9);
    this.cursorGraphics.fillRoundedRect(tx, cy - 11, this.trackW, 22, 4);
  }

  // ── Result screen ─────────────────────────────────────────────────────────

  private finish() {
    if (this.done) return;
    this.done = true;

    const diff = getDifficultyConfig(this.cfg.skillLevel);
    const score = diff.holdDuration > 0 ? this.timeInZone / diff.holdDuration : 0;
    const maxComboSec = Math.floor(this.maxComboTicks * 50 / 1000);
    const result = calcResult(score, this.cfg.baseExp, diff, maxComboSec);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const gc = GRADE_COLORS[result.grade];

    this.add.rectangle(0, 0, width, height, 0x000000, 0.72).setOrigin(0).setDepth(19).setInteractive();
    const safeB  = Math.max(52, Math.round(height * 0.08));
    const cardTop = Math.round(height * 0.12);
    const cardBot = height - safeB;
    const cardH   = cardBot - cardTop;
    const cardW   = Math.min(width - 16, 440);
    const gradeFs = Phaser.Math.Clamp(Math.round(Math.min(width * 0.24, cardH * 0.28)), 56, 96);
    const statFs  = Phaser.Math.Clamp(Math.round(width * 0.034), 12, 15);
    const btnFs   = Phaser.Math.Clamp(Math.round(width * 0.044), 15, 18);

    this.add.rectangle(cx, cardTop + cardH / 2, cardW, cardH, 0x06060f, 0.97)
      .setStrokeStyle(1.5, diff.accentColor, 0.85).setOrigin(0.5).setDepth(20);

    this.add.text(cx, cardTop + 18, 'РЕЗУЛЬТАТ', {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.048), 16, 20)}px Arial`, color: '#fff'
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cardTop + cardH * 0.30, result.grade, {
      font: `bold ${gradeFs}px Arial`, color: gc
    }).setOrigin(0.5).setDepth(21);
    const pct = Math.round(score * 100);
    this.add.text(cx, cardTop + cardH * 0.56, `В зоне: ${pct}%  |  Серия: ${result.combo}с`, {
      font: `${statFs}px Arial`, color: '#ccc',
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cardTop + cardH * 0.65, `+${result.expGained} EXP  |  Бонус трека: +${result.qualityBonus}%`, {
      font: `${statFs}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cardTop + cardH * 0.74, `Уровень сложности: ${diff.label}`, {
      font: `${Math.round(statFs * 0.87)}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);

    const cont = this.add.text(cx, cardBot - 10, '[ Продолжить ]', {
      font: `bold ${btnFs}px Arial`, color: diff.accentHex,
      backgroundColor: '#110022', padding: { x: 24, y: 12 },
    }).setOrigin(0.5, 1).setInteractive().setDepth(21);

    cont.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete(result);
    });
  }
}

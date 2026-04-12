/**
 * TimingGame — попадание в такт.
 * Tier 0-1: медленный бар, широкая зона, 3-4 раунда.
 * Tier 2-3: быстрый бар, узкая зона, 4-5 раундов.
 * Tier 3+: появляется ложная (красная) зона, сбивающая серию.
 * Tier 4-5: очень узкая зона, высокая скорость, 6-7 раундов.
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

// Fake zone: always at barPos ≈ 0.18
const FAKE_ZONE_POS   = 0.15;
const FAKE_ZONE_WIDTH = 0.07;

export default class TimingGame extends Phaser.Scene {
  private cfg!: MinigameConfig;
  private onComplete!: (result: MinigameResult) => void;

  private barPos = 0;
  private barDir = 1;
  private round = 0;
  private hits: number[] = [];
  private barGraphics!: Phaser.GameObjects.Graphics;
  private roundText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private locked = false;
  private combo = 0;
  private maxCombo = 0;
  private roundsTotal = 0;

  constructor() { super('TimingGame'); }

  init(data: { config: MinigameConfig; onComplete: (result: MinigameResult) => void }) {
    this.cfg = data.config;
    this.onComplete = data.onComplete;
    this.round = 0;
    this.hits = [];
    this.barPos = 0;
    this.barDir = 1;
    this.locked = false;
    this.combo = 0;
    this.maxCombo = 0;
  }

  create() {
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    this.roundsTotal = Math.max(1, this.cfg.timingRoundsOverride ?? diff.timingRounds);
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const isSmall = width < 480;

    this.add.rectangle(0, 0, width, height, 0x06060f).setOrigin(0);
    this.add.rectangle(cx, 0, width, 5, diff.accentColor).setOrigin(0.5, 0);

    // Tier badge
    this.add.text(width - 10, 8, diff.label, {
      font: `bold ${isSmall ? 11 : 12}px Arial`, color: diff.accentHex,
    }).setOrigin(1, 0);

    this.add.text(cx, 28, '🎵 ПОПАДИ В ТАКТ', { font: `bold ${isSmall ? 17 : 20}px Arial`, color: diff.accentHex }).setOrigin(0.5);
    this.add.text(cx, 52, 'Нажми когда ползунок в зелёной зоне!', { font: `${isSmall ? 11 : 12}px Arial`, color: '#aaa' }).setOrigin(0.5);

    this.roundText = this.add.text(cx, 74, `Раунд 1 / ${this.roundsTotal}`, {
      font: '14px Arial', color: '#fff',
    }).setOrigin(0.5);

    // Round score dots
    for (let i = 0; i < this.roundsTotal; i++) {
      const dotX = cx - (this.roundsTotal - 1) * 14 + i * 28;
      this.add.circle(dotX, 98, 8, 0x222244).setName(`dot_${i}`);
    }

    // Bar track — use full width with responsive padding
    const trackPad = isSmall ? 20 : 30;
    const trackY = height / 2;
    const trackW = width - trackPad * 2;
    this.add.rectangle(cx, trackY, trackW, 28, 0x1a1a2e).setOrigin(0.5);

    // Real green zone (center 30% of track)
    const zoneW = trackW * diff.timingZoneFrac;
    this.add.rectangle(cx, trackY, zoneW, 28, 0x00ff4422).setOrigin(0.5).setStrokeStyle(2, 0x00ff88);
    this.add.text(cx, trackY - 22, '▼ ЦЕЛЬ', { font: '10px Arial', color: '#00ff88' }).setOrigin(0.5);

    // Fake zone (tier 3+)
    if (diff.timingFakeZones) {
      const trackLeft = cx - trackW / 2;
      const fakeX = trackLeft + (FAKE_ZONE_POS + FAKE_ZONE_WIDTH / 2) * trackW;
      this.add.rectangle(fakeX, trackY, FAKE_ZONE_WIDTH * trackW, 28, 0xff222222).setStrokeStyle(2, 0xff4444);
      this.add.text(fakeX, trackY - 22, '⚠', { font: '12px Arial', color: '#ff4444' }).setOrigin(0.5);
    }

    this.barGraphics = this.add.graphics();
    this.comboText = this.add.text(cx, trackY + 46, '', {
      font: `bold ${isSmall ? 13 : 14}px Arial`, color: '#FFD700',
    }).setOrigin(0.5);

    // Hit button — responsive size
    const btnW = Math.min(Math.round(width * 0.52), 240);
    const btnH = Math.max(56, Math.round(height * 0.082));
    const btnY = trackY + Math.round(height * 0.16);
    const btn = this.add
      .rectangle(cx, btnY, btnW, btnH, 0x1a1a2e)
      .setStrokeStyle(3, diff.accentColor)
      .setInteractive();
    this.add.text(cx, btnY, `🎤  БИТ!`, {
      font: `bold ${isSmall ? 20 : 22}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5);

    btn.on('pointerdown', () => this.onHit());
    this.input.keyboard?.on('keydown-SPACE', () => this.onHit());

    // Help text at safe distance from bottom
    const helpY = height - Math.max(28, Math.round(height * 0.04));
    this.add.text(cx, helpY, '(пробел или нажми)', {
      font: '11px Arial', color: '#333',
    }).setOrigin(0.5);
  }

  update(_t: number, delta: number) {
    if (this.locked) return;
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    this.barPos += diff.barSpeed * (delta / 1000) * this.barDir;
    if (this.barPos >= 1 || this.barPos <= 0) this.barDir *= -1;
    this.barPos = Phaser.Math.Clamp(this.barPos, 0, 1);

    const { width, height } = this.cameras.main;
    const trackPad = width < 480 ? 20 : 30;
    const trackW = width - trackPad * 2;
    const trackY = height / 2;
    const barX = (width / 2 - trackW / 2) + this.barPos * trackW;

    const halfZone = diff.timingZoneFrac / 2;
    const inGreen = this.barPos > (0.5 - halfZone) && this.barPos < (0.5 + halfZone);
    const inFake  = diff.timingFakeZones &&
                    this.barPos > FAKE_ZONE_POS &&
                    this.barPos < (FAKE_ZONE_POS + FAKE_ZONE_WIDTH);

    const barColor = inFake ? 0xff4444 : inGreen ? 0xFFD700 : 0xffffff;
    this.barGraphics.clear();
    this.barGraphics.fillStyle(barColor, 0.95);
    this.barGraphics.fillRect(barX - 7, trackY - 14, 14, 28);
  }

  // ── Hit logic ─────────────────────────────────────────────────────────────

  private onHit() {
    if (this.locked) return;
    const diff = getDifficultyConfig(this.cfg.skillLevel);

    const halfZone = diff.timingZoneFrac / 2;
    const distFromCenter = Math.abs(this.barPos - 0.5);

    const inFake = diff.timingFakeZones &&
                   this.barPos > FAKE_ZONE_POS &&
                   this.barPos < (FAKE_ZONE_POS + FAKE_ZONE_WIDTH);

    let hitScore: number;
    let feedbackText: string;
    let feedbackColor: string;

    if (inFake) {
      hitScore = 0;
      feedbackText = '💀 ЛОВУШКА!';
      feedbackColor = '#FF4444';
      this.combo = 0;
    } else if (distFromCenter < halfZone * 0.25) {
      hitScore = 1.0;
      feedbackText = '🔥 PERFECT!';
      feedbackColor = '#FFD700';
      this.combo++;
    } else if (distFromCenter < halfZone * 0.60) {
      hitScore = 0.70;
      feedbackText = 'ХОРОШО!';
      feedbackColor = '#00FF88';
      this.combo++;
    } else if (distFromCenter < halfZone) {
      hitScore = 0.35;
      feedbackText = 'НОРМАЛЬНО';
      feedbackColor = '#FFAA00';
      this.combo = 0;
    } else {
      hitScore = 0;
      feedbackText = 'МИМО';
      feedbackColor = '#FF4444';
      this.combo = 0;
    }

    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.hits.push(hitScore);

    // Feedback float text
    const { width, height } = this.cameras.main;
    const t = this.add.text(width / 2, height / 2 + 60, feedbackText, {
      font: 'bold 20px Arial', color: feedbackColor,
    }).setOrigin(0.5).setAlpha(1);
    this.tweens.add({ targets: t, alpha: 0, y: height / 2 + 28, duration: 700, onComplete: () => t.destroy() });

    // Combo display
    if (diff.comboEnabled && this.combo >= 2) {
      this.comboText.setText(`🔥 СЕРИЯ ×${this.combo}`);
    } else {
      this.comboText.setText('');
    }

    // Update result dot
    const dotColor =
      hitScore >= 0.9 ? 0xFFD700 :
      hitScore >= 0.5 ? 0x00ff88 :
      hitScore > 0    ? 0xffaa00 :
                        0xff4444;
    const dot = this.children.getByName(`dot_${this.hits.length - 1}`) as Phaser.GameObjects.Arc;
    if (dot) dot.setFillStyle(dotColor);

    this.round++;
    if (this.round < this.roundsTotal) {
      this.roundText.setText(`Раунд ${this.round + 1} / ${this.roundsTotal}`);
    } else {
      this.locked = true;
      this.time.delayedCall(800, () => this.finish());
    }
  }

  // ── Result screen ─────────────────────────────────────────────────────────

  private finish() {
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    const avg = this.hits.length > 0
      ? this.hits.reduce((a, b) => a + b, 0) / this.hits.length
      : 0;
    const result = calcResult(avg, this.cfg.baseExp, diff, this.maxCombo);
    const successHits = this.hits.filter((h) => h > 0).length;
    result.successHits = successHits;
    result.totalRounds = this.roundsTotal;
    if (typeof this.cfg.requiredSuccessHitsForLevel === 'number') {
      const requiredHits = Math.max(1, this.cfg.requiredSuccessHitsForLevel);
      result.requiredHitsForLevel = requiredHits;
      result.levelUpQualified = successHits >= requiredHits;
    }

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

    const perfectHits = this.hits.filter(h => h >= 0.9).length;
    this.add.text(cx, cardTop + cardH * 0.53, `Perfect: ${perfectHits}/${this.roundsTotal}  |  Серия ×${result.combo}`, {
      font: `${statFs}px Arial`, color: '#ccc',
    }).setOrigin(0.5).setDepth(21);
    if (typeof result.requiredHitsForLevel === 'number') {
      const flowOk = result.levelUpQualified ? '✓ Навык засчитан' : '✗ Навык не засчитан';
      this.add.text(cx, cardTop + cardH * 0.61, `Попаданий: ${successHits}/${this.roundsTotal} (нужно ${result.requiredHitsForLevel})  ${flowOk}`, {
        font: `${Math.round(statFs * 0.87)}px Arial`, color: result.levelUpQualified ? '#00ff88' : '#ff6666',
      }).setOrigin(0.5).setDepth(21);
    }
    this.add.text(cx, cardTop + cardH * 0.69, `+${result.expGained} EXP  |  Бонус трека: +${result.qualityBonus}%`, {
      font: `${statFs}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cardTop + cardH * 0.77, `Уровень сложности: ${diff.label}`, {
      font: `${Math.round(statFs * 0.87)}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);

    const cont = this.add.text(cx, cardBot - 10, '[ Продолжить ]', {
      font: `bold ${btnFs}px Arial`, color: diff.accentHex,
      backgroundColor: '#002211', padding: { x: 24, y: 12 },
    }).setOrigin(0.5, 1).setInteractive().setDepth(21);

    cont.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete(result);
    });
  }
}

/**
 * TapGame — быстрые нажатия.
 * Сложность растёт каждые 10 уровней навыка (tier 0-5).
 * Добавляются: ложные зоны, движущаяся зона, комбо, perfect/good/miss фидбек.
 * Награда: только EXP навыка + бонус к качеству трека (без популярности).
 */
import Phaser from 'phaser';
import {
  calcResult,
  getDifficultyConfig,
  type MinigameConfig,
  type MinigameResult,
  GRADE_COLORS,
} from './MinigameManager';

export default class TapGame extends Phaser.Scene {
  private cfg!: MinigameConfig;
  private onComplete!: (result: MinigameResult) => void;

  private taps = 0;
  private combo = 0;
  private maxCombo = 0;
  private timeLeft = 0;
  private timerEvent!: Phaser.Time.TimerEvent;
  private done = false;

  // Main zone
  private mainZone!: Phaser.GameObjects.Rectangle;
  private mainZoneLabel!: Phaser.GameObjects.Text;
  private mainZoneX = 0;
  private mainZoneY = 0;

  // Fake zones
  private fakeZones: Phaser.GameObjects.Rectangle[] = [];

  // UI refs
  private tapText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;

  constructor() { super('TapGame'); }

  init(data: { config: MinigameConfig; onComplete: (result: MinigameResult) => void }) {
    this.cfg = data.config;
    this.onComplete = data.onComplete;
    this.taps = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.done = false;
    this.fakeZones = [];
  }

  create() {
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    this.timeLeft = diff.tapDuration;

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const isSmall = width < 480;

    // Background
    this.add.rectangle(0, 0, width, height, 0x06060f).setOrigin(0);
    this.add.rectangle(cx, 0, width, 5, diff.accentColor).setOrigin(0.5, 0);

    // Tier badge
    this.add.text(width - 10, 8, diff.label, {
      font: `bold ${isSmall ? 11 : 12}px Arial`, color: diff.accentHex,
    }).setOrigin(1, 0);

    // Title
    const titleFontSize = isSmall ? 17 : 20;
    const subFontSize = isSmall ? 11 : 12;
    this.add.text(cx, 28, '⚡ БЫСТРЫЙ ПОТОК', { font: `bold ${titleFontSize}px Arial`, color: diff.accentHex }).setOrigin(0.5);
    this.add.text(cx, 52, 'Тапай ЗЕЛЁНУЮ зону — избегай КРАСНЫХ!', { font: `${subFontSize}px Arial`, color: '#aaa' }).setOrigin(0.5);

    // Timer bar bg
    this.add.rectangle(cx, 70, width - 24, 8, 0x1a1a2e).setOrigin(0.5);
    this.progressBar = this.add.graphics();

    // Timer
    this.timerText = this.add.text(cx, 86, (diff.tapDuration / 1000).toFixed(1), {
      font: '16px monospace', color: '#ffffff',
    }).setOrigin(0.5);

    // Large tap count — font size scales with screen height
    const countFontSize = Math.min(80, Math.round(height * 0.13));
    this.tapText = this.add.text(cx, height / 2 - Math.round(height * 0.12), '0', {
      font: `bold ${countFontSize}px Arial`, color: diff.accentHex,
    }).setOrigin(0.5);

    this.add.text(cx, height / 2 + Math.round(height * 0.04), `Цель: ${diff.tapTarget} тапов для S`, {
      font: `${isSmall ? 12 : 13}px Arial`, color: '#555',
    }).setOrigin(0.5);

    // Combo display
    this.comboText = this.add.text(cx, height / 2 + Math.round(height * 0.08), '', {
      font: `bold ${isSmall ? 14 : 15}px Arial`, color: '#FFD700',
    }).setOrigin(0.5);

    // === Main tap zone — responsive size & position ===
    const zoneW = Math.min(Math.round(width * 0.52), 240);
    const zoneH = Math.max(68, Math.round(height * 0.1));
    this.mainZoneX = cx;
    // Position zone in the lower third of screen, with at least 60px from bottom
    this.mainZoneY = Math.min(height - 60 - zoneH / 2, height / 2 + Math.round(height * 0.22));
    this.mainZone = this.add
      .rectangle(this.mainZoneX, this.mainZoneY, zoneW, zoneH, 0x00ff8822)
      .setStrokeStyle(3, 0x00ff88)
      .setInteractive();
    this.mainZoneLabel = this.add.text(this.mainZoneX, this.mainZoneY, '👆  ТАП', {
      font: `bold ${isSmall ? 18 : 20}px Arial`, color: '#00ff88',
    }).setOrigin(0.5);

    this.mainZone.on('pointerdown', () => this.onHit());

    // === Fake (trap) zones — responsive positions ===
    const fakeOffset = Math.round(width * 0.34);
    const fakeW = Math.min(90, Math.round(width * 0.22));
    const fakeH = Math.max(50, Math.round(zoneH * 0.78));
    const fakeSlots = [
      { x: cx - fakeOffset, y: this.mainZoneY },
      { x: cx + fakeOffset, y: this.mainZoneY },
    ];
    for (let i = 0; i < diff.tapFakeZones; i++) {
      const pos = fakeSlots[i];
      const fz = this.add
        .rectangle(pos.x, pos.y, fakeW, fakeH, 0xff222211)
        .setStrokeStyle(2, 0xff4444)
        .setInteractive();
      this.add.text(pos.x, pos.y - Math.round(fakeH * 0.18), '✋', { font: '18px Arial', color: '#ff4444' }).setOrigin(0.5);
      this.add.text(pos.x, pos.y + Math.round(fakeH * 0.22), 'МИМО', { font: '9px Arial', color: '#ff4444' }).setOrigin(0.5);
      fz.on('pointerdown', () => this.onTrap());
      this.fakeZones.push(fz);
    }

    // Tap anywhere outside zones = miss
    this.input.on(
      'pointerdown',
      (_ptr: Phaser.Input.Pointer, objs: Phaser.GameObjects.GameObject[]) => {
        if (this.done) return;
        if (objs.length === 0) this.onMiss();
      },
    );

    this.timerEvent = this.time.addEvent({
      delay: 50, loop: true, callback: this.tick, callbackScope: this,
    });
  }

  update() {
    if (this.done) return;
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    if (!diff.tapZoneMoving) return;
    const { width } = this.cameras.main;
    const amplitude = width * 0.22;
    const speed = diff.tier >= 5 ? 0.006 : 0.0015 + diff.tier * 0.0004;
    this.mainZoneX = width / 2 + Math.sin(this.time.now * speed) * amplitude;
    this.mainZone.setPosition(this.mainZoneX, this.mainZoneY);
    this.mainZoneLabel.setPosition(this.mainZoneX, this.mainZoneY);
  }

  // ── Interactions ──────────────────────────────────────────────────────────

  private onHit() {
    if (this.done || this.timeLeft <= 0) return;
    this.taps++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.tapText.setText(String(this.taps));
    this.cameras.main.shake(25, 0.0018);

    const diff = getDifficultyConfig(this.cfg.skillLevel);
    const label = this.combo >= 10 ? 'PERFECT! 🔥' : this.combo >= 4 ? 'ХОРОШО!' : 'ТАП';
    const color = this.combo >= 10 ? '#FFD700' : this.combo >= 4 ? '#00FF88' : diff.accentHex;
    this.showFeedback(label, color);

    if (diff.comboEnabled && this.combo >= 3) {
      this.comboText.setText(`🔥 КОМБО ×${this.combo}`);
    }
    this.tweens.add({
      targets: this.mainZone, scaleX: 1.09, scaleY: 1.09, duration: 55, yoyo: true,
    });
  }

  private onTrap() {
    if (this.done || this.timeLeft <= 0) return;
    if (this.taps > 0) this.taps--;
    this.tapText.setText(String(this.taps));
    this.combo = 0;
    this.comboText.setText('');
    this.cameras.main.shake(70, 0.007);
    this.showFeedback('ЛОВУШКА! −1', '#FF4444');
  }

  private onMiss() {
    if (this.done || this.timeLeft <= 0) return;
    this.combo = 0;
    this.comboText.setText('');
  }

  private showFeedback(text: string, color: string) {
    const { width, height } = this.cameras.main;
    const t = this.add
      .text(
        width / 2 + Phaser.Math.Between(-36, 36),
        height / 2 + 58,
        text,
        { font: 'bold 17px Arial', color },
      )
      .setOrigin(0.5).setAlpha(1).setDepth(5);
    this.tweens.add({
      targets: t, alpha: 0, y: height / 2 + 22, duration: 650, onComplete: () => t.destroy(),
    });
  }

  // ── Timer ─────────────────────────────────────────────────────────────────

  private tick() {
    const diff = getDifficultyConfig(this.cfg.skillLevel);
    this.timeLeft -= 50;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.timerEvent.remove();
      this.finish();
      return;
    }
    const pct = this.timeLeft / diff.tapDuration;
    this.timerText.setText((this.timeLeft / 1000).toFixed(1));
    const barColor = pct > 0.5 ? 0x00ff88 : pct > 0.25 ? 0xffaa00 : 0xff4444;
    const w = this.cameras.main.width;
    this.progressBar.clear();
    this.progressBar.fillStyle(barColor);
    this.progressBar.fillRect(12, 66, (w - 24) * pct, 8);
  }

  // ── Result screen ─────────────────────────────────────────────────────────

  private finish() {
    if (this.done) return;
    this.done = true;

    const diff = getDifficultyConfig(this.cfg.skillLevel);
    const score = Math.min(1, Math.max(0, this.taps) / diff.tapTarget);
    const result = calcResult(score, this.cfg.baseExp, diff, this.maxCombo);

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
    this.add.text(cx, cardTop + cardH * 0.56, `${this.taps} тапов  |  Макс. комбо ×${result.combo}`, {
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
      backgroundColor: '#0d0d1a', padding: { x: 24, y: 12 },
    }).setOrigin(0.5, 1).setInteractive().setDepth(21);

    cont.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete(result);
    });
  }
}

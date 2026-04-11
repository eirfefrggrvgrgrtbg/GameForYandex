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

    // Background
    this.add.rectangle(0, 0, width, height, 0x06060f).setOrigin(0);
    this.add.rectangle(cx, 0, width, 5, diff.accentColor).setOrigin(0.5, 0);

    // Tier badge
    this.add.text(width - 10, 8, diff.label, {
      font: 'bold 12px Arial', color: diff.accentHex,
    }).setOrigin(1, 0);

    // Title
    this.add.text(cx, 28, '⚡ БЫСТРЫЙ ПОТОК', { font: 'bold 20px Arial', color: diff.accentHex }).setOrigin(0.5);
    this.add.text(cx, 52, 'Тапай ЗЕЛЁНУЮ зону — избегай КРАСНЫХ!', { font: '12px Arial', color: '#aaa' }).setOrigin(0.5);

    // Timer bar bg
    this.add.rectangle(cx, 70, width - 24, 8, 0x1a1a2e).setOrigin(0.5);
    this.progressBar = this.add.graphics();

    // Timer
    this.timerText = this.add.text(cx, 86, (diff.tapDuration / 1000).toFixed(1), {
      font: '16px monospace', color: '#ffffff',
    }).setOrigin(0.5);

    // Large tap count
    this.tapText = this.add.text(cx, height / 2 - 70, '0', {
      font: 'bold 80px Arial', color: diff.accentHex,
    }).setOrigin(0.5);

    this.add.text(cx, height / 2 + 24, `Цель: ${diff.tapTarget} тапов для S`, {
      font: '13px Arial', color: '#555',
    }).setOrigin(0.5);

    // Combo display
    this.comboText = this.add.text(cx, height / 2 + 44, '', {
      font: 'bold 15px Arial', color: '#FFD700',
    }).setOrigin(0.5);

    // === Main tap zone ===
    this.mainZoneX = cx;
    this.mainZoneY = height / 2 + 132;
    this.mainZone = this.add
      .rectangle(this.mainZoneX, this.mainZoneY, 200, 76, 0x00ff8822)
      .setStrokeStyle(3, 0x00ff88)
      .setInteractive();
    this.mainZoneLabel = this.add.text(this.mainZoneX, this.mainZoneY, '👆  ТАП', {
      font: 'bold 20px Arial', color: '#00ff88',
    }).setOrigin(0.5);

    this.mainZone.on('pointerdown', () => this.onHit());

    // === Fake (trap) zones ===
    const fakeSlots = [
      { x: cx - 132, y: this.mainZoneY },
      { x: cx + 132, y: this.mainZoneY },
    ];
    for (let i = 0; i < diff.tapFakeZones; i++) {
      const pos = fakeSlots[i];
      const fz = this.add
        .rectangle(pos.x, pos.y, 90, 58, 0xff222211)
        .setStrokeStyle(2, 0xff4444)
        .setInteractive();
      this.add.text(pos.x, pos.y - 8, '✋', { font: '20px Arial', color: '#ff4444' }).setOrigin(0.5);
      this.add.text(pos.x, pos.y + 14, 'МИМО', { font: '9px Arial', color: '#ff4444' }).setOrigin(0.5);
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
    const cy = height / 2;
    const gc = GRADE_COLORS[result.grade];

    this.add.rectangle(0, 0, width, height, 0x000000, 0.78).setOrigin(0).setDepth(20).setInteractive();
    this.add.text(cx, cy - 92, 'РЕЗУЛЬТАТ', { font: 'bold 20px Arial', color: '#fff' }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy - 28, result.grade, { font: 'bold 90px Arial', color: gc }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy + 46, `${this.taps} тапов  |  Макс. комбо ×${result.combo}`, {
      font: '14px Arial', color: '#ccc',
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy + 66, `+${result.expGained} EXP  |  Бонус трека: +${result.qualityBonus}%`, {
      font: '14px Arial', color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy + 84, `Уровень сложности: ${diff.label}`, {
      font: '12px Arial', color: diff.accentHex,
    }).setOrigin(0.5).setDepth(21);

    const cont = this.add.text(cx, cy + 118, '[ Продолжить ]', {
      font: '18px Arial', color: diff.accentHex,
      backgroundColor: '#110011', padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive().setDepth(21);

    cont.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete(result);
    });
  }
}

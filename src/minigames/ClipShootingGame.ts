/**
 * ClipShootingGame — Tap glowing markers to capture "perfect moments" during clip filming.
 * Score 30 points in 60 seconds to get a view bonus on your track.
 *
 * Designed to feel atmospheric: cinematic dark palette, crosshair targets,
 * REC indicator, film-frame corners. Fits the musical career visual language.
 */
import Phaser from 'phaser';

// ─── Constants ────────────────────────────────────────────────────────────────
const DURATION_MS       = 60_000;  // 60 second session
const TARGET_SCORE      = 30;      // points needed for full success
const TARGET_DENSITY_MULTIPLIER = 6;
const SPAWN_INTERVAL_SLOW = Math.round(4_800 / TARGET_DENSITY_MULTIPLIER); // 6x denser early phase
const SPAWN_INTERVAL_FAST = Math.round(2_600 / TARGET_DENSITY_MULTIPLIER); // 6x denser late phase
const MAX_ON_SCREEN     = 3 * TARGET_DENSITY_MULTIPLIER;       // simultaneous targets cap
const TARGET_LIFETIME   = 4_200;   // ms before a target auto-disappears

// ─── Public types ─────────────────────────────────────────────────────────────
export interface ClipMinigameConfig {
  trackName: string;
  type: 'home' | 'decent' | 'pro';
}

export interface ClipMinigameResult {
  score:  number;   // raw points scored
  bonus:  number;   // view-multiplier bonus handed back to ClipPanel
  grade:  'gold' | 'silver' | 'bronze' | 'miss';
}

// ─── Scene ────────────────────────────────────────────────────────────────────
export default class ClipShootingGame extends Phaser.Scene {
  private cfg!: ClipMinigameConfig;
  private onComplete!: (result: ClipMinigameResult) => void;

  private points     = 0;
  private timeLeft   = DURATION_MS;
  private gameOver   = false;
  private targets: Phaser.GameObjects.Container[] = [];

  private countdownEvent!: Phaser.Time.TimerEvent;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;
  private scoreBar!: Phaser.GameObjects.Graphics;

  constructor() {
    super('ClipShootingGame');
  }

  init(data: { config: ClipMinigameConfig; onComplete: (result: ClipMinigameResult) => void }) {
    this.cfg        = data.config;
    this.onComplete = data.onComplete;
    this.points     = 0;
    this.timeLeft   = DURATION_MS;
    this.gameOver   = false;
    this.targets    = [];
  }

  // ── create ──────────────────────────────────────────────────────────────────
  create() {
    const { width, height } = this.cameras.main;

    this._buildBackground(width, height);
    this._buildHUD(width, height);
    this._buildHint(width, height);

    // Spawn first target after a short dramatic pause
    this.time.delayedCall(900, () => {
      if (!this.gameOver) {
        this._spawnTarget();
        this._scheduleNextSpawn();
      }
    });

    // 50ms tick for the countdown bar
    this.countdownEvent = this.time.addEvent({
      delay: 50,
      loop: true,
      callback: this._tick,
      callbackScope: this,
    });
  }

  // ── Background & chrome ─────────────────────────────────────────────────────
  private _buildBackground(w: number, h: number) {
    // Deep cinematic gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040608, 0x090b14, 0x0e0814, 0x04060a, 1);
    bg.fillRect(0, 0, w, h);

    // Subtle scanlines (film grain feel)
    const totalH = this.cameras.main.height;
    const sl = this.add.graphics();
    sl.fillStyle(0x000000, 0.07);
    for (let y = 0; y < totalH; y += 4) sl.fillRect(0, y, w, 2);

    // Soft ambient glows
    const glow = this.add.graphics();
    glow.fillStyle(0xffd166, 0.04);
    glow.fillCircle(w * 0.15, h * 0.35, 120);
    glow.fillStyle(0x3a86ff, 0.03);
    glow.fillCircle(w * 0.88, h * 0.7, 150);

    // Top accent — warm gold (film color)
    this.add.rectangle(w / 2, 0, w, 3, 0xffd166, 1).setOrigin(0.5, 0);

    // Film-frame corner brackets
    this._drawCorners(w, h);
  }

  private _drawCorners(w: number, h: number) {
    const g = this.add.graphics();
    g.lineStyle(1.5, 0xffd166, 0.22);
    const s = 22;
    const p = 10;
    // TL
    g.beginPath(); g.moveTo(p, p + s); g.lineTo(p, p); g.lineTo(p + s, p); g.strokePath();
    // TR
    g.beginPath(); g.moveTo(w - p - s, p); g.lineTo(w - p, p); g.lineTo(w - p, p + s); g.strokePath();
    // BL
    g.beginPath(); g.moveTo(p, h - p - s); g.lineTo(p, h - p); g.lineTo(p + s, h - p); g.strokePath();
    // BR
    g.beginPath(); g.moveTo(w - p - s, h - p); g.lineTo(w - p, h - p); g.lineTo(w - p, h - p - s); g.strokePath();
  }

  // ── HUD ─────────────────────────────────────────────────────────────────────
  private _buildHUD(w: number, _h: number) {
    // REC blinking dot
    const recDot = this.add.circle(18, 24, 5, 0xff2244, 0.95);
    this.add.text(28, 24, 'REC', { font: 'bold 11px Arial', color: '#ff2244' }).setOrigin(0, 0.5);
    this.tweens.add({ targets: recDot, alpha: 0.1, duration: 750, yoyo: true, repeat: -1 });

    // Title
    this.add.text(w / 2, 24, 'СЪЁМКА КЛИПА', {
      font: 'bold 17px Arial', color: '#ffd166', letterSpacing: 3,
    }).setOrigin(0.5);

    // Track name subtitle
    const shortName = this.cfg.trackName.length > 26
      ? this.cfg.trackName.slice(0, 25) + '…'
      : this.cfg.trackName;
    this.add.text(w / 2, 44, `"${shortName}"`, {
      font: '11px Arial', color: '#666688',
    }).setOrigin(0.5);

    // Timer (top right)
    this.timerText = this.add.text(w - 14, 24, '60.0', {
      font: '13px monospace', color: '#888899', align: 'right',
    }).setOrigin(1, 0.5);

    // Time progress bar track
    this.add.rectangle(w / 2, 60, w - 20, 5, 0x1a1520).setOrigin(0.5);
    this.progressBar = this.add.graphics();

    // Score bar track (below time bar)
    this.add.rectangle(w / 2, 72, w - 20, 5, 0x1a1520).setOrigin(0.5);
    this.scoreBar = this.add.graphics();

    // Score label
    this.scoreText = this.add.text(w / 2, 88, `КАДРЫ: 0 / ${TARGET_SCORE}`, {
      font: 'bold 18px Arial', color: '#ffffff',
    }).setOrigin(0.5);

    this._redrawBars(w);
  }

  private _buildHint(w: number, h: number) {
    this.add.text(w / 2, h - 22, 'Нажимай на светящиеся маркеры ● чтобы поймать кадр', {
      font: '11px Arial', color: '#44445a', align: 'center',
    }).setOrigin(0.5);
  }

  private _redrawBars(w: number) {
    // Time bar
    const timePct = Math.max(0, this.timeLeft / DURATION_MS);
    const timeColor = timePct > 0.5 ? 0x4488ff : timePct > 0.25 ? 0xffaa00 : 0xff3344;
    this.progressBar.clear();
    this.progressBar.fillStyle(timeColor, 0.85);
    this.progressBar.fillRect(10, 57, (w - 20) * timePct, 5);

    // Score bar
    const scorePct = Math.min(1, this.points / TARGET_SCORE);
    const scoreColor = scorePct >= 1 ? 0x00ff88 : scorePct >= 0.67 ? 0xffd166 : 0xff8844;
    this.scoreBar.clear();
    this.scoreBar.fillStyle(scoreColor, 0.9);
    this.scoreBar.fillRect(10, 69, (w - 20) * scorePct, 5);
  }

  // ── Target spawning ──────────────────────────────────────────────────────────
  private _scheduleNextSpawn() {
    if (this.gameOver) return;

    // Interval shortens in second half of the session
    const elapsed  = DURATION_MS - this.timeLeft;
    const interval = elapsed > DURATION_MS / 2 ? SPAWN_INTERVAL_FAST : SPAWN_INTERVAL_SLOW;

    this.time.delayedCall(interval, () => {
      if (this.gameOver) return;
      if (this.targets.length < MAX_ON_SCREEN) this._spawnTarget();
      this._scheduleNextSpawn();
    });
  }

  private _spawnTarget() {
    if (this.gameOver) return;

    const { width, height } = this.cameras.main;

    // Safe spawn zone: skip top HUD (first 115 px) and bottom hint (last 45 px)
    const x = Phaser.Math.Between(44, width - 44);
    const y = Phaser.Math.Between(115, height - 45);

    const container = this.add.container(x, y);

    // Layers: outer diffuse glow → ring → inner hit circle → crosshair
    const glowOuter = this.add.circle(0, 0, 36, 0xffd166, 0.09);
    const ring      = this.add.circle(0, 0, 24, 0x000000, 0)
      .setStrokeStyle(1.5, 0xffd166, 0.55);
    const inner     = this.add.circle(0, 0, 14, 0xffd166, 0.88);

    // Tiny crosshair
    const cross = this.add.graphics();
    cross.lineStyle(1.2, 0xffffff, 0.55);
    cross.beginPath();
    cross.moveTo(-7, 0); cross.lineTo(7, 0);
    cross.moveTo(0, -7); cross.lineTo(0, 7);
    cross.strokePath();

    // Small frame number (decorative, changes each target)
    const frameNum = this.add.text(0, 22, `◆`, {
      font: '8px Arial', color: '#ffd16666', align: 'center',
    }).setOrigin(0.5);

    container.add([glowOuter, ring, inner, cross, frameNum]);

    // Pulsing scale
    this.tweens.add({
      targets: container,
      scaleX: 1.18, scaleY: 1.18,
      duration: 580,
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Gentle float
    const floatOffset = Phaser.Math.Between(-10, 10);
    this.tweens.add({
      targets: container,
      y: y + floatOffset,
      duration: Phaser.Math.Between(900, 1500),
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Fade in
    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: 1, duration: 280 });

    // Interactive hit area
    container.setSize(72, 72).setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => this._onHit(container));
    container.on('pointerover', () => {
      this.tweens.add({ targets: container, scaleX: 1.35, scaleY: 1.35, duration: 80, overwrite: true });
    });

    // Auto-expire
    const expireEvt = this.time.delayedCall(TARGET_LIFETIME, () => {
      if (!this.gameOver && this.targets.includes(container)) {
        this._removeTarget(container, false);
      }
    });
    (container as any)._expireEvt = expireEvt;

    this.targets.push(container);
  }

  // ── Hit & removal ────────────────────────────────────────────────────────────
  private _onHit(container: Phaser.GameObjects.Container) {
    if (this.gameOver) return;
    if (!this.targets.includes(container)) return;

    this._removeTarget(container, true);

    this.points++;
    const { width } = this.cameras.main;
    this.scoreText.setText(`КАДРЫ: ${this.points} / ${TARGET_SCORE}`);
    this._redrawBars(width);

    // Golden flash expanding from hit point
    const flash = this.add.circle(container.x, container.y, 18, 0xffd166, 0.65).setDepth(10);
    this.tweens.add({
      targets: flash, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 380,
      ease: 'Cubic.easeOut', onComplete: () => flash.destroy(),
    });

    // "+1" floating label
    const plusOne = this.add.text(
      container.x + Phaser.Math.Between(-16, 16),
      container.y - 8, '+1', {
        font: 'bold 17px Arial', color: '#ffd166',
      }
    ).setOrigin(0.5).setDepth(11);
    this.tweens.add({
      targets: plusOne, y: plusOne.y - 44, alpha: 0, duration: 680,
      ease: 'Cubic.easeOut', onComplete: () => plusOne.destroy(),
    });

    // Particle burst — 5 sparks
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const dist  = Phaser.Math.Between(24, 38);
      const spark = this.add.circle(container.x, container.y, 3, 0xffd166, 0.9).setDepth(10);
      this.tweens.add({
        targets: spark,
        x: container.x + Math.cos(angle) * dist,
        y: container.y + Math.sin(angle) * dist,
        alpha: 0, scaleX: 0.3, scaleY: 0.3, duration: 360,
        ease: 'Cubic.easeOut', onComplete: () => spark.destroy(),
      });
    }

    // Win condition
    if (this.points >= TARGET_SCORE) {
      this.time.delayedCall(320, () => this._endGame());
    }
  }

  private _removeTarget(container: Phaser.GameObjects.Container, wasHit: boolean) {
    const idx = this.targets.indexOf(container);
    if (idx === -1) return;
    this.targets.splice(idx, 1);

    const expEvt = (container as any)._expireEvt as Phaser.Time.TimerEvent;
    if (expEvt) expEvt.remove(false);

    if (wasHit) {
      this.tweens.add({
        targets: container, scaleX: 0, scaleY: 0, alpha: 0, duration: 180,
        ease: 'Back.easeIn', onComplete: () => container.destroy(),
      });
    } else {
      this.tweens.add({
        targets: container, alpha: 0, scaleX: 0.65, scaleY: 0.65, duration: 260,
        onComplete: () => container.destroy(),
      });
    }
  }

  // ── Countdown tick ───────────────────────────────────────────────────────────
  private _tick() {
    if (this.gameOver) return;
    this.timeLeft -= 50;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.countdownEvent.remove();
      this._endGame();
      return;
    }
    this.timerText.setText((this.timeLeft / 1000).toFixed(1));
    this._redrawBars(this.cameras.main.width);
  }

  // ── End game & result screen ─────────────────────────────────────────────────
  private _endGame() {
    if (this.gameOver) return;
    this.gameOver = true;
    this.countdownEvent?.remove();

    // Clear remaining targets
    [...this.targets].forEach(t => this._removeTarget(t, false));

    // Calculate grade & bonus
    let bonus: number;
    let grade: ClipMinigameResult['grade'];

    if (this.points >= TARGET_SCORE) {
      bonus = 1.50; grade = 'gold';
    } else if (this.points >= 20) {
      bonus = 1.25; grade = 'silver';
    } else if (this.points >= 10) {
      bonus = 1.10; grade = 'bronze';
    } else {
      bonus = 1.00; grade = 'miss';
    }

    this.time.delayedCall(350, () => this._showResultScreen(grade, bonus));
  }

  private _showResultScreen(grade: ClipMinigameResult['grade'], bonus: number) {
    const { width, height } = this.cameras.main;

    // Dim overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.84)
      .setOrigin(0).setDepth(20);

    // Decorative top separator
    this.add.rectangle(width / 2, height / 2 - 150, width * 0.7, 1, 0xffd166, 0.25)
      .setDepth(21);

    const META: Record<string, { title: string; sub: string; bonusDesc: string; color: string }> = {
      gold:   { title: 'КЛИП СНЯТ ИДЕАЛЬНО',        sub: 'Все моменты пойманы. Клип залетит в тренды!', bonusDesc: '+50% просмотров', color: '#ffd166' },
      silver: { title: 'ХОРОШИЙ КЛИП',               sub: 'Большинство удачных кадров схвачено.',         bonusDesc: '+25% просмотров', color: '#88ccff' },
      bronze: { title: 'СОЙДЁТ',                     sub: 'Часть кадров упущена. Могло быть лучше.',      bonusDesc: '+10% просмотров', color: '#cc8833' },
      miss:   { title: 'СЛАБЫЙ КЛИП',                sub: 'Слишком много упущенных моментов.',            bonusDesc: 'Бонуса нет',      color: '#ff4455' },
    };

    const m = META[grade];

    this.add.text(width / 2, height / 2 - 130, m.title, {
      font: 'bold 22px Arial', color: m.color, align: 'center',
      wordWrap: { width: width - 44 },
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height / 2 - 100, m.sub, {
      font: '13px Arial', color: '#88889a', align: 'center',
      wordWrap: { width: width - 60 },
    }).setOrigin(0.5).setDepth(21);

    // Big score number
    this.add.text(width / 2, height / 2 - 28, String(this.points), {
      font: 'bold 72px Arial', color: m.color,
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height / 2 + 46, `из ${TARGET_SCORE} кадров`, {
      font: '14px Arial', color: '#666677',
    }).setOrigin(0.5).setDepth(21);

    // Bonus badge
    this.add.rectangle(width / 2, height / 2 + 84, 200, 32, 0x1a1500).setDepth(21);
    this.add.text(width / 2, height / 2 + 84, m.bonusDesc, {
      font: 'bold 15px Arial', color: m.color,
    }).setOrigin(0.5).setDepth(22);

    // Decorative separator
    this.add.rectangle(width / 2, height / 2 + 108, width * 0.7, 1, 0xffd166, 0.18)
      .setDepth(21);

    // Continue button
    const btn = this.add.text(width / 2, height / 2 + 144, '[ ЗАВЕРШИТЬ СЪЁМКУ ]', {
      font: 'bold 16px Arial',
      color: '#ffd166',
      backgroundColor: '#130f00',
      padding: { x: 24, y: 12 },
    }).setOrigin(0.5).setDepth(22).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#ffffff', backgroundColor: '#251e00' }));
    btn.on('pointerout',  () => btn.setStyle({ color: '#ffd166', backgroundColor: '#130f00' }));
    btn.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete({ score: this.points, bonus, grade });
    });
  }
}

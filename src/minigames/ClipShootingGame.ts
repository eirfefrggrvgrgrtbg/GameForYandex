import { I18n } from '../i18n/I18n';
/**
 * ClipShootingGame — Tap glowing markers to capture "perfect moments" during clip filming.
 * Score 30 points in 60 seconds to get a royalty bonus on your track.
 *
 * Lives mechanic: 5 attempts. Each expired target costs 1 life.
 * At 0 lives — recording collapses → "КЛИП СОРВАЛСЯ".
 */
import Phaser from 'phaser';

// ─── Constants ────────────────────────────────────────────────────────────────
// Целевое количество шаров по типу клипа
const CLIP_TARGET_SCORE: Record<'home' | 'decent' | 'pro', number> = {
  home:   10,
  decent: 20,
  pro:    30,
};

const DURATION_MS       = 60_000;
const MAX_LIVES         = 5;

const TARGET_DENSITY_MULTIPLIER = 6;
const SPAWN_INTERVAL_SLOW = Math.round(4_800 / TARGET_DENSITY_MULTIPLIER);
const SPAWN_INTERVAL_FAST = Math.round(2_600 / TARGET_DENSITY_MULTIPLIER);
const MAX_ON_SCREEN     = 3 * TARGET_DENSITY_MULTIPLIER;
const TARGET_LIFETIME   = 4_200;

// ─── Public types ─────────────────────────────────────────────────────────────
export interface ClipMinigameConfig {
  trackName:    string;
  type:         'home' | 'decent' | 'pro';
  trackRoyalty: number;
}

export interface ClipMinigameResult {
  score:  number;
  bonus:  number;
  grade:  'gold' | 'silver' | 'bronze' | 'miss';
  failed: boolean;   // true = recording was aborted by losing all lives
}

// ─── Scene ────────────────────────────────────────────────────────────────────
export default class ClipShootingGame extends Phaser.Scene {
  private cfg!: ClipMinigameConfig;
  private onComplete!: (result: ClipMinigameResult) => void;

  private points     = 0;
  private livesLeft  = MAX_LIVES;
  private targetScore = 30;
  private timeLeft   = DURATION_MS;
  private gameOver   = false;
  private targets: Phaser.GameObjects.Container[] = [];

  private countdownEvent!: Phaser.Time.TimerEvent;
  private scoreText!:   Phaser.GameObjects.Text;
  private timerText!:   Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;
  private scoreBar!:    Phaser.GameObjects.Graphics;
  private livesDots:    Phaser.GameObjects.Arc[] = [];

  constructor() {
    super('ClipShootingGame');
  }

  init(data: { config: ClipMinigameConfig; onComplete: (result: ClipMinigameResult) => void }) {
    this.cfg          = data.config;
    this.onComplete   = data.onComplete;
    this.points       = 0;
    this.livesLeft    = MAX_LIVES;
    this.targetScore  = CLIP_TARGET_SCORE[data.config.type] ?? 30;
    this.timeLeft     = DURATION_MS;
    this.gameOver     = false;
    this.targets      = [];
    this.livesDots    = [];
  }

  // ── create ──────────────────────────────────────────────────────────────────
  create() {
    const { width, height } = this.cameras.main;

    this._buildBackground(width, height);
    this._buildHUD(width, height);
    this._buildHint(width, height);

    this.time.delayedCall(800, () => {
      if (!this.gameOver) {
        this._spawnTarget();
        this._scheduleNextSpawn();
      }
    });

    this.countdownEvent = this.time.addEvent({
      delay: 50, loop: true,
      callback: this._tick, callbackScope: this,
    });
  }

  // ── Background ──────────────────────────────────────────────────────────────
  private _buildBackground(w: number, h: number) {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040608, 0x090b14, 0x0e0814, 0x04060a, 1);
    bg.fillRect(0, 0, w, h);

    const totalH = this.cameras.main.height;
    const sl = this.add.graphics();
    sl.fillStyle(0x000000, 0.06);
    for (let y = 0; y < totalH; y += 4) sl.fillRect(0, y, w, 2);

    const glow = this.add.graphics();
    glow.fillStyle(0xffd166, 0.035);
    glow.fillCircle(w * 0.15, h * 0.35, 110);
    glow.fillStyle(0x3a86ff, 0.025);
    glow.fillCircle(w * 0.88, h * 0.7, 140);

    this.add.rectangle(w / 2, 0, w, 3, 0xffd166, 1).setOrigin(0.5, 0);
    this._drawCorners(w, h);
  }

  private _drawCorners(w: number, h: number) {
    const g = this.add.graphics();
    g.lineStyle(1.5, 0xffd166, 0.18);
    const s = 20; const p = 10;
    g.beginPath(); g.moveTo(p, p + s); g.lineTo(p, p); g.lineTo(p + s, p); g.strokePath();
    g.beginPath(); g.moveTo(w - p - s, p); g.lineTo(w - p, p); g.lineTo(w - p, p + s); g.strokePath();
    g.beginPath(); g.moveTo(p, h - p - s); g.lineTo(p, h - p); g.lineTo(p + s, h - p); g.strokePath();
    g.beginPath(); g.moveTo(w - p - s, h - p); g.lineTo(w - p, h - p); g.lineTo(w - p, h - p - s); g.strokePath();
  }

  // ── HUD ─────────────────────────────────────────────────────────────────────
  private _buildHUD(w: number, _h: number) {
    // REC dot
    const recDot = this.add.circle(18, 22, 5, 0xff2244, 0.95);
    this.add.text(28, 22, 'REC', { font: 'bold 11px Arial', color: '#ff2244' }).setOrigin(0, 0.5);
    this.tweens.add({ targets: recDot, alpha: 0.1, duration: 750, yoyo: true, repeat: -1 });

    // Title
    this.add.text(w / 2, 22, 'СЪЁМКА КЛИПА', {
      font: 'bold 16px Arial', color: '#ffd166', letterSpacing: 3,
    }).setOrigin(0.5);

    const shortName = this.cfg.trackName.length > 26
      ? this.cfg.trackName.slice(0, 25) + '…' : this.cfg.trackName;
    this.add.text(w / 2, 40, `"${shortName}"`, {
      font: '11px Arial', color: '#55557a',
    }).setOrigin(0.5);

    // Timer
    this.timerText = this.add.text(w - 14, 22, '60.0', {
      font: '13px monospace', color: '#777788', align: 'right',
    }).setOrigin(1, 0.5);

    // Time bar
    this.add.rectangle(w / 2, 56, w - 20, 4, 0x14161e).setOrigin(0.5);
    this.progressBar = this.add.graphics();

    // Score bar
    this.add.rectangle(w / 2, 66, w - 20, 4, 0x14161e).setOrigin(0.5);
    this.scoreBar = this.add.graphics();

    // Score text
    this.scoreText = this.add.text(w / 2, 80, `КАДРЫ: 0 / ${this.targetScore}`, {
      font: 'bold 17px Arial', color: '#ffffff',
    }).setOrigin(0.5);

    // ── Lives row ─────────────────────────────────────────────────────────────
    const livesY   = 99;
    const dotR     = 7;
    const dotGap   = 20;
    const totalW   = MAX_LIVES * dotGap;
    const startX   = w / 2 - totalW / 2 + dotGap / 2;

    this.add.text(startX - 28, livesY, 'ДУБЛИ:', {
      font: 'bold 10px Arial', color: '#605870', letterSpacing: 1,
    }).setOrigin(0, 0.5);

    for (let i = 0; i < MAX_LIVES; i++) {
      const dot = this.add.circle(startX + i * dotGap + 28, livesY, dotR, 0xee3355, 1);
      this.livesDots.push(dot);
    }

    this._redrawBars(w);
  }

  private _buildHint(w: number, h: number) {
    // Safe zone: position hint above the system navigation bar
    const hintY = h - Math.max(30, Math.round(h * 0.04));
    this.add.text(w / 2, hintY, 'Нажимай на маркеры ● · пропустил 5 = съёмка сорвалась', {
      font: '11px Arial', color: '#3a3a52', align: 'center',
    }).setOrigin(0.5);
  }

  // ── Bars ────────────────────────────────────────────────────────────────────
  private _redrawBars(w: number) {
    const timePct   = Math.max(0, this.timeLeft / DURATION_MS);
    const timeColor = timePct > 0.5 ? 0x4488ff : timePct > 0.25 ? 0xffaa00 : 0xff3344;
    this.progressBar.clear();
    this.progressBar.fillStyle(timeColor, 0.8);
    this.progressBar.fillRect(10, 54, (w - 20) * timePct, 4);

    const scorePct   = Math.min(1, this.points / this.targetScore);
    const scoreColor = scorePct >= 1 ? 0x00ff88 : scorePct >= 0.67 ? 0xffd166 : 0xff8844;
    this.scoreBar.clear();
    this.scoreBar.fillStyle(scoreColor, 0.85);
    this.scoreBar.fillRect(10, 64, (w - 20) * scorePct, 4);
  }

  private _redrawLives() {
    for (let i = 0; i < MAX_LIVES; i++) {
      const dot = this.livesDots[i];
      if (i < this.livesLeft) {
        dot.setFillStyle(0xee3355, 1);
        dot.setScale(1);
      } else {
        dot.setFillStyle(0x2a1822, 1);
        dot.setStrokeStyle(1, 0x5a2233, 0.6);
        dot.setScale(0.7);
      }
    }
  }

  // ── Spawning ─────────────────────────────────────────────────────────────────
  private _scheduleNextSpawn() {
    if (this.gameOver) return;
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
    const x = Phaser.Math.Between(44, width - 44);
    // Bottom boundary respects system navigation safe zone (~60px from bottom)
    const bottomSafe = Math.max(60, Math.round(height * 0.08));
    const y = Phaser.Math.Between(120, height - bottomSafe);

    const container = this.add.container(x, y);

    const glowOuter = this.add.circle(0, 0, 36, 0xffd166, 0.08);
    const ring      = this.add.circle(0, 0, 24, 0x000000, 0).setStrokeStyle(1.5, 0xffd166, 0.5);
    const inner     = this.add.circle(0, 0, 14, 0xffd166, 0.85);

    const cross = this.add.graphics();
    cross.lineStyle(1.2, 0xffffff, 0.5);
    cross.beginPath();
    cross.moveTo(-7, 0); cross.lineTo(7, 0);
    cross.moveTo(0, -7); cross.lineTo(0, 7);
    cross.strokePath();

    container.add([glowOuter, ring, inner, cross]);

    // Pulse
    this.tweens.add({
      targets: container, scaleX: 1.18, scaleY: 1.18,
      duration: 560, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    // Float
    const floatOffset = Phaser.Math.Between(-10, 10);
    this.tweens.add({
      targets: container, y: y + floatOffset,
      duration: Phaser.Math.Between(900, 1500), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    // Fade-in
    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: 1, duration: 240 });

    // Timer shrink ring — visual urgency
    const warningRing = this.add.circle(0, 0, 30, 0x000000, 0).setStrokeStyle(2, 0xff3344, 0);
    container.add(warningRing);
    this.time.delayedCall(TARGET_LIFETIME * 0.55, () => {
      if (this.targets.includes(container)) {
        this.tweens.add({ targets: warningRing, strokeAlpha: 0.7, duration: 300 });
        this.tweens.add({ targets: inner, fillColor: 0xff8844, duration: 400 });
      }
    });

    container.setSize(72, 72).setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => this._onHit(container));
    container.on('pointerover', () => {
      this.tweens.add({ targets: container, scaleX: 1.32, scaleY: 1.32, duration: 70, overwrite: true });
    });

    // Auto-expire → lose a life
    const expireEvt = this.time.delayedCall(TARGET_LIFETIME, () => {
      if (!this.gameOver && this.targets.includes(container)) {
        this._onMiss(container);
      }
    });
    (container as any)._expireEvt = expireEvt;

    this.targets.push(container);
  }

  // ── Hit ─────────────────────────────────────────────────────────────────────
  private _onHit(container: Phaser.GameObjects.Container) {
    if (this.gameOver) return;
    if (!this.targets.includes(container)) return;

    this._removeTarget(container, true);
    this.points++;

    const { width } = this.cameras.main;
    this.scoreText.setText(`КАДРЫ: ${this.points} / ${this.targetScore}`);
    this._redrawBars(width);

    // Flash
    const flash = this.add.circle(container.x, container.y, 18, 0xffd166, 0.6).setDepth(10);
    this.tweens.add({
      targets: flash, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 350,
      ease: 'Cubic.easeOut', onComplete: () => flash.destroy(),
    });

    // +1
    const plusOne = this.add.text(
      container.x + Phaser.Math.Between(-14, 14), container.y - 6, '+1', {
        font: 'bold 16px Arial', color: '#ffd166',
      }
    ).setOrigin(0.5).setDepth(11);
    this.tweens.add({
      targets: plusOne, y: plusOne.y - 42, alpha: 0, duration: 640,
      ease: 'Cubic.easeOut', onComplete: () => plusOne.destroy(),
    });

    // Sparks
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const dist  = Phaser.Math.Between(22, 36);
      const spark = this.add.circle(container.x, container.y, 3, 0xffd166, 0.9).setDepth(10);
      this.tweens.add({
        targets: spark,
        x: container.x + Math.cos(angle) * dist,
        y: container.y + Math.sin(angle) * dist,
        alpha: 0, scaleX: 0.3, scaleY: 0.3, duration: 340,
        ease: 'Cubic.easeOut', onComplete: () => spark.destroy(),
      });
    }

    if (this.points >= this.targetScore) {
      this.time.delayedCall(300, () => this._endGame(false));
    }
  }

  // ── Miss ─────────────────────────────────────────────────────────────────────
  private _onMiss(container: Phaser.GameObjects.Container) {
    this._removeTarget(container, false);

    this.livesLeft = Math.max(0, this.livesLeft - 1);
    this._redrawLives();

    // Shake + live-lost flash
    this.cameras.main.shake(120, 0.006);
    const { width, height } = this.cameras.main;
    const missFlash = this.add.rectangle(0, 0, width, height, 0xff1133, 0.12)
      .setOrigin(0).setDepth(15);
    this.tweens.add({
      targets: missFlash, alpha: 0, duration: 320,
      onComplete: () => missFlash.destroy(),
    });

    // «-1 ДУБЛЬ» label near the dot row
    const lostTxt = this.add.text(width / 2, 114, `−1 ДУБЛЬ`, {
      font: 'bold 13px Arial', color: '#ff3355',
    }).setOrigin(0.5).setDepth(16);
    this.tweens.add({
      targets: lostTxt, y: lostTxt.y - 22, alpha: 0, duration: 700,
      ease: 'Cubic.easeOut', onComplete: () => lostTxt.destroy(),
    });

    if (this.livesLeft <= 0) {
      this.time.delayedCall(200, () => this._endGame(true));
    }
  }

  // ── Remove target ────────────────────────────────────────────────────────────
  private _removeTarget(container: Phaser.GameObjects.Container, wasHit: boolean) {
    const idx = this.targets.indexOf(container);
    if (idx === -1) return;
    this.targets.splice(idx, 1);

    const expEvt = (container as any)._expireEvt as Phaser.Time.TimerEvent;
    if (expEvt) expEvt.remove(false);

    if (wasHit) {
      this.tweens.add({
        targets: container, scaleX: 0, scaleY: 0, alpha: 0, duration: 170,
        ease: 'Back.easeIn', onComplete: () => container.destroy(),
      });
    } else {
      this.tweens.add({
        targets: container, alpha: 0, scaleX: 0.5, scaleY: 0.5, duration: 220,
        onComplete: () => container.destroy(),
      });
    }
  }

  // ── Tick ─────────────────────────────────────────────────────────────────────
  private _tick() {
    if (this.gameOver) return;
    this.timeLeft -= 50;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.countdownEvent.remove();
      this._endGame(false);
      return;
    }
    this.timerText.setText((this.timeLeft / 1000).toFixed(1));
    this._redrawBars(this.cameras.main.width);
  }

  // ── End game ─────────────────────────────────────────────────────────────────
  private _endGame(failed: boolean) {
    if (this.gameOver) return;
    this.gameOver = true;
    this.countdownEvent?.remove();
    [...this.targets].forEach(t => this._removeTarget(t, false));

    if (failed) {
      // Small dramatic pause before result screen
      this.time.delayedCall(400, () => this._showResultScreen(true));
      return;
    }

    let bonus: number;
    let grade: ClipMinigameResult['grade'];

    if (this.points >= this.targetScore)                          { bonus = 1.50; grade = 'gold';   }
    else if (this.points >= Math.round(this.targetScore * 0.67))  { bonus = 1.25; grade = 'silver'; }
    else if (this.points >= Math.round(this.targetScore * 0.40))  { bonus = 1.10; grade = 'bronze'; }
    else                                                           { bonus = 1.00; grade = 'miss';   }

    this.time.delayedCall(300, () => this._showResultScreen(false, grade, bonus));
  }

  // ── Result screen ─────────────────────────────────────────────────────────────
  private _showResultScreen(
    failed: boolean,
    grade: ClipMinigameResult['grade'] = 'miss',
    bonus = 1.0
  ) {
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.88)
      .setOrigin(0).setDepth(20);

    if (failed) {
      // ── ПРОВАЛ ──────────────────────────────────────────────────────────────
      const gRed = this.add.graphics().setDepth(21);
      gRed.fillStyle(0xff1122, 0.07);
      gRed.fillCircle(cx, cy, 150);

      this.add.text(cx, cy - 86, '🎬', { font: '46px Arial' })
        .setOrigin(0.5).setAlpha(0.55).setDepth(21);

      this.add.text(cx, cy - 30, 'КЛИП СОРВАЛСЯ', {
        font: 'bold 30px Arial', color: '#ff3355', letterSpacing: 2,
      }).setOrigin(0.5).setDepth(21);

      this.add.text(cx, cy + 14, 'Слишком много пропущенных кадров,\nсъёмочная группа разошлась.', {
        font: '14px Arial', color: '#884455', align: 'center', wordWrap: { width: width * 0.72 },
      }).setOrigin(0.5).setDepth(21);

      this.add.text(cx, cy + 62, 'Деньги потрачены. Попробуй другой трек.', {
        font: '12px Arial', color: '#553344',
      }).setOrigin(0.5).setDepth(21);

      const btn = this.add.text(cx, cy + 120, '[ ЗАКРЫТЬ ]', {
        font: 'bold 15px Arial', color: '#ff3355',
        backgroundColor: '#1a0008', padding: { x: 22, y: 10 },
      }).setOrigin(0.5).setDepth(22).setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => btn.setStyle({ color: '#ff7788', backgroundColor: '#280010' }));
      btn.on('pointerout',  () => btn.setStyle({ color: '#ff3355', backgroundColor: '#1a0008' }));
      btn.on('pointerdown', () => {
        this.scene.stop();
        this.onComplete({ score: this.points, bonus: 1.0, grade: 'miss', failed: true });
      });
      return;
    }

    // ── УСПЕХ ─────────────────────────────────────────────────────────────────
    const META: Record<ClipMinigameResult['grade'], { title: string; sub: string; bonusDesc: string; color: string }> = {
      gold:   { title: I18n.t('КЛИП СНЯТ ИДЕАЛЬНО'),  sub: 'Все моменты пойманы!',            bonusDesc: '×1.50 к роялти', color: '#ffd166' },
      silver: { title: I18n.t('ХОРОШИЙ КЛИП'),         sub: 'Большинство кадров схвачено.',    bonusDesc: '×1.25 к роялти', color: '#88ccff' },
      bronze: { title: I18n.t('СОЙДЁТ'),               sub: 'Часть кадров упущена.',           bonusDesc: '×1.10 к роялти', color: '#cc9944' },
      miss:   { title: I18n.t('СЛАБЫЙ КЛИП'),          sub: 'Слишком много промахов.',         bonusDesc: 'Без бонуса',     color: '#ff5566' },
    };
    const m = META[grade];

    this.add.rectangle(cx, cy - 148, width * 0.65, 1, 0xffd166, 0.2).setDepth(21);

    this.add.text(cx, cy - 128, m.title, {
      font: 'bold 22px Arial', color: m.color, align: 'center', wordWrap: { width: width - 44 },
    }).setOrigin(0.5).setDepth(21);

    this.add.text(cx, cy - 100, m.sub, {
      font: '13px Arial', color: '#88889a', align: 'center',
    }).setOrigin(0.5).setDepth(21);

    this.add.text(cx, cy - 24, String(this.points), {
      font: 'bold 68px Arial', color: m.color,
    }).setOrigin(0.5).setDepth(21);

    this.add.text(cx, cy + 50, `из ${this.targetScore} кадров  ·  ${MAX_LIVES - this.livesLeft}/${MAX_LIVES} дублей провалено`, {
      font: '13px Arial', color: '#55556a',
    }).setOrigin(0.5).setDepth(21);

    // Bonus badge
    this.add.graphics().setDepth(21)
      .fillStyle(0x1a1500).fillRoundedRect(cx - 95, cy + 74, 190, 30, 8);
    this.add.text(cx, cy + 89, m.bonusDesc, {
      font: 'bold 14px Arial', color: m.color,
    }).setOrigin(0.5).setDepth(22);

    this.add.rectangle(cx, cy + 114, width * 0.65, 1, 0xffd166, 0.14).setDepth(21);

    const btn = this.add.text(cx, cy + 146, '[ ЗАВЕРШИТЬ СЪЁМКУ ]', {
      font: 'bold 15px Arial', color: '#ffd166',
      backgroundColor: '#130f00', padding: { x: 22, y: 10 },
    }).setOrigin(0.5).setDepth(22).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#fff', backgroundColor: '#251e00' }));
    btn.on('pointerout',  () => btn.setStyle({ color: '#ffd166', backgroundColor: '#130f00' }));
    btn.on('pointerdown', () => {
      this.scene.stop();
      this.onComplete({ score: this.points, bonus, grade, failed: false });
    });
  }
}

import Phaser from 'phaser';
import { I18n } from '../i18n/I18n';

type TourQuizConfig = {
  minOperand: number;
  maxOperand: number;
  minQuestions: number;
  maxQuestions: number;
  startReward: number;
};

type TourQuizQuestion = {
  a: number;
  b: number;
  correct: number;
  options: [number, number];
  correctIndex: 0 | 1;
};

type TourQuizResult = {
  totalQuestions: number;
  correctAnswers: number;
  earnedMoney: number;
  verdict: 'слабый тур' | 'нормальный тур' | 'хороший тур' | 'отличный тур';
};

const DEFAULT_CONFIG: TourQuizConfig = {
  minOperand: 1,
  maxOperand: 10,
  minQuestions: 10,
  maxQuestions: 15,
  startReward: 60,
};

export default class TourRussiaQuizGame extends Phaser.Scene {
  private cfg: TourQuizConfig = DEFAULT_CONFIG;
  private onComplete!: (result: TourQuizResult) => void;

  private totalQuestions = 12;
  private currentIndex = 0;
  private correctAnswers = 0;
  private earnedMoney = 0;
  private inputLocked = false;

  private currentQuestion!: TourQuizQuestion;

  private progressText!: Phaser.GameObjects.Text;
  private earnedText!: Phaser.GameObjects.Text;
  private expressionText!: Phaser.GameObjects.Text;

  private optionBg: Phaser.GameObjects.Graphics[] = [];
  private optionHit: Phaser.GameObjects.Rectangle[] = [];
  private optionText: Phaser.GameObjects.Text[] = [];
  private optionY: [number, number] = [364, 462];
  private optionH = 84;

  constructor() {
    super('TourRussiaQuizGame');
  }

  init(data: {
    config?: Partial<TourQuizConfig>;
    onComplete: (result: TourQuizResult) => void;
  }) {
    this.cfg = { ...DEFAULT_CONFIG, ...(data.config ?? {}) };
    this.onComplete = data.onComplete;

    this.totalQuestions = Phaser.Math.Between(this.cfg.minQuestions, this.cfg.maxQuestions);
    this.currentIndex = 0;
    this.correctAnswers = 0;
    this.earnedMoney = 0;
    this.inputLocked = false;
  }

  create() {
    const { width, height } = this.cameras.main;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x091021, 0x10152a, 0x090b14, 1);
    bg.fillRect(0, 0, width, height);

    const glow = this.add.graphics();
    glow.fillStyle(0x22d3ee, 0.08);
    glow.fillCircle(width * 0.18, height * 0.28, 140);
    glow.fillStyle(0xa855f7, 0.07);
    glow.fillCircle(width * 0.82, height * 0.72, 170);

    this.add.rectangle(width / 2, 0, width, 3, 0x38bdf8, 0.95).setOrigin(0.5, 0);

    this.add.text(width / 2, 34, I18n.t(I18n.t('ТУР ПО РОССИИ')), {
      font: 'bold 22px Arial',
      color: '#eaf2ff',
      letterSpacing: 3,
    }).setOrigin(0.5);

    this.add.text(width / 2, 58, 'Быстрый туровой челлендж', {
      font: '12px Arial',
      color: '#8ea4c8',
    }).setOrigin(0.5);

    const topCard = this.add.graphics();
    topCard.fillStyle(0x111b30, 0.9);
    topCard.fillRoundedRect(16, 78, width - 32, 72, 12);
    topCard.lineStyle(1, 0x2f4d7d, 0.7);
    topCard.strokeRoundedRect(16, 78, width - 32, 72, 12);

    this.progressText = this.add.text(28, 96, '', {
      font: 'bold 16px Arial',
      color: '#dbeafe',
    });

    this.earnedText = this.add.text(width - 28, 96, '', {
      font: 'bold 16px Arial',
      color: '#5eead4',
      align: 'right',
    }).setOrigin(1, 0);

    const qCardY = 170;
    const qCardH = Math.max(120, Math.round(height * 0.24));
    const exprFontSize = height < 640 ? 40 : 54;
    const qCard = this.add.graphics();
    qCard.fillStyle(0x0f1729, 0.95);
    qCard.fillRoundedRect(16, qCardY, width - 32, qCardH, 16);
    qCard.lineStyle(1.5, 0x60a5fa, 0.68);
    qCard.strokeRoundedRect(16, qCardY, width - 32, qCardH, 16);

    this.add.text(width / 2, qCardY + 28, 'РЕШИ ПРИМЕР', {
      font: 'bold 12px Arial',
      color: '#8ea4c8',
      letterSpacing: 2,
    }).setOrigin(0.5);

    this.expressionText = this.add.text(width / 2, qCardY + Math.round(qCardH * 0.56), '', {
      font: `bold ${exprFontSize}px Arial`,
      color: '#f8fafc',
    }).setOrigin(0.5);

    // Answer buttons — positioned relative to screen height for safe zone compliance
    const btnH = Math.max(52, Math.round(height * 0.1));
    const btn0Y = qCardY + qCardH + 16;
    const btn1Y = btn0Y + btnH + 12;

    const makeAnswerButton = (idx: 0 | 1, y: number) => {
      const x = 16;
      const w = width - 32;
      const h = btnH;

      const g = this.add.graphics();
      g.fillStyle(0x121d33, 0.96);
      g.fillRoundedRect(x, y, w, h, 14);
      g.lineStyle(1.2, 0x334e7f, 0.8);
      g.strokeRoundedRect(x, y, w, h, 14);

      const answerFontSize = h < 68 ? 26 : 34;
      const txt = this.add.text(width / 2, y + h / 2, '', {
        font: `bold ${answerFontSize}px Arial`,
        color: '#ecfeff',
      }).setOrigin(0.5);

      const hit = this.add.rectangle(width / 2, y + btnH / 2, w, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      hit.on('pointerdown', () => this.submitAnswer(idx));
      hit.on('pointerover', () => {
        if (this.inputLocked) return;
        this.drawOption(idx, 0x163056, 0x60a5fa);
      });
      hit.on('pointerout', () => {
        if (this.inputLocked) return;
        this.drawOption(idx, 0x121d33, 0x334e7f);
      });

      this.optionBg[idx] = g;
      this.optionHit[idx] = hit;
      this.optionText[idx] = txt;
    };

    makeAnswerButton(0, btn0Y);
    makeAnswerButton(1, btn1Y);
    this.optionY = [btn0Y, btn1Y];
    this.optionH = btnH;

    this.nextQuestion();
  }

  private nextQuestion() {
    if (this.currentIndex >= this.totalQuestions) {
      this.showResult();
      return;
    }

    this.inputLocked = false;
    this.currentQuestion = this.generateQuestion();

    this.progressText.setText(`Вопрос ${this.currentIndex + 1} / ${this.totalQuestions}`);
    this.earnedText.setText(`$${this.earnedMoney}`);
    this.expressionText.setText(`${this.currentQuestion.a} + ${this.currentQuestion.b}`);

    for (let i = 0; i < 2; i++) {
      this.optionText[i].setText(String(this.currentQuestion.options[i]));
      this.drawOption(i as 0 | 1, 0x121d33, 0x334e7f);
    }
  }

  private generateQuestion(): TourQuizQuestion {
    const a = Phaser.Math.Between(this.cfg.minOperand, this.cfg.maxOperand);
    const b = Phaser.Math.Between(this.cfg.minOperand, this.cfg.maxOperand);
    const correct = a + b;

    let wrong = correct;
    while (wrong === correct) {
      const delta = Phaser.Math.Between(-6, 6);
      wrong = Phaser.Math.Clamp(correct + delta, this.cfg.minOperand + this.cfg.minOperand, this.cfg.maxOperand + this.cfg.maxOperand + 6);
      if (wrong === correct) {
        wrong = Phaser.Math.Between(this.cfg.minOperand + this.cfg.minOperand, this.cfg.maxOperand + this.cfg.maxOperand);
      }
    }

    const correctFirst = Math.random() < 0.5;
    const options: [number, number] = correctFirst ? [correct, wrong] : [wrong, correct];

    return {
      a,
      b,
      correct,
      options,
      correctIndex: (correctFirst ? 0 : 1) as 0 | 1,
    };
  }

  private submitAnswer(index: 0 | 1) {
    if (this.inputLocked) return;
    this.inputLocked = true;

    const isCorrect = index === this.currentQuestion.correctIndex;
    if (isCorrect) {
      this.correctAnswers += 1;
      const gain = this.calcGain();
      this.earnedMoney += gain;
      this.earnedText.setText(`$${this.earnedMoney}`);
    }

    this.drawOption(this.currentQuestion.correctIndex, 0x14532d, 0x22c55e);
    if (!isCorrect) {
      this.drawOption(index, 0x5b1223, 0xf43f5e);
    }

    this.currentIndex += 1;

    this.time.delayedCall(140, () => {
      this.nextQuestion();
    });
  }

  private calcGain(): number {
    if (this.earnedMoney <= 0) {
      return this.cfg.startReward;
    }
    return Math.max(1, Math.round(this.earnedMoney / 2));
  }

  private drawOption(index: 0 | 1, fill: number, stroke: number) {
    const { width } = this.cameras.main;
    const x = 16;
    const y = this.optionY[index];
    const w = width - 32;
    const h = this.optionH;

    const g = this.optionBg[index];
    g.clear();
    g.fillStyle(fill, 0.96);
    g.fillRoundedRect(x, y, w, h, 14);
    g.lineStyle(1.4, stroke, 0.9);
    g.strokeRoundedRect(x, y, w, h, 14);
  }

  private showResult() {
    const { width, height } = this.cameras.main;

    const accuracy = this.totalQuestions > 0 ? this.correctAnswers / this.totalQuestions : 0;
    const verdict = this.resolveVerdict(accuracy);

    this.add.rectangle(0, 0, width, height, 0x030712, 0.92).setOrigin(0).setDepth(20);

    const card = this.add.graphics().setDepth(21);
    card.fillStyle(0x101a2f, 0.96);
    card.fillRoundedRect(20, height / 2 - 188, width - 40, 330, 18);
    card.lineStyle(1.5, 0x38bdf8, 0.78);
    card.strokeRoundedRect(20, height / 2 - 188, width - 40, 330, 18);

    this.add.text(width / 2, height / 2 - 148, 'ИТОГ ТУРА', {
      font: 'bold 24px Arial',
      color: '#eaf2ff',
      letterSpacing: 2,
    }).setOrigin(0.5).setDepth(22);

    this.add.text(width / 2, height / 2 - 92, `Вопросов: ${this.totalQuestions}`, {
      font: '15px Arial', color: '#bfdbfe',
    }).setOrigin(0.5).setDepth(22);

    this.add.text(width / 2, height / 2 - 60, `Верных: ${this.correctAnswers}`, {
      font: '15px Arial', color: '#bfdbfe',
    }).setOrigin(0.5).setDepth(22);

    this.add.text(width / 2, height / 2 - 6, `+$${this.earnedMoney}`, {
      font: 'bold 44px Arial', color: '#5eead4',
    }).setOrigin(0.5).setDepth(22);

    this.add.text(width / 2, height / 2 + 56, verdict.toUpperCase(), {
      font: 'bold 20px Arial', color: '#facc15',
    }).setOrigin(0.5).setDepth(22);

    const btnW = 206;
    const btnH = 52;
    const btnX = width / 2 - btnW / 2;
    const btnY = height / 2 + 92;

    const btnBg = this.add.graphics().setDepth(22);
    const drawBtn = (hover = false) => {
      btnBg.clear();
      btnBg.fillStyle(hover ? 0xfde68a : 0xfacc15, 0.98);
      btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 12);
    };
    drawBtn(false);

    this.add.text(width / 2, btnY + btnH / 2, 'ЗАБРАТЬ НАГРАДУ', {
      font: 'bold 16px Arial', color: '#161616',
    }).setOrigin(0.5).setDepth(23);

    const hit = this.add.rectangle(width / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
      .setInteractive({ useHandCursor: true })
      .setDepth(24);

    hit.on('pointerover', () => drawBtn(true));
    hit.on('pointerout', () => drawBtn(false));
    hit.on('pointerdown', () => {
      const result: TourQuizResult = {
        totalQuestions: this.totalQuestions,
        correctAnswers: this.correctAnswers,
        earnedMoney: this.earnedMoney,
        verdict,
      };

      this.scene.stop();
      this.onComplete(result);
    });
  }

  private resolveVerdict(accuracy: number): TourQuizResult['verdict'] {
    if (accuracy < 0.35) return 'слабый тур';
    if (accuracy < 0.65) return 'нормальный тур';
    if (accuracy < 0.9) return 'хороший тур';
    return 'отличный тур';
  }
}

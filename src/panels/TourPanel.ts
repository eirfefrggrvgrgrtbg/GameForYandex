import BasePanel from './BasePanel';
import { GameStateManager } from '../core/GameStateManager';

type TourQuizResult = {
  totalQuestions: number;
  correctAnswers: number;
  earnedMoney: number;
  verdict: 'слабый тур' | 'нормальный тур' | 'хороший тур' | 'отличный тур';
};

export default class TourPanel extends BasePanel {
  private lastResult: TourQuizResult | null = null;

  constructor() {
    super('TourPanel', 'Туры');
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();
    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const panelX = 18;
    const panelW = width - panelX * 2;

    const noticeBg = this.add.graphics();
    noticeBg.fillStyle(0x11192b, 0.9);
    noticeBg.fillRoundedRect(panelX, 86, panelW, 86, 14);
    noticeBg.lineStyle(1, 0x31456d, 0.7);
    noticeBg.strokeRoundedRect(panelX, 86, panelW, 86, 14);

    this.add.text(width / 2, 112,
      'В будущих обновлениях игры здесь появится полноценный менеджер решений.\nА пока - нам лень.', {
        font: '12px Arial',
        color: '#8ea4c8',
        align: 'center',
        wordWrap: { width: panelW - 28 },
      }
    ).setOrigin(0.5);

    const cardY = 220;
    const cardH = 150;
    const tourCard = this.add.graphics();
    tourCard.fillStyle(0x0f1729, 0.95);
    tourCard.fillRoundedRect(panelX, cardY, panelW, cardH, 18);
    tourCard.lineStyle(1.5, 0x60a5fa, 0.75);
    tourCard.strokeRoundedRect(panelX, cardY, panelW, cardH, 18);
    tourCard.fillStyle(0x7c3aed, 0.3);
    tourCard.fillRoundedRect(panelX + 12, cardY + 12, 6, cardH - 24, 3);

    this.add.text(panelX + 28, cardY + 20, 'ТУР ПО РОССИИ', {
      font: 'bold 26px Arial', color: '#eaf2ff',
    });
    this.add.text(panelX + 28, cardY + 60, 'Быстрый челлендж: решай простые примеры\nи поднимай деньги с ответов.', {
      font: '13px Arial', color: '#90a3c9',
      wordWrap: { width: panelW - 180 },
    });

    const btnW = 180;
    const btnH = 48;
    const btnX = width - panelX - btnW - 16;
    const btnY = cardY + cardH - btnH - 16;
    const btnBg = this.add.graphics();

    const drawBtn = (hover = false) => {
      btnBg.clear();
      btnBg.fillStyle(hover ? 0xfde68a : 0xfacc15, 0.98);
      btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 12);
    };
    drawBtn(false);

    const btnHit = this.add.rectangle(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.add.text(btnX + btnW / 2, btnY + btnH / 2, 'НАЧАТЬ ТУР', {
      font: 'bold 15px Arial', color: '#151515',
    }).setOrigin(0.5);

    btnHit.on('pointerover', () => drawBtn(true));
    btnHit.on('pointerout', () => drawBtn(false));
    btnHit.on('pointerdown', () => this.launchTourRussiaQuiz());

    if (!this.lastResult) return;

    const summaryY = cardY + cardH + 26;
    const summaryH = 132;
    const summaryBg = this.add.graphics();
    summaryBg.fillStyle(0x111b30, 0.88);
    summaryBg.fillRoundedRect(panelX, summaryY, panelW, summaryH, 14);
    summaryBg.lineStyle(1, 0x2f4d7d, 0.7);
    summaryBg.strokeRoundedRect(panelX, summaryY, panelW, summaryH, 14);

    this.add.text(panelX + 14, summaryY + 12, 'ПОСЛЕДНИЙ ТУР', {
      font: 'bold 12px Arial', color: '#8ea4c8',
    });
    this.add.text(panelX + 14, summaryY + 38,
      `Вопросы: ${this.lastResult.totalQuestions}   ·   Верных: ${this.lastResult.correctAnswers}`, {
        font: '14px Arial', color: '#d8e7ff',
      }
    );
    this.add.text(panelX + 14, summaryY + 66, `Заработано: +$${this.lastResult.earnedMoney}`, {
      font: 'bold 20px Arial', color: '#5eead4',
    });
    this.add.text(panelX + 14, summaryY + 96, `Итог: ${this.lastResult.verdict.toUpperCase()}`, {
      font: 'bold 13px Arial', color: '#facc15',
    });

    const footer = this.add.text(width / 2, height - 126, 'MVP-режим. Позже добавим вариативные решения и события тура.', {
      font: '11px Arial', color: '#5f7198',
    }).setOrigin(0.5);
    footer.setAlpha(0.9);
  }

  private launchTourRussiaQuiz() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const startReward = Math.max(60, Math.round(state.stage * 40 + state.popularity * 5));

    this.scene.pause();
    this.scene.launch('TourRussiaQuizGame', {
      config: {
        minOperand: 1,
        maxOperand: 10,
        minQuestions: 10,
        maxQuestions: 15,
        startReward,
      },
      onComplete: (result: TourQuizResult) => {
        this.scene.resume();

        if (result.earnedMoney > 0) {
          gsm.applyActionEffects(0, { money: result.earnedMoney }, { consumePhase: false });
        }
        gsm.incrementTours();

        this.lastResult = result;
        this.children.removeAll();
        super.create();
        this.buildUI();
      },
    });
  }
}

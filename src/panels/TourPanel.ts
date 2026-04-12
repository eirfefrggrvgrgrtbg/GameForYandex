import BasePanel from './BasePanel';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';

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
    const isMobile = RS.isMobile(width);
    const safeBottom = Math.max(54, Math.round(height * 0.075));

    const panelX = 18;
    const panelW = width - panelX * 2;

    // Notice banner — height-relative
    const noticeY  = Math.round(height * 0.1);
    const noticeH  = Math.round(height * 0.1);
    const noticeBg = this.add.graphics();
    noticeBg.fillStyle(0x11192b, 0.9);
    noticeBg.fillRoundedRect(panelX, noticeY, panelW, noticeH, 14);
    noticeBg.lineStyle(1, 0x31456d, 0.7);
    noticeBg.strokeRoundedRect(panelX, noticeY, panelW, noticeH, 14);

    this.add.text(width / 2, noticeY + noticeH / 2,
      'В будущих обновлениях игры здесь появится полноценный менеджер решений.\nА пока - нам лень.', {
        font: `${Phaser.Math.Clamp(Math.round(width * 0.028), 10, 13)}px Arial`,
        color: '#8ea4c8',
        align: 'center',
        wordWrap: { width: panelW - 28 },
      }
    ).setOrigin(0.5);

    // Tour card — dynamic sizing
    const cardY = noticeY + noticeH + Math.round(height * 0.025);
    const cardH = Phaser.Math.Clamp(Math.round(height * 0.2), 130, 180);
    const tourCard = this.add.graphics();
    tourCard.fillStyle(0x0f1729, 0.95);
    tourCard.fillRoundedRect(panelX, cardY, panelW, cardH, 18);
    tourCard.lineStyle(1.5, 0x60a5fa, 0.75);
    tourCard.strokeRoundedRect(panelX, cardY, panelW, cardH, 18);
    tourCard.fillStyle(0x7c3aed, 0.3);
    tourCard.fillRoundedRect(panelX + 12, cardY + 12, 6, cardH - 24, 3);

    const titleFs = Phaser.Math.Clamp(Math.round(width * 0.056), 18, 28);
    const descFs  = Phaser.Math.Clamp(Math.round(width * 0.03), 11, 14);

    this.add.text(panelX + 28, cardY + 18, 'ТУР ПО РОССИИ', {
      font: `bold ${titleFs}px Arial`, color: '#eaf2ff',
    });
    this.add.text(panelX + 28, cardY + 18 + titleFs + 8, 'Быстрый челлендж: решай простые примеры\nи поднимай деньги с ответов.', {
      font: `${descFs}px Arial`, color: '#90a3c9',
      wordWrap: { width: isMobile ? panelW - 60 : panelW - 180 },
    });

    const btnW = Phaser.Math.Clamp(Math.round(width * 0.44), 140, 190);
    const btnH = isMobile ? 42 : 48;
    const btnX = isMobile ? panelX + (panelW - btnW) / 2 : width - panelX - btnW - 16;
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
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.036), 13, 16)}px Arial`, color: '#151515',
    }).setOrigin(0.5);

    btnHit.on('pointerover', () => drawBtn(true));
    btnHit.on('pointerout', () => drawBtn(false));
    btnHit.on('pointerdown', () => this.launchTourRussiaQuiz());

    if (!this.lastResult) return;

    const summaryY = cardY + cardH + Math.round(height * 0.03);
    const summaryH = Phaser.Math.Clamp(Math.round(height * 0.18), 110, 150);
    const summaryBg = this.add.graphics();
    summaryBg.fillStyle(0x111b30, 0.88);
    summaryBg.fillRoundedRect(panelX, summaryY, panelW, summaryH, 14);
    summaryBg.lineStyle(1, 0x2f4d7d, 0.7);
    summaryBg.strokeRoundedRect(panelX, summaryY, panelW, summaryH, 14);

    const row1 = Math.round(summaryH * 0.16);
    const row2 = Math.round(summaryH * 0.38);
    const row3 = Math.round(summaryH * 0.56);
    const row4 = Math.round(summaryH * 0.78);

    this.add.text(panelX + 14, summaryY + row1, 'ПОСЛЕДНИЙ ТУР', {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.026), 10, 13)}px Arial`, color: '#8ea4c8',
    });
    this.add.text(panelX + 14, summaryY + row2,
      `Вопросы: ${this.lastResult.totalQuestions}   ·   Верных: ${this.lastResult.correctAnswers}`, {
        font: `${Phaser.Math.Clamp(Math.round(width * 0.032), 12, 15)}px Arial`, color: '#d8e7ff',
      }
    );
    this.add.text(panelX + 14, summaryY + row3, `Заработано: +$${this.lastResult.earnedMoney}`, {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.044), 16, 22)}px Arial`, color: '#5eead4',
    });
    this.add.text(panelX + 14, summaryY + row4, `Итог: ${this.lastResult.verdict.toUpperCase()}`, {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.028), 11, 14)}px Arial`, color: '#facc15',
    });

    this.add.text(width / 2, height - safeBottom - 5, 'MVP-режим. Позже добавим вариативные решения и события тура.', {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.024), 10, 12)}px Arial`, color: '#5f7198',
    }).setOrigin(0.5, 1).setAlpha(0.9);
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

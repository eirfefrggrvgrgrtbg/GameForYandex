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
  private lastResultAdClaimed = false;
  private scrollContainer!: Phaser.GameObjects.Container;
  private contentHeight: number = 0;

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
    
    // Safe area calculation (vh / vw equivalents)
    const topSafeY = RS.panelHeaderY(height) + height * 0.05;
    const bottomSafeY = RS.closeBtnY(height) - height * 0.02;
    const _availableHeight = bottomSafeY - topSafeY;

    // Header logic (Верхний блок)
    const _headerTitle = this.add.text(width / 2, topSafeY, 'ВЫБОР ТУРА', {
      fontFamily: 'Arial',
      fontSize: `${RS.titleFs(width)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      letterSpacing: 2
    }).setOrigin(0.5);

    const _subText = this.add.text(width / 2, topSafeY + height * 0.04, 'Зарабатывай деньги и репутацию', {
      fontFamily: 'Arial',
      fontSize: `${RS.captionFs(width)}px`,
      color: '#7a85ad',
    }).setOrigin(0.5);

    const listStartY = topSafeY + height * 0.08;
    const listHeight = bottomSafeY - listStartY;

    this.scrollContainer = this.add.container(0, listStartY);
    this.contentHeight = 0;

    // Mock data for tours
    const tours = [
      { id: 'russia', name: 'ТУР ПО РОССИИ', desc: 'Быстрый челлендж: решай простые примеры\nи поднимай деньги с ответов.', isAvailable: true }
    ];

    // Grid / List responsive logic (1-2 columns)
    const isTablet = width >= 600;
    const columns = isTablet ? 2 : 1;
    const gap = width * 0.04;
    const sidePad = RS.sidePad(width);
    const availableWidth = width - sidePad * 2;
    const cardW = (availableWidth - gap * (columns - 1)) / columns;
    const cardH = Math.max(height * 0.22, 140); 
    
    let currentY = 0;
    let currentRow = 0;
    let currentCol = 0;

    // If there is a last result, show it at the top as a summary item
    if (this.lastResult) {
      const summaryH = Math.max(height * 0.16, 120);
      const summaryBg = this.add.graphics();
      summaryBg.fillStyle(0x111b30, 0.88);
      summaryBg.fillRoundedRect(sidePad, currentY, availableWidth, summaryH, 14);
      summaryBg.lineStyle(1, 0x2f4d7d, 0.7);
      summaryBg.strokeRoundedRect(sidePad, currentY, availableWidth, summaryH, 14);

      const r1 = summaryH * 0.2;
      const r2 = summaryH * 0.45;
      const r3 = summaryH * 0.75;
      
      const sumText1 = this.add.text(sidePad + 16, currentY + r1, `Вопросы: ${this.lastResult.totalQuestions} · Верных: ${this.lastResult.correctAnswers}`, { font: `${RS.bodyFs(width)}px Arial`, color: '#d8e7ff' }).setOrigin(0, 0.5);
      const sumText2 = this.add.text(sidePad + 16, currentY + r2, `Заработано: +$${this.lastResult.earnedMoney}`, { font: `bold ${RS.titleFs(width)}px Arial`, color: '#5eead4' }).setOrigin(0, 0.5);
      const sumText3 = this.add.text(sidePad + 16, currentY + r3, `Итог: ${this.lastResult.verdict.toUpperCase()}`, { font: `bold ${RS.captionFs(width)}px Arial`, color: '#facc15' }).setOrigin(0, 0.5);
      
      this.scrollContainer.add([summaryBg, sumText1, sumText2, sumText3]);
      
      if (!this.lastResultAdClaimed && this.lastResult.earnedMoney > 0) {
        const adBtn = this.add.text(sidePad + availableWidth - 16, currentY + summaryH / 2, '🎥 УДВОИТЬ', {
          font: 'bold 12px Arial', color: '#ffffff', backgroundColor: '#f59e0b',
          padding: { x: 12, y: 8 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
        
        const adBtnDesc = this.add.text(sidePad + availableWidth - 16, currentY + summaryH / 2 + 20, '(реклама)', {
          font: '10px Arial', color: '#a0aec0',
        }).setOrigin(1, 0.5);

        let adLocked = false;
        adBtn.on('pointerdown', () => {
          if (adLocked) return;
          adLocked = true;
          import('../core/YandexAds').then(({ YandexAds }) => {
            YandexAds.showRewarded(() => {
              this.lastResultAdClaimed = true;
              const gsm = GameStateManager.getInstance();
              gsm.applyActionEffects(0, { money: this.lastResult!.earnedMoney }, { consumePhase: false });
              
              adBtn.setText('ПОЛУЧЕНО');
              adBtn.setBackgroundColor('#10b981');
              adBtn.disableInteractive();
              adBtnDesc.destroy();
              
              // update sumText2 to reflect new earnings
              sumText2.setText(`Заработано: +$${this.lastResult!.earnedMoney * 2} (x2)`);
            }, () => {
              adLocked = false;
            });
          });
        });
        this.scrollContainer.add([adBtn, adBtnDesc]);
      }
      
      currentY += summaryH + gap;
    }

    tours.forEach((tour, _index) => {
      const x = sidePad + currentCol * (cardW + gap);
      const y = currentY;

      const card = this.add.graphics();
      card.fillStyle(0x0f1729, 0.95);
      card.fillRoundedRect(x, y, cardW, cardH, 18);
      card.lineStyle(1.5, 0x60a5fa, 0.75);
      card.strokeRoundedRect(x, y, cardW, cardH, 18);
      card.fillStyle(0x7c3aed, 0.3);
      card.fillRoundedRect(x + width * 0.03, y + height * 0.02, 6, cardH - height * 0.04, 3);

      const titleX = x + width * 0.07;
      const titleY = y + height * 0.03;
      const title = this.add.text(titleX, titleY, tour.name, {
        font: `bold ${RS.headerFs(width)}px Arial`, color: '#eaf2ff',
        wordWrap: { width: cardW - width * 0.1 }
      });
      
      const desc = this.add.text(titleX, titleY + height * 0.04, tour.desc, {
        font: `${RS.captionFs(width)}px Arial`, color: '#90a3c9',
        wordWrap: { width: cardW - width * 0.1 }
      });

      const btnW = cardW * 0.5;
      const btnH = Math.max(height * 0.05, 42);
      const btnX = x + cardW - btnW - width * 0.03;
      const btnY = y + cardH - btnH - height * 0.02;
      
      const btnBg = this.add.graphics();
      const drawBtn = (hover = false) => {
        btnBg.clear();
        btnBg.fillStyle(hover ? 0xfde68a : 0xfacc15, 0.98);
        btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 12);
      };
      drawBtn(false);

      const btnHit = this.add.rectangle(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x0, 0)
        .setInteractive({ useHandCursor: true });
      const btnText = this.add.text(btnX + btnW / 2, btnY + btnH / 2, 'НАЧАТЬ', {
        font: `bold ${RS.buttonFs(width)}px Arial`, color: '#151515',
      }).setOrigin(0.5);

      btnHit.on('pointerover', () => drawBtn(true));
      btnHit.on('pointerout', () => drawBtn(false));
      btnHit.on('pointerdown', () => this.launchTourRussiaQuiz());

      this.scrollContainer.add([card, title, desc, btnBg, btnHit, btnText]);

      currentCol++;
      if (currentCol >= columns) {
        currentCol = 0;
        currentRow++;
        currentY += cardH + gap;
      }
    });

    if (currentCol > 0) {
      currentY += cardH + gap;
    }

    this.contentHeight = currentY;

    // Notice banner relative to available space dynamically
    const noticeH = height * 0.1;
    const noticeBg = this.add.graphics();
    noticeBg.fillStyle(0x11192b, 0.9);
    noticeBg.fillRoundedRect(sidePad, currentY, availableWidth, noticeH, 14);
    
    const noticeText = this.add.text(width / 2, currentY + noticeH / 2, 'MVP-режим. Позже добавим вариативные решения.', {
      font: `${RS.captionFs(width)}px Arial`, color: '#5f7198', align: 'center', wordWrap: { width: availableWidth - 28 }
    }).setOrigin(0.5);
    
    this.scrollContainer.add([noticeBg, noticeText]);
    this.contentHeight += noticeH + gap;

    // Setup mask for the scroll area
    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, listStartY, width, listHeight);
    this.scrollContainer.setMask(maskRect.createGeometryMask());

    // Setup drag scroll if content exceeds listHeight
    if (this.contentHeight > listHeight) {
      const scrollZone = this.add.zone(width / 2, listStartY + listHeight / 2, width, listHeight)
        .setInteractive();
        
      let dragStartY = 0;
      let containerStartY = 0;
      
      scrollZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        dragStartY = pointer.y;
        containerStartY = this.scrollContainer.y;
      });
      
      scrollZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        if (!pointer.isDown) return;
        let dy = pointer.y - dragStartY;
        let newY = containerStartY + dy;
        
        if (newY > listStartY) newY = listStartY;
        const minY = listStartY - (this.contentHeight - listHeight);
        if (newY < minY) newY = minY;
        
        this.scrollContainer.y = newY;
      });
    }
  }

  private launchTourRussiaQuiz() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const startReward = Math.max(60, Math.round(state.stage * 40 + state.popularity * 5));

    import('../core/YandexAds').then(({ YandexAds }) => {
      YandexAds.showInterstitial(() => {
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
            this.lastResultAdClaimed = false;
            this.children.removeAll();
            super.create();
            this.buildUI();
          },
        });
      });
    });
  }
}

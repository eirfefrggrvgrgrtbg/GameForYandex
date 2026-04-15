import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';

export default class GraduationPanel extends Phaser.Scene {
  private static readonly MONETIZATION_GOAL_FANS = 250;
  private isSuccess = false;
  private maxTextWidth = 760;
  private bodyText?: Phaser.GameObjects.Text;
  private hintText?: Phaser.GameObjects.Text;
  private actionBtn?: Phaser.GameObjects.Text;
  private goalNodes: Phaser.GameObjects.GameObject[] = [];
  private actionButtonY = 0;
  private actionButtonW = 260;
  private actionButtonH = 48;
  private goalY = 0;

  private fullText = '';
  private typedText = '';
  private isTyping = false;
  private typingEvent?: Phaser.Time.TimerEvent;

  constructor() {
    super('GraduationPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const sidePad = RS.sidePad(width);
    const safeTop = Math.max(22, Math.round(height * 0.035));
    const safeBottom = RS.bottomSafe(height) + 18;
    const isCompact = width < 560 || height < 700;
    const titleY = safeTop + (isCompact ? 22 : 32);
    const subtitleY = titleY + (isCompact ? 32 : 42);
    const dividerY = subtitleY + (isCompact ? 28 : 38);
    this.actionButtonH = isCompact ? 46 : 50;
    this.actionButtonW = Math.min(width - sidePad * 2, isCompact ? 300 : 360);
    this.actionButtonY = height - safeBottom - this.actionButtonH / 2;
    const cardTop = dividerY + (isCompact ? 18 : 28);
    const cardBottom = Math.max(cardTop + 240, this.actionButtonY - this.actionButtonH / 2 - (isCompact ? 16 : 28));
    const availableCardH = Math.max(240, cardBottom - cardTop);

    // Dark cinematic backdrop.
    this.add.rectangle(0, 0, width, height, 0x090a0f, 0.97).setOrigin(0).setInteractive();
    this.add.rectangle(width / 2, safeTop + 58, Math.min(width - sidePad * 2, 1360), 2, 0x3b4464, 0.8).setOrigin(0.5);

    this.isSuccess = state.fans >= GraduationPanel.MONETIZATION_GOAL_FANS;
    this.maxTextWidth = Math.min(width - sidePad * 2, 900);

    if (this.isSuccess) {
      // Envelope/paper styling for the successful Musicloud letter.
      const cardW = Math.min(width - sidePad * 2, 860);
      const cardH = Math.min(availableCardH, isCompact ? 390 : 460);
      const cardY = cardTop + cardH / 2;
      this.add.rectangle(width / 2 + 8, cardY + 10, cardW, cardH, 0x0a0a0d, 0.45).setOrigin(0.5);
      this.add.rectangle(width / 2, cardY, cardW, cardH, 0xf2ede2, 1).setOrigin(0.5).setStrokeStyle(2, 0xd3c7ad, 1);
      this.add.rectangle(width / 2, cardY - cardH / 2 + 26, cardW - 30, 2, 0xc7b790, 0.8).setOrigin(0.5);
      this.add.text(width / 2 - cardW / 2 + 26, cardY - cardH / 2 + 10, 'MUSICLOUD', {
        fontFamily: 'Georgia',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 11, 16)}px`,
        color: '#6c5a3e',
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);
      this.add.text(width / 2 + cardW / 2 - 26, cardY - cardH / 2 + 10, `День ${state.day}`, {
        fontFamily: 'Georgia',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.016), 10, 14)}px`,
        color: '#7a6f5a',
      }).setOrigin(1, 0.5);
      this.maxTextWidth = cardW - (isCompact ? 42 : 90);
    }

    this.add.text(width / 2, titleY, this.isSuccess ? 'ПИСЬМО ОТ MUSICLOUD' : 'ШКОЛА ОКОНЧЕНА', {
      fontFamily: this.isSuccess ? 'Georgia' : '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.036), 20, 34)}px`,
      color: this.isSuccess ? '#f4ddb2' : '#ffcc66',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: width - sidePad * 2, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.add.text(width / 2, subtitleY, this.isSuccess ? 'Официальное уведомление платформы' : 'Переходная фаза после школы', {
      fontFamily: this.isSuccess ? 'Georgia' : 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 12, 17)}px`,
      color: this.isSuccess ? '#b4aa93' : '#8a84a5',
      align: 'center',
      wordWrap: { width: width - sidePad * 2, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, dividerY, Math.min(width - sidePad * 3, 520), 2, this.isSuccess ? 0xc7b790 : 0xaa8844, 0.9).setOrigin(0.5);

    this.bodyText = this.add.text(width / 2, cardTop + (this.isSuccess ? 58 : 8), '', {
      fontFamily: this.isSuccess ? 'Georgia' : '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.023), isCompact ? 14 : 16, isCompact ? 18 : 22)}px`,
      color: this.isSuccess ? '#2c2a24' : '#d7d7ea',
      align: 'left',
      lineSpacing: isCompact ? 5 : 8,
      wordWrap: { width: this.maxTextWidth },
    }).setOrigin(0.5, 0);

    if (this.isSuccess) {
      this.fullText = [
        'Здравствуйте! Команда Musicloud проверила вашу статистику и динамику релизов.',
        `Вы достигли порога в ${GraduationPanel.MONETIZATION_GOAL_FANS} фанатов и показали стабильный рост.`,
        'С этого момента вам подключена базовая монетизация аккаунта.',
        'Продолжайте выпускать музыку: каждое прослушивание теперь работает на ваш доход.',
      ].join('\n\n');
    } else {
      this.fullText = [
        'С экзаменами покончено. Школа завершена.',
        'Теперь все зависит только от музыки и твоего темпа.',
        `Сначала наберите ${GraduationPanel.MONETIZATION_GOAL_FANS} фанатов, чтобы платформа подключила монетизацию.`,
      ].join('\n\n');
    }

    this.hintText = this.add.text(width / 2, this.actionButtonY, 'Нажми в любом месте, чтобы ускорить текст', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.016), 11, 14)}px`,
      color: '#8a84a5',
      align: 'center',
      wordWrap: { width: width - sidePad * 2, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.keyboard?.on('keydown-SPACE', this.onPointerDown, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.typingEvent?.remove(false);
      this.input.off('pointerdown', this.onPointerDown, this);
      this.input.keyboard?.off('keydown-SPACE', this.onPointerDown, this);
    });

    this.startTypewriter(gsm);

    this.add.text(width / 2, height - Math.max(16, Math.round(safeBottom * 0.36)), 'Переход к карьере', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.014), 10, 13)}px`,
      color: '#8a84a5',
      align: 'center',
      wordWrap: { width: width - sidePad * 2, useAdvancedWrap: true },
    }).setOrigin(0.5);
  }

  private startTypewriter(gsm: GameStateManager) {
    if (!this.bodyText) {
      return;
    }

    this.typedText = '';
    this.bodyText.setText('');
    this.isTyping = true;

    let index = 0;
    this.typingEvent?.remove(false);
    this.typingEvent = this.time.addEvent({
      delay: 22,
      loop: true,
      callback: () => {
        if (!this.bodyText) {
          return;
        }
        if (index >= this.fullText.length) {
          this.finishTyping(gsm);
          return;
        }

        this.typedText += this.fullText[index];
        index += 1;
        this.bodyText.setText(this.typedText);
      },
    });
  }

  private onPointerDown() {
    if (!this.isTyping) {
      return;
    }

    const gsm = GameStateManager.getInstance();
    this.finishTyping(gsm);
  }

  private finishTyping(gsm: GameStateManager) {
    if (!this.bodyText || !this.isTyping) {
      return;
    }

    this.typingEvent?.remove(false);
    this.typingEvent = undefined;
    this.isTyping = false;
    this.bodyText.setText(this.fullText);
    this.hintText?.setVisible(false);
    this.revealPostTextUi(gsm);
  }

  private revealPostTextUi(gsm: GameStateManager) {
    if (this.actionBtn) {
      return;
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const sidePad = RS.sidePad(width);

    if (!this.isSuccess) {
      const goalW = Math.min(width - sidePad * 2, 720);
      const goalY = Math.min(Math.round(height * 0.66), this.actionButtonY - this.actionButtonH - 50);
      const goalBg = this.add.rectangle(width / 2, goalY, goalW, 72, 0x232327, 0.95).setOrigin(0.5).setStrokeStyle(1, 0x55555f);
      const goalText = this.add.text(width / 2, goalY, `ЦЕЛЬ: Наберите ${GraduationPanel.MONETIZATION_GOAL_FANS} фанатов, чтобы Musicloud подключил монетизацию`, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.022), 12, 18)}px`,
        color: '#ffcc66',
        align: 'center',
        fontStyle: 'bold',
        wordWrap: { width: goalW - 24 },
      }).setOrigin(0.5);
      this.goalNodes.push(goalBg, goalText);
    }

    const label = this.isSuccess ? 'ОТКРЫТЬ КАРЬЕРУ' : 'ПОНЯТНО, ПРОДОЛЖАЮ';
    const bgColor = this.isSuccess ? '#6f5a3a' : '#8a5a00';
    this.actionBtn = this.add.text(width / 2, this.actionButtonY, label, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 13, 16)}px`,
      color: '#ffffff',
      backgroundColor: bgColor,
      fontStyle: 'bold',
      fixedWidth: this.actionButtonW,
      fixedHeight: this.actionButtonH,
      align: 'center',
      padding: { x: 12, y: Math.max(10, Math.round((this.actionButtonH - 20) / 2)) },
      wordWrap: { width: this.actionButtonW - 24, useAdvancedWrap: true },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.actionBtn.on('pointerdown', () => {
      if (this.isSuccess) {
        gsm.setStage(2);
      }
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';

export default class GraduationPanel extends Phaser.Scene {
  private isSuccess = false;
  private maxTextWidth = 760;
  private bodyText?: Phaser.GameObjects.Text;
  private hintText?: Phaser.GameObjects.Text;
  private actionBtn?: Phaser.GameObjects.Text;
  private goalNodes: Phaser.GameObjects.GameObject[] = [];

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

    // Style aligned with StoryOverlayScene: clean dark background + readable narrative block.
    this.add.rectangle(0, 0, width, height, 0x000000, 0.96).setOrigin(0).setInteractive();

    this.isSuccess = state.fans >= 800;
    this.maxTextWidth = Math.min(width * 0.86, 900);

    this.add.text(width / 2, Math.round(height * 0.13), this.isSuccess ? 'ПИСЬМО ОТ MUSICLOUD' : 'ШКОЛА ОКОНЧЕНА', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.042), 20, 34)}px`,
      color: this.isSuccess ? '#e0aaff' : '#ffcc66',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    this.add.text(width / 2, Math.round(height * 0.2), this.isSuccess ? 'Новое сообщение платформы' : 'Переходная фаза после школы', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.022), 12, 17)}px`,
      color: '#8a84a5',
      align: 'center',
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, Math.round(height * 0.24), Math.min(width * 0.6, 520), 2, this.isSuccess ? 0x6f42c1 : 0xaa8844, 0.9).setOrigin(0.5);

    this.bodyText = this.add.text(width / 2, Math.round(height * 0.3), '', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 16, 24)}px`,
      color: '#d7d7ea',
      align: 'left',
      lineSpacing: 8,
      wordWrap: { width: this.maxTextWidth },
    }).setOrigin(0.5, 0);

    if (this.isSuccess) {
      this.fullText = [
        'Привет! Мы видим, что ваши релизы уверенно набирают аудиторию.',
        'У вас есть потенциал, и это уже заметно по первым результатам.',
        'Musicloud подключает вам базовую монетизацию с этого момента.',
        'Продолжайте выпускать музыку: ваш рост теперь приносит доход.',
      ].join('\n\n');
    } else {
      this.fullText = [
        'С экзаменами покончено. Школа завершена.',
        'Теперь все зависит только от музыки и твоего темпа.',
        'Сначала нужна первая серьезная аудитория, чтобы платформа подключила монетизацию.',
      ].join('\n\n');
    }

    this.hintText = this.add.text(width / 2, height - Math.round(height * 0.18), 'Нажми в любом месте, чтобы ускорить текст', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 11, 14)}px`,
      color: '#8a84a5',
      align: 'center',
    }).setOrigin(0.5);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.keyboard?.on('keydown-SPACE', this.onPointerDown, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.typingEvent?.remove(false);
      this.input.off('pointerdown', this.onPointerDown, this);
      this.input.keyboard?.off('keydown-SPACE', this.onPointerDown, this);
    });

    this.startTypewriter(gsm);

    this.add.text(width / 2, height - Math.round(height * 0.05), 'Переход к карьере', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 11, 14)}px`,
      color: '#8a84a5',
      align: 'center',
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

    if (!this.isSuccess) {
      const goalW = Math.min(width * 0.8, 720);
      const goalY = Math.round(height * 0.66);
      const goalBg = this.add.rectangle(width / 2, goalY, goalW, 72, 0x232327, 0.95).setOrigin(0.5).setStrokeStyle(1, 0x55555f);
      const goalText = this.add.text(width / 2, goalY, 'ЦЕЛЬ: Наберите 800 фанатов, чтобы Musicloud подключил монетизацию', {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.022), 12, 18)}px`,
        color: '#ffcc66',
        align: 'center',
        fontStyle: 'bold',
        wordWrap: { width: goalW - 24 },
      }).setOrigin(0.5);
      this.goalNodes.push(goalBg, goalText);
    }

    const label = this.isSuccess ? 'ПЕРЕЙТИ К СЛЕДУЮЩЕМУ ЭТАПУ' : 'ПОНЯТНО, ПРОДОЛЖАЮ';
    const bgColor = this.isSuccess ? '#4c2ea7' : '#8a5a00';
    this.actionBtn = this.add.text(width / 2, height - Math.round(height * 0.12), label, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.02), 12, 16)}px`,
      color: '#ffffff',
      backgroundColor: bgColor,
      fontStyle: 'bold',
      padding: { x: 20, y: 10 },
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

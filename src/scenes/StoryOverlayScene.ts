import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';

interface StoryOverlayData {
  title: string;
  lines: string[];
  nextScene?: string;
  resumeScene?: string;
  completeButtonText?: string;
  onCompleteAction?: 'family_crisis_payment' | 'unlock_concerts';
}

export default class StoryOverlayScene extends Phaser.Scene {
  private title = '';
  private lines: string[] = [];
  private nextScene?: string;
  private resumeScene?: string;
  private completeButtonText?: string;
  private onCompleteAction?: 'family_crisis_payment' | 'unlock_concerts';

  private lineIndex = 0;
  private isTyping = false;
  private fullLine = '';
  private currentTyped = '';
  private typingEvent?: Phaser.Time.TimerEvent;

  private bodyText?: Phaser.GameObjects.Text;
  private completeButton?: Phaser.GameObjects.Text;
  private completeButtonVisible = false;

  constructor() {
    super('StoryOverlayScene');
  }

  init(data: StoryOverlayData) {
    this.title = data.title;
    this.lines = data.lines;
    this.nextScene = data.nextScene;
    this.resumeScene = data.resumeScene;
    this.completeButtonText = data.completeButtonText;
    this.onCompleteAction = data.onCompleteAction;
    this.lineIndex = 0;
    this.isTyping = false;
    this.fullLine = '';
    this.currentTyped = '';
    this.completeButtonVisible = false;
    this.completeButton = undefined;
    this.typingEvent?.remove(false);
    this.typingEvent = undefined;
  }

  create() {
    this.scene.bringToTop();
    const { width, height } = this.cameras.main;

    // Фон 100% width/height
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.98)
      .setOrigin(0.5)
      .setInteractive();
    bg.on('pointerdown', this.onAdvance, this);

    // Безопасные зоны (в процентах)
    const topSafe = height * 0.06;
    const bottomSafe = height * 0.1;
    const usableHeight = height - topSafe - bottomSafe;

    // Вычисляем размеры шрифтов через clamp для читаемости, но на базе процентов
    const titleFontSize = Phaser.Math.Clamp(Math.round(width * 0.05), 18, 42);
    const bodyFontSize = Phaser.Math.Clamp(Math.round(width * 0.04), 14, 28);
    const hintFontSize = Phaser.Math.Clamp(Math.round(width * 0.03), 12, 22);

    const titleY = topSafe + usableHeight * 0.1;
    this.add.text(width / 2, titleY, this.title, {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${titleFontSize}px`,
      color: '#e0aaff',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5);

    const bodyY = titleY + usableHeight * 0.15;
    this.bodyText = this.add.text(width / 2, bodyY, '', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${bodyFontSize}px`,
      color: '#d7d7ea',
      align: 'center',
      lineSpacing: Math.round(usableHeight * 0.02),
      wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5, 0);

    const hintText = this.completeButtonText
      ? 'Нажми в любом месте, чтобы листать реплики'
      : 'Нажми в любом месте, чтобы продолжить';

    const hintY = height - bottomSafe;
    this.add.text(width / 2, hintY, hintText, {
      fontFamily: 'Arial',
      fontSize: `${hintFontSize}px`,
      color: '#8a84a5',
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5, 1);

    if (this.completeButtonText) {
      const btnY = hintY - usableHeight * 0.15;
      const btnFontSize = Phaser.Math.Clamp(Math.round(width * 0.035), 14, 24);
      
      this.completeButton = this.add.text(width / 2, btnY, this.completeButtonText, {
        fontFamily: 'Arial',
        fontSize: `${btnFontSize}px`,
        color: '#0b0b0b',
        backgroundColor: '#ff8844',
        padding: { x: Math.round(width * 0.04), y: Math.round(height * 0.02) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setVisible(false);

      this.completeButton.on('pointerdown', () => {
        if (!this.completeButtonVisible) {
          return;
        }
        this.completeAndClose();
      });
    }

    this.input.on('pointerdown', this.onAdvance, this);
    this.input.keyboard?.on('keydown-SPACE', this.onAdvance, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.typingEvent?.remove(false);
      this.input.off('pointerdown', this.onAdvance, this);
      this.input.keyboard?.off('keydown-SPACE', this.onAdvance, this);
    });

    this.typeCurrentLine();
  }

  private typeCurrentLine() {
    if (!this.bodyText) return;

    this.fullLine = this.lines[this.lineIndex] || '';
    this.currentTyped = '';
    this.bodyText.setText('');
    this.isTyping = true;

    let charIndex = 0;
    this.typingEvent?.remove(false);
    this.typingEvent = this.time.addEvent({
      delay: 24,
      loop: true,
      callback: () => {
        if (!this.bodyText) return;
        if (charIndex >= this.fullLine.length) {
          this.finishTyping();
          return;
        }
        this.currentTyped += this.fullLine[charIndex];
        charIndex += 1;
        this.bodyText.setText(this.currentTyped);
      },
    });
  }

  private finishTyping() {
    if (!this.bodyText) return;
    this.typingEvent?.remove(false);
    this.typingEvent = undefined;
    this.isTyping = false;
    this.currentTyped = this.fullLine;
    this.bodyText.setText(this.fullLine);
  }

  private onAdvance() {
    if (this.completeButtonText && this.completeButtonVisible) {
      return;
    }

    if (this.isTyping) {
      this.finishTyping();
      return;
    }

    this.lineIndex += 1;
    if (this.lineIndex < this.lines.length) {
      this.typeCurrentLine();
      return;
    }

    if (this.completeButtonText) {
      this.completeButtonVisible = true;
      this.completeButton?.setVisible(true);
      return;
    }

    this.completeAndClose();
  }

  private completeAndClose() {
    if (this.onCompleteAction) {
      GameStateManager.getInstance().runStoryAction(this.onCompleteAction);
    }

    if (this.nextScene) {
      this.scene.start(this.nextScene);
      return;
    }

    const resumeTarget = this.resumeScene || 'HubScene';
    this.scene.stop();
    this.scene.resume(resumeTarget);
  }
}

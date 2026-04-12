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

    this.add.rectangle(0, 0, width, height, 0x000000, 0.97).setOrigin(0).setInteractive();

    const titleY = Math.round(height * 0.1);
    this.add.text(width / 2, titleY, this.title, {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.052), 18, 34)}px`,
      color: '#e0aaff',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5);

    this.bodyText = this.add.text(width / 2, Math.round(height * 0.22), '', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 26)}px`,
      color: '#d7d7ea',
      align: 'left',
      lineSpacing: 8,
      wordWrap: { width: Math.min(width * 0.88, 920) },
    }).setOrigin(0.5, 0);

    const safeBottom = Math.max(56, Math.round(height * 0.08));
    const hintText = this.completeButtonText
      ? 'Нажми в любом месте, чтобы листать реплики'
      : 'Нажми в любом месте, чтобы продолжить';

    this.add.text(width / 2, height - safeBottom, hintText, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 12, 18)}px`,
      color: '#8a84a5',
      align: 'center',
    }).setOrigin(0.5);

    if (this.completeButtonText) {
      this.completeButton = this.add.text(width / 2, height - safeBottom - 56, this.completeButtonText, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 14, 20)}px`,
        color: '#0b0b0b',
        backgroundColor: '#ff8844',
        padding: { x: 18, y: 10 },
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

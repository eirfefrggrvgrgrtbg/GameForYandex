import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { I18n } from '../i18n/I18n';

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
  private bodyBaseFontSize = 18;
  private bodyMinFontSize = 13;
  private resizeBound = false;

  constructor() {
    super('StoryOverlayScene');
  }

  init(data: StoryOverlayData) {
    const title = data.title ? I18n.translateText(data.title) : I18n.t('cutscene.fallback.title');
    const lines = data.lines?.length ? I18n.translateText(data.lines) : [I18n.t('cutscene.fallback.line')];

    this.title = title.trim() || I18n.t('cutscene.fallback.title');
    this.lines = lines.map((line) => line.trim()).filter(Boolean);
    if (this.lines.length === 0) {
      this.lines = [I18n.t('cutscene.fallback.line')];
    }
    this.nextScene = data.nextScene;
    this.resumeScene = data.resumeScene;
    this.completeButtonText = data.completeButtonText ? I18n.translateText(data.completeButtonText) : undefined;
    this.onCompleteAction = data.onCompleteAction;
    
    // We preserve lineIndex if we already had it (for resize), otherwise reset
    if (this.lineIndex === undefined || data.title) { 
        this.lineIndex = 0; 
    }
    this.isTyping = false;
    this.fullLine = '';
    this.currentTyped = '';
    this.completeButtonVisible = false;
    this.completeButton = undefined;
    this.typingEvent?.remove(false);
    this.typingEvent = undefined;
    this.resizeBound = false;
  }

  create() {
    this.scene.bringToTop();
    const { width, height } = this.cameras.main;

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
    }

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
    this.bodyBaseFontSize = bodyFontSize;
    this.bodyMinFontSize = Phaser.Math.Clamp(Math.round(width * 0.032), 12, 16);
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
      ? I18n.t('cutscene.hint.page')
      : I18n.t('cutscene.hint.continue');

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
      this.scale.off('resize', this.handleResize, this);
      this.resizeBound = false;
      this.typingEvent?.remove(false);
      this.input.off('pointerdown', this.onAdvance, this);
      this.input.keyboard?.off('keydown-SPACE', this.onAdvance, this);
    });

    this.typeCurrentLine();
  }

  private handleResize() {
     this.scene.restart();
  }

  private typeCurrentLine() {
    if (!this.bodyText) return;

    this.fullLine = this.lines[this.lineIndex] || '';
    this.currentTyped = '';
    this.bodyText.setFontSize(this.getBodyFontSize(this.fullLine));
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

  private getBodyFontSize(line: string): number {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const lengthPressure = Math.max(0, line.length - 120);
    const mobilePressure = width < 520 || height < 640 ? 2 : 0;
    const reduction = Math.min(5, Math.ceil(lengthPressure / 80) + mobilePressure);
    return Math.max(this.bodyMinFontSize, this.bodyBaseFontSize - reduction);
  }
}

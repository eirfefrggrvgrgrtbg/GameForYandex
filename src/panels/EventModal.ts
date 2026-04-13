import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { EventManager } from '../logic/EventManager';
import type { GameEvent, EventChoice } from '../data/EventsConfig';
import { RS } from '../ui/ResponsiveScale';

export default class EventModal extends Phaser.Scene {
  private currentEvent: GameEvent | null = null;

  constructor() {
    super('EventModal');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();

    // Dark overlay (100% width/height)
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.9)
      .setOrigin(0.5)
      .setInteractive();

    if (!state.pendingEventId) {
      // No event, close modal
      this.closeModal();
      return;
    }

    this.currentEvent = EventManager.getEventById(state.pendingEventId);
    if (!this.currentEvent) {
      this.closeModal();
      return;
    }

    // Record that this event fired
    mgr.recordEventFired(this.currentEvent.id);

    // Безопасные зоны
    const topSafe = height * 0.08;
    const safeBottom = height * 0.08;
    const usableHeight = height - topSafe - safeBottom;

    // Event header
    const headerFs = Phaser.Math.Clamp(Math.round(width * 0.045), 16, 32);
    this.add.text(width / 2, topSafe, '⚡ СОБЫТИЕ ⚡', {
      fontFamily: 'Arial',
      fontSize: `${headerFs}px`,
      color: '#ffcc00',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    // Event title
    const titleFs = Phaser.Math.Clamp(Math.round(width * 0.05), 18, 38);
    this.add.text(width / 2, topSafe + usableHeight * 0.1, this.currentEvent.title, {
      fontFamily: 'Arial',
      fontSize: `${titleFs}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      wordWrap: { width: width * 0.85 },
      align: 'center',
    }).setOrigin(0.5);

    // Event description
    const description = typeof this.currentEvent.description === 'function'
      ? this.currentEvent.description(state)
      : this.currentEvent.description;

    const descFs = Phaser.Math.Clamp(Math.round(width * 0.04), 14, 28);
    const descText = this.add.text(width / 2, topSafe + usableHeight * 0.25, description, {
      fontFamily: 'Arial',
      fontSize: `${descFs}px`,
      color: '#cccccc',
      align: 'center',
      wordWrap: { width: width * 0.85 },
      lineSpacing: Math.round(usableHeight * 0.015),
    }).setOrigin(0.5);

    // Filter choices based on conditions
    const availableChoices = this.currentEvent.choices.filter(choice => {
      if (choice.condition) {
        return choice.condition(state);
      }
      return true;
    });

    // Dynamic gap: distribute buttons in the available space between desc and safe bottom
    const descBottom = descText.y + (descText.height || usableHeight * 0.1) / 2 + usableHeight * 0.05;
    const availH = height - safeBottom - descBottom;
    const btnH = Phaser.Math.Clamp(Math.round(height * 0.07), 40, 70);
    const totalBtnsH = availableChoices.length * btnH;
    const gap = Math.max(height * 0.015, (availH - totalBtnsH) / (availableChoices.length + 1));
    let btnY = descBottom + gap;

    availableChoices.forEach((choice) => {
      const btn = this.add.text(width / 2, btnY + btnH / 2, choice.text, {
        fontFamily: 'Arial',
        fontSize: `${descFs}px`,
        color: '#ffffff',
        backgroundColor: '#335588',
        padding: { x: Math.round(width * 0.04), y: Math.round(btnH * 0.2) },
        fixedWidth: Math.round(width * 0.85),
        align: 'center'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => btn.setBackgroundColor('#4477aa'));
      btn.on('pointerout', () => btn.setBackgroundColor('#335588'));
      btn.on('pointerdown', () => this.handleChoice(choice));

      btnY += btnH + gap;
    });
  }

  private handleChoice(choice: EventChoice) {
    if (!this.currentEvent) return;

    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();

    // Execute effect
    const result = choice.effect(state, mgr);

    // Log to event history
    const eventTitle = this.currentEvent.title;
    const logEntry = `День ${state.day}: ${eventTitle} - ${choice.text}`;
    mgr.logEvent(logEntry);

    // Show result message
    this.showResult(result.message, result.dismiss);
  }

  private showResult(message: string, autoDismiss: boolean = true) {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Clear scene
    this.children.removeAll();

    // Dark overlay 100%
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.9)
      .setOrigin(0.5)
      .setInteractive();

    // Result text
    const msgFs = Phaser.Math.Clamp(Math.round(width * 0.05), 18, 32);
    this.add.text(width / 2, height * 0.4, message, {
      fontFamily: 'Arial',
      fontSize: `${msgFs}px`,
      color: '#ffff00',
      align: 'center',
      wordWrap: { width: width * 0.85 },
      lineSpacing: Math.round(height * 0.015),
    }).setOrigin(0.5);

    // Continue button
    if (!autoDismiss) {
      const btnFs = Phaser.Math.Clamp(Math.round(width * 0.045), 16, 28);
      const btnH = Phaser.Math.Clamp(Math.round(height * 0.07), 40, 70);
      const btnW = Math.max(Math.round(width * 0.5), 180);
      
      const continueBtn = this.add.text(width / 2, height * 0.85, 'Продолжить', {
        fontFamily: 'Arial',
        fontSize: `${btnFs}px`,
        color: '#00ff00',
        backgroundColor: '#333333',
        padding: { x: Math.round(width * 0.08), y: Math.round(btnH * 0.2) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      continueBtn.on('pointerdown', () => this.closeModal());
    } else {
      this.time.delayedCall(2500, () => this.closeModal());
    }
  }

  private closeModal() {
    const mgr = GameStateManager.getInstance();
    mgr.clearPendingEvent();
    this.scene.stop();
    this.scene.resume('HubScene');
  }
}

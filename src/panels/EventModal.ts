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

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.9).setOrigin(0);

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

    const isMobile = RS.isMobile(width);
    const safeBottom = Math.max(52, Math.round(height * 0.075));

    // Event header
    this.add.text(width / 2, Math.round(height * 0.08), '⚡ СОБЫТИЕ ⚡', {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.048), 16, 22)}px Arial`,
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Event title
    this.add.text(width / 2, Math.round(height * 0.15), this.currentEvent.title, {
      font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.052), 17, 24)}px Arial`,
      color: '#ffffff',
      wordWrap: { width: width * 0.88 },
      align: 'center',
    }).setOrigin(0.5);

    // Event description
    const description = typeof this.currentEvent.description === 'function'
      ? this.currentEvent.description(state)
      : this.currentEvent.description;

    const descText = this.add.text(width / 2, Math.round(height * 0.25), description, {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.038), 13, 17)}px Arial`,
      color: '#cccccc',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // Filter choices based on conditions
    const availableChoices = this.currentEvent.choices.filter(choice => {
      if (choice.condition) {
        return choice.condition(state);
      }
      return true;
    });

    // Dynamic gap: distribute buttons in the available space between desc and safe bottom
    const descBottom = descText.y + descText.height / 2 + Math.round(height * 0.02);
    const availH = height - safeBottom - descBottom;
    const btnH = isMobile ? 42 : 48;
    const totalBtnsH = availableChoices.length * btnH;
    const gap = Math.max(8, Math.round((availH - totalBtnsH) / (availableChoices.length + 1)));
    let btnY = descBottom + gap;

    availableChoices.forEach((choice) => {
      const btn = this.add.text(width / 2, btnY + btnH / 2, choice.text, {
        font: `${Phaser.Math.Clamp(Math.round(width * 0.038), 13, 17)}px Arial`,
        color: '#ffffff',
        backgroundColor: '#335588',
        padding: { x: isMobile ? 14 : 20, y: isMobile ? 9 : 12 },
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
    const safeBottom = Math.max(52, Math.round(height * 0.075));

    // Clear scene
    this.children.removeAll();

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.9).setOrigin(0);

    // Result text
    this.add.text(width / 2, height / 2 - Math.round(height * 0.08), message, {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.044), 15, 20)}px Arial`,
      color: '#ffff00',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // Continue button
    if (!autoDismiss) {
      const continueBtn = this.add.text(width / 2, height - safeBottom - 10, 'Продолжить', {
        font: `bold ${Phaser.Math.Clamp(Math.round(width * 0.044), 15, 20)}px Arial`,
        color: '#00ff00',
        backgroundColor: '#333333',
        padding: { x: 30, y: 15 }
      }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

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

import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { EventManager } from '../logic/EventManager';
import type { GameEvent, EventChoice } from '../data/EventsConfig';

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

    // Event header
    this.add.text(width / 2, 60, '⚡ СОБЫТИЕ ⚡', {
      font: 'bold 20px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Event title
    this.add.text(width / 2, 100, this.currentEvent.title, {
      font: 'bold 22px Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Event description
    const description = typeof this.currentEvent.description === 'function'
      ? this.currentEvent.description(state)
      : this.currentEvent.description;

    this.add.text(width / 2, 160, description, {
      font: '16px Arial',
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

    // Render choice buttons
    const startY = 280;
    const gapY = 60;

    availableChoices.forEach((choice, index) => {
      const y = startY + index * gapY;
      
      const btn = this.add.text(width / 2, y, choice.text, {
        font: '16px Arial',
        color: '#ffffff',
        backgroundColor: '#335588',
        padding: { x: 20, y: 12 },
        fixedWidth: width * 0.85,
        align: 'center'
      }).setOrigin(0.5).setInteractive();

      btn.on('pointerover', () => {
        btn.setBackgroundColor('#4477aa');
      });

      btn.on('pointerout', () => {
        btn.setBackgroundColor('#335588');
      });

      btn.on('pointerdown', () => {
        this.handleChoice(choice);
      });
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

    // Dark overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.9).setOrigin(0);

    // Result text
    this.add.text(width / 2, height / 2 - 50, message, {
      font: '18px Arial',
      color: '#ffff00',
      align: 'center',
      wordWrap: { width: width * 0.85 }
    }).setOrigin(0.5);

    // Continue button
    if (!autoDismiss) {
      const continueBtn = this.add.text(width / 2, height / 2 + 80, 'Продолжить', {
        font: 'bold 18px Arial',
        color: '#00ff00',
        backgroundColor: '#333333',
        padding: { x: 30, y: 15 }
      }).setOrigin(0.5).setInteractive();

      continueBtn.on('pointerdown', () => {
        this.closeModal();
      });
    } else {
      // Auto-dismiss after showing result
      this.time.delayedCall(2500, () => {
        this.closeModal();
      });
    }
  }

  private closeModal() {
    const mgr = GameStateManager.getInstance();
    mgr.clearPendingEvent();
    this.scene.stop();
    this.scene.resume('HubScene');
  }
}

import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';

export default class EventHistoryPanel extends Phaser.Scene {
  constructor() {
    super('EventHistoryPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dark background
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    // Title
    this.add.text(width / 2, 30, 'ИСТОРИЯ СОБЫТИЙ', {
      font: 'bold 24px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    const state = GameStateManager.getInstance().getState();
    const history = state.eventHistory || [];

    if (history.length === 0) {
      this.add.text(width / 2, height / 2, 'Пока нет событий в истории', {
        font: '18px Arial',
        color: '#888888'
      }).setOrigin(0.5);
    } else {
      // Create scrollable event history
      const startY = 80;
      const lineHeight = 35;
      const maxVisible = 13;

      const displayHistory = history.slice(0, maxVisible);

      displayHistory.forEach((entry, index) => {
        const y = startY + index * lineHeight;
        
        this.add.text(15, y, entry, {
          font: '13px Arial',
          color: '#cccccc',
          wordWrap: { width: width - 30 }
        });
      });

      if (history.length > maxVisible) {
        this.add.text(width / 2, startY + maxVisible * lineHeight + 10, `...и еще ${history.length - maxVisible} событий`, {
          font: '12px Arial',
          color: '#888888'
        }).setOrigin(0.5);
      }
    }

    // Close button
    const closeBtn = this.add.text(width / 2, height - Math.max(56, Math.round(height * 0.075)), 'ЗАКРЫТЬ', {
      font: 'bold 18px Arial',
      color: '#ffffff',
      backgroundColor: '#333333',
      padding: { x: 30, y: 12 }
    }).setOrigin(0.5).setInteractive();

    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

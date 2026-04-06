import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { ActionsConfig } from '../data/ActionsConfig';

export default class SchoolPanel extends Phaser.Scene {
  constructor() {
    super('SchoolPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dimmed background
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0);
    bg.setInteractive();

    // Panel Window Background Image
    const pWidth = width * 0.9;
    const pHeight = height * 0.8;
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000).setOrigin(0.5); // Mask base
    
    // Background
    this.add.image(width / 2, height / 2, 'school_bg').setDisplaySize(pHeight, pHeight);
    
    // Dark overlay for readable UI
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x000000, 0.65).setOrigin(0.5);

    this.add.text(width / 2, height * 0.15, 'ШКОЛА', {
      font: '24px Arial', color: '#fff'
    }).setOrigin(0.5);

    const state = GameStateManager.getInstance().getState();

    // Check if player graduated or not
    if (state.stage > 1) {
      this.add.text(width / 2, height / 2, 'Трудные школьные годы \nуже позади.', {
        font: '20px Arial', color: '#88ff88', align: 'center'
      }).setOrigin(0.5);
    } else {
      let daysUntilTest = 14 - (state.day % 14);
      if (daysUntilTest === 14) daysUntilTest = 0; // Test is tonight!
      
      let daysUntilFinals = 150 - state.day;

      let info = `До следующего теста: ${daysUntilTest} дн.\n`;
      info += `До выпускных: ${daysUntilFinals} дн.\n\n`;
      info += `Готовность: ${state.studyReadiness}%\n`;
      
      this.add.text(width / 2, height * 0.25, info, {
        font: '16px monospace', color: '#ffddaa', align: 'center'
      }).setOrigin(0.5);

      // Removed messageText as it's not used here

      // Render School Actions
      this.renderActions(width, height, state);
    }

    // Close button
    const closeBtn = this.add.text(width / 2, height * 0.8, 'ЗАКРЫТЬ', {
      font: '20px Arial', color: '#f00', backgroundColor: '#333', padding: { x: 15, y: 5 }
    }).setOrigin(0.5).setInteractive();

    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private renderActions(width: number, height: number, state: any) {
    const actionsForPanel = ActionsConfig.filter(a => a.panel === 'SchoolPanel');
    let startY = height * 0.45;
    const gap = 80;

    actionsForPanel.forEach((action, i) => {
      const isAllowed = action.allowedPhases.includes(state.phase) && state.stage >= action.minStage;
      const isAffordable = state.energy >= action.energyCost;
      const canExecute = isAllowed && isAffordable;
      
      const bgColor = canExecute ? '#444' : '#222';
      const textColor = canExecute ? '#fff' : '#666';

      const btn = this.add.text(width / 2, startY + gap * i, action.name + ` (-${action.energyCost}⚡)`, {
        font: '18px Arial', color: textColor, backgroundColor: bgColor,
        padding: { x: 10, y: 10 }, fixedWidth: width * 0.7, align: 'center', wordWrap: { width: width * 0.65 }
      }).setOrigin(0.5);

      if (canExecute) {
        btn.setInteractive();
        btn.on('pointerdown', () => {
          GameStateManager.getInstance().applyActionEffects(action.energyCost, action.effect);
          this.scene.stop();
          this.scene.resume('HubScene');
        });
      } else {
        let reason = '';
        if (!isAllowed) reason = `Доступно: ${action.allowedPhases.join(', ')}`;
        if (!isAffordable) reason = `Недостаточно энергии`;
        
        this.add.text(width / 2, startY + gap * i + 25, reason, {
          font: '12px Arial', color: '#ff5555'
        }).setOrigin(0.5);
      }
    });
  }
}

import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { ActionsConfig } from '../data/ActionsConfig';

export default class BasePanel extends Phaser.Scene {
  protected panelTitle: string;
  constructor(key: string, title: string) {
    super(key);
    this.panelTitle = title;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dimmed background
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0);
    bg.setInteractive(); // Block clicks through to hub

    // Panel Window
    const pWidth = width * 0.9;
    const pHeight = height * 0.8;
    this.add.rectangle(width / 2, height / 2, pWidth, pHeight, 0x222233).setOrigin(0.5);

    // Title
    this.add.text(width / 2, height * 0.15, this.panelTitle, {
      font: '24px Arial', color: '#fff'
    }).setOrigin(0.5);

    // Render Actions
    this.renderActions(width, height);

    // Close button
    const closeBtn = this.add.text(width / 2, height * 0.8, '✕ ЗАКРЫТЬ', {
      font: '20px Arial', color: '#f00', backgroundColor: '#333', padding: { x: 15, y: 5 }
    }).setOrigin(0.5).setInteractive();

    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private renderActions(width: number, height: number) {
    // Dynamically render actions for this panel using the action registry
    const panelKey = this.scene.key; // e.g., 'SchoolPanel'
    const actionsForPanel = ActionsConfig.filter(a => a.panel === panelKey);

    let startY = height * 0.3;
    const gap = 80;

    const state = GameStateManager.getInstance().getState();

    actionsForPanel.forEach((action, i) => {
      const isAllowed = action.allowedPhases.includes(state.phase) && state.stage >= action.minStage;
      const isAffordable = state.energy >= action.energyCost;
      const canExecute = isAllowed && isAffordable;
      
      const bgColor = canExecute ? '#444' : '#222';
      const textColor = canExecute ? '#fff' : '#666';

      const btn = this.add.text(width / 2, startY + gap * i, action.name + ` (-${action.energyCost}⚡)`, {
        font: '18px Arial',
        color: textColor,
        backgroundColor: bgColor,
        padding: { x: 10, y: 10 },
        fixedWidth: width * 0.7,
        align: 'center',
        wordWrap: { width: width * 0.65 }
      }).setOrigin(0.5);

      if (canExecute) {
        btn.setInteractive();
        btn.on('pointerdown', () => {
          this.executeAction(action.id);
        });
      } else {
        // Render a reason tooltip text below button
        let reason = '';
        if (!isAllowed) reason = `Недоступно в это время`;
        if (!isAffordable) reason = `Мало энергии`;
        
        this.add.text(width / 2, startY + gap * i + 25, reason, {
          font: '12px Arial', color: '#ff5555'
        }).setOrigin(0.5);
      }
    });
  }

  private executeAction(actionId: string) {
    const action = ActionsConfig.find(a => a.id === actionId);
    if (!action) return;
    
    const gsm = GameStateManager.getInstance();
    gsm.applyActionEffects(action.energyCost, action.effect);
    
    // Apply skill XP if specified
    if (action.skillExp) {
      for (const [key, xp] of Object.entries(action.skillExp)) {
        if (xp && xp > 0) {
          gsm.addSkillExp(key as any, xp);
        }
      }
    }
    
    // After executing, close panel because player spent their phase time
    this.scene.stop();
    this.scene.resume('HubScene');
  }
}

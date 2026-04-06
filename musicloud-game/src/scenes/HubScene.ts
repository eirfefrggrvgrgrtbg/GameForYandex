import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { ActionsConfig } from '../data/ActionsConfig';

export default class HubScene extends Phaser.Scene {
  private statsText!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;

  constructor() {
    super('HubScene');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background Image
    this.add.image(width / 2, height / 2, 'hub_bg').setDisplaySize(height, height);
    
    // Add a dark overlay so text is readable
    this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0);

    // Phase display
    this.phaseText = this.add.text(width / 2, 20, '', {
      font: '24px Arial', color: '#ffcc00'
    }).setOrigin(0.5);

    // HUD
    this.statsText = this.add.text(10, 50, '', {
      font: '14px monospace',
      color: '#fff',
      backgroundColor: '#000000aa',
      padding: { x: 5, y: 5 }
    });

    this.messageText = this.add.text(width / 2, 170, '', {
      font: '14px Arial', color: '#ffaaaa'
    }).setOrigin(0.5);

    // Create Navigation Buttons
    const startY = 220;
    const gap = 55;
    
    this.createNavButton(width / 2, startY, 'Школа', 'SchoolPanel');
    this.createNavButton(width / 2, startY + gap, 'Студия', 'StudioPanel');
    this.createNavButton(width / 2, startY + gap * 2, 'Работа', 'WorkPanel');
    this.createNavButton(width / 2, startY + gap * 3, 'Концерты', 'ConcertPanel');
    this.createNavButton(width / 2, startY + gap * 4, '🏆 Навыки', 'SkillsPanel');
    
    // Rest Button (Direct action)
    const restBtn = this.add.text(width / 2, startY + gap * 5.2, 'Отдыхать', {
      font: '18px Arial', color: '#00ffff', backgroundColor: '#225522', padding: { x:10, y:10 }, fixedWidth: 200, align: 'center'
    }).setOrigin(0.5).setInteractive();
    
    restBtn.on('pointerdown', () => this.tryExecuteAction('rest_at_home'));

    // Subscribe to day end
    GameStateManager.getInstance().onDayEnd = () => {
      this.scene.pause();
      this.scene.launch('EndOfDayPanel');
    };

    // Update whenever scene wakes or resumes
    this.events.on('resume', this.updateHUD, this);
    this.events.on('wake', this.updateHUD, this);
    
    this.updateHUD();
  }

  update() {
    // We update UI explicitly in updateHUD instead of every frame, but we can poll for safety
    this.updateHUD();
  }

  private updateHUD() {
    const state = GameStateManager.getInstance().getState();
    const phaseRu = state.phase === 'Morning' ? 'Утро' : (state.phase === 'Day' ? 'День' : 'Вечер');
    this.phaseText.setText(`День ${state.day} - ${phaseRu}`);
    
    this.statsText.setText(
      `Деньги: $${state.money}\n` +
      `Энергия: ${state.energy}/100\n` +
      `Настроение: ${state.mood} | Стресс: ${state.stress}\n` +
      `Фанаты: ${state.fans} | Популярность: ${state.popularity}\n` +
      `К школе готов на: ${state.studyReadiness}%`
    );
  }

  private createNavButton(x: number, y: number, text: string, sceneKey: string) {
    const btn = this.add.text(x, y, text, {
      font: '20px Arial',
      color: '#ffffff',
      backgroundColor: '#444',
      fixedWidth: 200,
      align: 'center',
      padding: { x: 10, y: 15 }
    }).setOrigin(0.5).setInteractive();

    btn.on('pointerdown', () => {
      this.messageText.setText('');
      this.scene.pause();
      this.scene.launch(sceneKey);
    });
  }

  private tryExecuteAction(actionId: string) {
    const action = ActionsConfig.find(a => a.id === actionId);
    if (!action) return;
    
    const state = GameStateManager.getInstance().getState();
    
    if (!action.allowedPhases.includes(state.phase)) {
      this.messageText.setText(`Недоступно в это время суток!`);
      return;
    }
    
    if (state.energy < action.energyCost) {
      this.messageText.setText(`Мало энергии! (Нужно ${action.energyCost})`);
      return;
    }

    this.messageText.setText(`Действие: ${action.name}`);
    GameStateManager.getInstance().applyActionEffects(action.energyCost, action.effect);
    this.updateHUD();
  }
}

import BasePanel from './BasePanel';
import { CareerManager } from '../logic/CareerManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';

export default class ConcertPanel extends BasePanel {
  constructor() {
    super('ConcertPanel', 'КОНЦЕРТЫ');
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();
    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const state = GameStateManager.getInstance().getState();
    const localEconomy = CareerManager.getConcertEconomy('local', state.stage);
    const clubEconomy = CareerManager.getConcertEconomy('club', state.stage);
    const majorEconomy = CareerManager.getConcertEconomy('major', state.stage);

    this.add.text(width / 2, 75, 'Выбирай площадку с умом. Назад дороги нет:', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ff80ab', fontStyle: 'italic'
    }).setOrigin(0.5);

    let currentY = 100;

    const createOpt = (icon: string, title: string, desc: string, stats: string, typeKey: 'local' | 'club' | 'major', isLocked: boolean) => {
      const cw = Math.min(width - 30, 600);
      const cx = (width - cw) / 2;

      const card = UIFactory.createActionCard(
        this, cx, currentY, cw, 90,
        icon, title, desc, stats,
        isLocked,
        () => this.runConcert(typeKey)
      );

      this.add.existing(card);
      currentY += 105;
    };

    const canLocal = state.energy >= localEconomy.energyCost && state.money >= localEconomy.cost;
    const canClub = state.energy >= clubEconomy.energyCost && state.money >= clubEconomy.cost;
    const canMajor = state.energy >= majorEconomy.energyCost && state.money >= majorEconomy.cost;

    createOpt(
      '🎸',
      'Сарай на отшибе (Бар)',
      'Локальный разогрев аудитории. Низкий риск, скромные деньги.',
      `⚡ ${localEconomy.energyCost} | ${localEconomy.cost > 0 ? `💰 Вложение: $${localEconomy.cost}` : 'Бесплатно'}`,
      'local',
      !canLocal,
    );
    createOpt(
      '🪩',
      'Рент клуба',
      'Средний риск и вложения. Хороший буст при удачном выступлении.',
      `⚡ ${clubEconomy.energyCost} | 💰 Вложение: $${clubEconomy.cost}`,
      'club',
      !canClub,
    );
    createOpt(
      '🔥',
      'Арена, полный зал',
      'Большая ставка: дорогой вход, высокий риск и крупный куш.',
      `⚡ ${majorEconomy.energyCost} | 💰 Вложение: $${majorEconomy.cost}`,
      'major',
      !canMajor,
    );
  }

  private runConcert(type: 'local' | 'club' | 'major') {
    const state = GameStateManager.getInstance().getState();
    const economy = CareerManager.getConcertEconomy(type, state.stage);

    if (state.energy < economy.energyCost) {
      UIFactory.createToast(this, this.cameras.main.width / 2, this.cameras.main.height - 100, 'Мало энергии!', true);
      return;
    }
    if (state.money < economy.cost) {
      UIFactory.createToast(this, this.cameras.main.width / 2, this.cameras.main.height - 100, 'Мало денег для организации!', true);
      return;
    }

    const res = CareerManager.processConcert(type);
    
    if (res.success) {
      GameStateManager.getInstance().incrementConcerts();
    }

    this.children.removeAll();
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    UIFactory.createModalBackground(this, width, height);

    const titleText = res.success ? 'УСПЕШНЫЙ КОНЦЕРТ' : 'ПОЛНЫЙ ПРОВАЛ';

    UIFactory.createHeader(this, titleText, width);
    // Since Header adds to 40, push down. It also colors it e0aaff by default but that's fine.
    
    // I can manually draw result
    this.add.text(width / 2, height / 2 - 20, res.message, { 
       fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: '14px', color: '#ffffff', wordWrap: { width: width * 0.8 }, align: 'center' 
    }).setOrigin(0.5);

    if (res.success) {
      const stats = this.add.graphics();
      stats.fillStyle(0x1a1525, 1);
      stats.fillRoundedRect(30, height / 2 + 30, width - 60, 60, 8);
      stats.lineStyle(1, 0x00ff88, 0.5);
      stats.strokeRoundedRect(30, height / 2 + 30, width - 60, 60, 8);
      
      this.add.text(width / 2, height / 2 + 60, `+${res.fansGained} Фанатов | +$${res.moneyGained}`, { 
        fontFamily: 'monospace', fontSize: '14px', color: '#00ff88', fontStyle: 'bold' 
      }).setOrigin(0.5);
    }

    UIFactory.createCloseButton(this, width, height, 'ДАЛЕЕ', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

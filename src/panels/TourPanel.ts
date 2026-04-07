import BasePanel from './BasePanel';
import { CareerManager } from '../logic/CareerManager';
import { GameStateManager } from '../core/GameStateManager';

export default class TourPanel extends BasePanel {
  constructor() {
    super('TourPanel', 'Туры');
  }

  create() {
    super.create();
    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const state = GameStateManager.getInstance().getState();
    const localEconomy = CareerManager.getTourEconomy('small', state.stage);
    const mediumEconomy = CareerManager.getTourEconomy('medium', state.stage);
    const majorEconomy = CareerManager.getTourEconomy('major', state.stage);

    this.add.text(width / 2, 80, 'Отправиться в турне:', {
      font: '16px Arial', color: '#ccc'
    }).setOrigin(0.5);

    const createOpt = (y: number, title: string, desc: string, typeKey: 'small' | 'medium' | 'major') => {
      const bg = this.add.rectangle(width / 2, y, width * 0.8, 65, 0x223344).setInteractive();
      this.add.text(width / 2, y - 15, title, { font: 'bold 16px Arial', color: '#fff' }).setOrigin(0.5);
      this.add.text(width / 2, y + 10, desc, { font: '13px Arial', color: '#aaa', wordWrap: { width: width * 0.75 }, align: 'center' }).setOrigin(0.5);

      bg.on('pointerdown', () => this.runTour(typeKey));
    };

    createOpt(140, '🚐 Локальный тур', `По соседним городам. ⚡ ${localEconomy.energyCost} | 💰 $${localEconomy.cost}`, 'small');
    createOpt(230, '🚌 Национальный тур', `На всю страну. ⚡ ${mediumEconomy.energyCost} | 💰 $${mediumEconomy.cost}`, 'medium');
    createOpt(320, '✈️ Мировой тур', `Экстремальный масштаб. ⚡ ${majorEconomy.energyCost} | 💰 $${majorEconomy.cost}`, 'major');

    if (state.energy < localEconomy.energyCost) {
      this.add.text(width / 2, 400, 'Внимание: для туров нужно МНОГО энергии!', {font: '14px Arial', color: '#ffaaaa'}).setOrigin(0.5);
    }
  }

  private runTour(type: 'small' | 'medium' | 'major') {
    const state = GameStateManager.getInstance().getState();
    const economy = CareerManager.getTourEconomy(type, state.stage);

    if (state.energy < economy.energyCost && type !== 'major') {
      this.showToast(`Нужно ${economy.energyCost} энергии! Выпей энергетик.`);
      return;
    }
    if (type === 'major' && state.energy < 80) {
      this.showToast(`Нужно хотя бы 80 энергии для начала!`);
      return;
    }
    if (state.money < economy.cost) {
      this.showToast('Мало денег для организации!');
      return;
    }

    const res = CareerManager.processTour(type);
    
    // Track tour completion
    if (res.success) {
      GameStateManager.getInstance().incrementTours();
    }

    this.children.removeAll();
    super.create();
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const titleColor = res.success ? '#ff00ff' : '#ff4444';
    const titleText = res.success ? 'ГРАНДИОЗНЫЙ ТУР' : 'ТУР ПРОВАЛЕН';

    this.add.text(width / 2, height / 2 - 60, titleText, { font: 'bold 24px Arial', color: titleColor }).setOrigin(0.5);
    this.add.text(width / 2, height / 2, res.message, { font: '16px Arial', color: '#fff', wordWrap: { width: width * 0.8 }, align: 'center' }).setOrigin(0.5);

    if (res.success) {
      this.add.text(width / 2, height / 2 + 50, `+${res.fansGained} Фанатов | +$${res.moneyGained}`, { font: 'bold 20px Arial', color: '#ffcc00' }).setOrigin(0.5);
      
      // Particle effect
      for (let i = 0; i < 20; i++) {
        const circle = this.add.circle(width/2, height/2, 4 + Math.random() * 8, 0xff00ff);
        this.tweens.add({ targets: circle, alpha: 0, x: width/2 + (Math.random() - 0.5) * 200, y: height/2 + (Math.random() - 0.5) * 200, duration: 2000, ease: 'Quad.out' });
      }
    }

    const backBtn = this.add.text(width / 2, height - 70, 'Назад', {
      font: '18px Arial', color: '#fff', backgroundColor: '#444', padding: { x:20, y:10 }
    }).setOrigin(0.5).setInteractive();
    
    backBtn.on('pointerdown', () => {
      this.children.removeAll();
      super.create();
      this.buildUI();
    });
  }

  private showToast(msg: string) {
    const txt = this.add.text(this.cameras.main.width / 2, this.cameras.main.height - 120, msg, {
      font: '14px Arial', color: '#ffaaaa', backgroundColor: '#440000', padding: { x: 10, y: 5 }
    }).setOrigin(0.5);
    this.time.delayedCall(2000, () => txt.destroy());
  }
}

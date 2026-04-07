import { GameStateManager } from '../core/GameStateManager';
import BasePanel from './BasePanel';
import { UIFactory } from '../ui/UIFactory';

interface JobDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  minStage: number;
  energy: number;
  money: number;
  stress: number;
  mood: number;
  bonusText?: string;
  feedback?: string;
}

const JOBS: JobDef[] = [
  { id: 'job_fastfood', name: 'Касса фастфуда', desc: 'Смена ради выживания: тяжело, но это реальные деньги в начале пути.', icon: '🍔', minStage: 1, energy: 25, money: 24, stress: 10, mood: -10, bonusText: 'Оплачивает базовые расходы', feedback: 'Смена кончилась. Минимум закрыт, сил почти нет.' },
  { id: 'job_waiter', name: 'Официант', desc: 'Подносы, чаевые, стресс. Деньги лучше, чем на кассе.', icon: '🍽️', minStage: 1, energy: 32, money: 34, stress: 15, mood: -14, bonusText: 'Стабильно кормит в фазах 1-2', feedback: 'Ноги гудят, но бюджет на неделю стал реальнее.' },
  { id: 'job_loader', name: 'Грузчик на складе', desc: 'Адская физуха, зато быстрый кэш на бит и аренду.', icon: '📦', minStage: 1, energy: 45, money: 42, stress: 8, mood: -20, bonusText: 'Тяжело, но выгодно в начале', feedback: 'Спина болит, зато хватит на следующий студийный шаг.' },
  { id: 'job_manager_assistant', name: 'Офисный ассистент', desc: 'Таблицы, дедлайны, кофе. Денег больше, чем вдохновения.', icon: '🏢', minStage: 2, energy: 24, money: 52, stress: 18, mood: -10, bonusText: 'Надёжный способ закрыть ренту', feedback: 'Отсидел весь день в офисе. Креатива ноль, бюджет плюс.' },
  { id: 'job_mix_track', name: 'Сведение ноунеймам', desc: 'Чужие кривые дорожки, но оплата ощутимая.', icon: '🎛️', minStage: 2, energy: 27, money: 68, stress: 10, mood: -6, bonusText: 'Кэш + опыт ремесла', feedback: 'Уши устали, но кошелек стал заметно толще.' },
  { id: 'job_ghostwriter', name: 'Гост-райтинг', desc: 'Пишешь хиты не себе. Деньги хорошие, осадок остаётся.', icon: '🎵', minStage: 2, energy: 32, money: 82, stress: 8, mood: -14, bonusText: 'Помогает пережить дефицит', feedback: 'Отдал панчи другому артисту. Больно, но оплачено.' },
  { id: 'job_realtor', name: 'Колл-центр', desc: 'Нервы на максимум, оплата тоже.', icon: '📞', minStage: 2, energy: 36, money: 96, stress: 25, mood: -20, bonusText: 'Почти экстренный заработок', feedback: 'Деньги неплохие, но морально это мясорубка.' }
];

export default class WorkPanel extends BasePanel {
  private cardsContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('WorkPanel', 'ЧТОБЫ ВЫЖИТЬ');
    this.isActionsAutoRendered = false; // We render jobs natively
  }

  create() {
    super.create();
    this.applyWorkBackground();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const weeklyCost = gsm.getWeeklyLivingCost();

    this.add.text(width / 2, 74, `Еженедельные расходы: $${weeklyCost}${state.livingCostDebt > 0 ? ` | Долг: $${state.livingCostDebt}` : ''}`, {
      fontFamily: 'Arial', fontSize: '11px', color: state.livingCostDebt > 0 ? '#ff8fab' : '#9ad1ff', align: 'center'
    }).setOrigin(0.5);

    this.add.text(width / 2, 92, 'Можно работать в любое время дня, включая утро.', {
      fontFamily: 'Arial', fontSize: '11px', color: '#aab7df', align: 'center'
    }).setOrigin(0.5);

    this.cardsContainer = this.add.container(0, 106);
    this.buildJobs(width, height);
  }

  private applyWorkBackground() {
    if (!this.textures.exists('work_bg')) {
      return;
    }
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const bgImage = this.add.image(width / 2, height / 2, 'work_bg').setDisplaySize(width, height);
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.44).setOrigin(0);
    this.children.sendToBack(overlay);
    this.children.sendToBack(bgImage);
  }

  private buildJobs(width: number, height: number) {
    this.cardsContainer.removeAll(true);
    const state = GameStateManager.getInstance().getState();
    let yOffset = 0;
    const cardH = 110;

    const availableJobs = JOBS.filter(job => state.stage >= job.minStage);
    const cw = Math.min(width - 30, 600);
    const cx = (width - cw) / 2;

    availableJobs.forEach(job => {
      const isLocked = state.energy < job.energy;
      const statsText = `💰 +$${job.money} | ⚡ -${job.energy} | 😰 +${job.stress} | 😔 -${Math.abs(job.mood)}`;

      const card = UIFactory.createActionCard(
        this, cx, yOffset, cw, cardH,
        job.icon, job.name, job.desc, statsText,
        isLocked,
        () => this.doJob(job)
      );

      const bonusTx = this.add.text(60, cardH - 22, job.bonusText || '', {
        fontFamily: 'Arial', fontSize: '10px', color: '#fb8500', fontStyle: 'italic'
      });
      card.add(bonusTx);

      this.cardsContainer.add(card);

      if (isLocked) {
        const errorTx = this.add.text(cx + cw - 12, yOffset + cardH - 20, `Нужно ${job.energy}⚡`, {
          fontFamily: 'Arial', fontSize: '10px', color: '#ff7a8f'
        }).setOrigin(1, 0.5);
        this.cardsContainer.add(errorTx);
      }

      yOffset += cardH + 10;
    });

    if (availableJobs.length === 0) {
      this.add.text(width / 2, 186, 'Нет доступных подработок', {
        fontFamily: 'Arial', fontSize: '14px', color: '#777'
      }).setOrigin(0.5);
    }
    
    const startY = 106;
    const viewportHeight = height - 188;

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, startY, width, viewportHeight);
    this.cardsContainer.setMask(maskRect.createGeometryMask());

    const dragZone = this.add.zone(width / 2, startY + viewportHeight / 2, width, viewportHeight).setInteractive();
    let dragStartY = 0;
    let cardStartY = 0;
    
    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      cardStartY = this.cardsContainer.y;
    });

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const dy = pointer.y - dragStartY;
      let newY = cardStartY + dy;
      
      if (newY > 106) newY = 106;
      const minY = 106 - Math.max(0, yOffset - viewportHeight);
      if (newY < minY) newY = minY; 
      
      this.cardsContainer.y = newY;
    });

    this.input.on('wheel', (_pointer: unknown, _go: unknown, _dx: number, dy: number) => {
      const minY = 106 - Math.max(0, yOffset - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(this.cardsContainer.y - dy * 0.35, minY, 106);
    });
  }

  private doJob(job: JobDef) {
    const mgr = GameStateManager.getInstance();
    mgr.applyActionEffects(job.energy, {
      money: job.money,
      mood: job.mood,
      stress: job.stress
    });

    mgr.logEvent(`Отработал смену: ${job.name} (+$${job.money})`);

    const titleText = `Заработано $${job.money}`;
    const subText = job.feedback || 'День прошел тяжело.';
    UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.cameras.main.height - 100, titleText, subText);
    
    this.time.delayedCall(1200, () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}

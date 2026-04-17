import { I18n } from '../i18n/I18n';
import { GameStateManager } from '../core/GameStateManager';
import { QuestManager } from '../core/QuestManager';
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
  { id: 'job_fastfood', name: I18n.t('Касса фастфуда'), desc: 'Смена ради выживания: тяжело, но это реальные деньги в начале пути.', icon: '🍔', minStage: 1, energy: 25, money: 24, stress: 10, mood: -10, bonusText: 'Оплачивает базовые расходы', feedback: I18n.t('Смена кончилась. Минимум закрыт, сил почти нет.') },
  { id: 'job_waiter', name: I18n.t('Официант'), desc: 'Подносы, чаевые, стресс. Деньги лучше, чем на кассе.', icon: '🍽️', minStage: 1, energy: 32, money: 34, stress: 15, mood: -14, bonusText: 'Стабильно кормит в фазах 1-2', feedback: I18n.t('Ноги гудят, но бюджет на неделю стал реальнее.') },
  { id: 'job_loader', name: I18n.t('Грузчик на складе'), desc: 'Тяжелая смена, зато быстрый доход на бит и аренду.', icon: '📦', minStage: 1, energy: 45, money: 42, stress: 8, mood: -20, bonusText: 'Тяжело, но выгодно в начале', feedback: I18n.t('Спина устала, зато хватит на следующий студийный шаг.') },
  { id: 'job_manager_assistant', name: I18n.t('Офисный ассистент'), desc: 'Таблицы, дедлайны, кофе. Денег больше, чем вдохновения.', icon: '🏢', minStage: 2, energy: 24, money: 52, stress: 18, mood: -10, bonusText: 'Надёжный способ закрыть ренту', feedback: I18n.t('Отсидел весь день в офисе. Креатива ноль, бюджет плюс.') },
  { id: 'job_mix_track', name: I18n.t('Сведение начинающим'), desc: 'Чужие сырые дорожки, но оплата ощутимая.', icon: '🎛️', minStage: 2, energy: 27, money: 68, stress: 10, mood: -6, bonusText: 'Доход + опыт ремесла', feedback: I18n.t('Уши устали, но бюджет стал заметно увереннее.') },
  { id: 'job_ghostwriter', name: I18n.t('Гост-райтинг'), desc: 'Пишешь хиты не себе. Деньги хорошие, осадок остаётся.', icon: '🎵', minStage: 2, energy: 32, money: 82, stress: 8, mood: -14, bonusText: 'Помогает пережить дефицит', feedback: I18n.t('Отдал панчи другому артисту. Больно, но оплачено.') },
  { id: 'job_realtor', name: I18n.t('Колл-центр'), desc: 'Нервы на максимум, оплата тоже.', icon: '📞', minStage: 2, energy: 36, money: 96, stress: 25, mood: -20, bonusText: 'Почти экстренный заработок', feedback: I18n.t('Деньги неплохие, но смена получилась очень тяжелой.') },
  { id: 'job_studio_engineer', name: I18n.t('Студийный Звукарь'), desc: 'Работаешь с чужим материалом, зато на проф студии. Платят отлично.', icon: '🎧', minStage: 3, energy: 38, money: 180, stress: 15, mood: -8, bonusText: 'Высокий стабильный доход', feedback: I18n.t('Голова квадратная от чужих вокалов, но долгов теперь меньше.') },
  { id: 'job_ghost_producer', name: I18n.t('Гост-Продюсер'), desc: 'Пишешь сильные биты для поп-звёзд без указания авторства.', icon: '🎹', minStage: 3, energy: 45, money: 400, stress: 22, mood: -15, bonusText: 'Большой доход, но бьёт по самолюбию', feedback: I18n.t('Твой трек играет везде, но никто не знает, что это ты. Зато гонорар высокий.') },
  { id: 'job_stage4_club', name: I18n.t('Хост мероприятий'), desc: 'Твой статус уже позволяет просить приличные гонорары за короткое выступление.', icon: '🕴️', minStage: 4, energy: 40, money: 900, stress: 20, mood: -10, bonusText: 'Дорогая рутина', feedback: I18n.t('Отыграл на закрытом событии. Скучно, но гонорар высокий.') },
  { id: 'job_stage4_feat', name: I18n.t('Коммерческий фит'), desc: 'Пишешь куплеты для рекламных кампаний крупных брендов.', icon: '📣', minStage: 4, energy: 50, money: 1400, stress: 28, mood: -20, bonusText: 'Быстрый контракт', feedback: I18n.t('Записал рекламный куплет. Теперь можно купить топовый майк.') },
  { id: 'job_stage5_invest', name: I18n.t('Каталог роялти'), desc: 'Команда собирает выплаты и лицензии по старым релизам.', icon: '📈', minStage: 5, energy: 20, money: 8000, stress: 35, mood: -5, bonusText: 'Доход от каталога', feedback: I18n.t('Финансовый отдел прислал отчет. Старые треки снова принесли доход.') }
];

export default class WorkPanel extends BasePanel {
  private cardsContainer!: Phaser.GameObjects.Container;
  private listStartY = 148;
  private shiftInProgress = false;

  constructor() {
    super('WorkPanel', 'ЧТОБЫ ВЫЖИТЬ');
    this.isActionsAutoRendered = false; // We render jobs natively
  }

  init() {
    this.shiftInProgress = false;
  }

  create() {
    super.create();
    this.applyWorkBackground();
    
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const weeklyCost = gsm.getWeeklyLivingCost();

    const infoY1 = Math.round(height * 0.088);
    const infoY2 = Math.round(height * 0.112);
    this.add.text(width / 2, infoY1, I18n.t(`Еженедельные расходы: $${weeklyCost}${state.livingCostDebt > 0 ? ` | Долг: $${state.livingCostDebt}` : ''}`), {
      fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 10, 13)}px`, color: state.livingCostDebt > 0 ? '#ff8fab' : '#9ad1ff', align: 'center'
    }).setOrigin(0.5);

    if (gsm.isBurnoutActive(state)) {
      this.add.text(width / 2, infoY2, I18n.t('🔥 Выгорание активно: эффективность работы -30%'), {
        fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 10, 13)}px`, color: '#ff9f6e', align: 'center', fontStyle: 'bold'
      }).setOrigin(0.5);
    }

    this.listStartY = gsm.isBurnoutActive(state) ? infoY2 + 18 : infoY1 + 18;
    this.cardsContainer = this.add.container(0, this.listStartY);
    this.buildJobs(width, height, this.listStartY);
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

  private buildJobs(width: number, height: number, startY: number) {
    this.cardsContainer.removeAll(true);
    const state = GameStateManager.getInstance().getState();
    let yOffset = 0;
    const cardH = Phaser.Math.Clamp(Math.round(height * 0.15), 118, 146);
    const cardGap = 10;

    const availableJobs = JOBS.filter(job => state.stage >= job.minStage);
    const cw = Math.min(width - 30, 600);
    const cx = (width - cw) / 2;

    availableJobs.forEach(job => {
      const tuned = this.getJobOutcome(job, state.stage, state.stress > GameStateManager.BURNOUT_STRESS_THRESHOLD);
      const isLocked = state.energy < tuned.energy;
      const card = this.createJobCard(cx, yOffset, cw, cardH, job, tuned, isLocked, () => this.doJob(job));

      this.cardsContainer.add(card);

      if (isLocked) {
        const errorTx = this.add.text(cx + cw - 12, yOffset + cardH - 20, I18n.t(`Нужно ${tuned.energy}⚡`), {
          fontFamily: 'Arial', fontSize: '10px', color: '#ff7a8f'
        }).setOrigin(1, 0.5);
        this.cardsContainer.add(errorTx);
      }

      yOffset += cardH + cardGap;
    });

    const contentHeight = Math.max(0, yOffset - cardGap);

    if (availableJobs.length === 0) {
      this.add.text(width / 2, startY + 80, I18n.t('Нет доступных подработок'), {
        fontFamily: 'Arial', fontSize: '14px', color: '#777'
      }).setOrigin(0.5);
    }
    
    const viewportHeight = Math.max(140, height - startY - 88);
    const centeredStartY = contentHeight > 0 && contentHeight < viewportHeight
      ? startY + Math.round((viewportHeight - contentHeight) / 2)
      : startY;
    this.cardsContainer.y = centeredStartY;

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, startY, width, viewportHeight);
    this.cardsContainer.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let cardStartY = 0;
    let dragActive = false;

    const inViewport = (y: number) => y >= startY && y <= startY + viewportHeight;
    const onPointerDown = (pointer: Phaser.Input.Pointer) => {
      dragActive = inViewport(pointer.y);
      dragStartY = pointer.y;
      cardStartY = this.cardsContainer.y;
    };

    const onPointerMove = (pointer: Phaser.Input.Pointer) => {
      if (!dragActive || !pointer.isDown) return;
      const dy = pointer.y - dragStartY;
      if (Math.abs(dy) < 4) {
        return;
      }
      let newY = cardStartY + dy;
      
      if (newY > centeredStartY) newY = centeredStartY;
      const minY = centeredStartY - Math.max(0, contentHeight - viewportHeight);
      if (newY < minY) newY = minY; 
      
      this.cardsContainer.y = newY;
    };

    const onPointerUp = () => {
      dragActive = false;
    };

    this.input.on('pointerdown', onPointerDown);
    this.input.on('pointermove', onPointerMove);
    this.input.on('pointerup', onPointerUp);

    this.input.on('wheel', (_pointer: unknown, _go: unknown, _dx: number, dy: number) => {
      const minY = centeredStartY - Math.max(0, contentHeight - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(this.cardsContainer.y - dy * 0.35, minY, centeredStartY);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', onPointerDown);
      this.input.off('pointermove', onPointerMove);
      this.input.off('pointerup', onPointerUp);
    });
  }

  private createJobCard(
    x: number,
    y: number,
    w: number,
    h: number,
    job: JobDef,
    tuned: { money: number; energy: number; stress: number; mood: number },
    isLocked: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const bg = this.add.graphics();

    const renderCard = (hovered: boolean) => {
      bg.clear();
      const fill = isLocked ? 0x12131d : hovered ? 0x231d33 : 0x1a1525;
      const alpha = isLocked ? 0.62 : 0.95;
      const stroke = isLocked ? 0x4c4658 : hovered ? 0xe0aaff : 0x9d4edd;
      const strokeAlpha = isLocked ? 0.45 : hovered ? 0.95 : 0.5;
      bg.fillStyle(fill, alpha);
      bg.fillRoundedRect(0, 0, w, h, 12);
      bg.lineStyle(1.5, stroke, strokeAlpha);
      bg.strokeRoundedRect(0, 0, w, h, 12);
    };

    renderCard(false);

    const icon = this.add.text(28, h / 2, job.icon, {
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.31), 28, 40)}px`
    }).setOrigin(0.5);

    const title = this.add.text(62, 14, job.name, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.18), 17, 23)}px`,
      color: isLocked ? '#9f9ab5' : '#ffffff',
      fontStyle: 'bold',
    });

    const desc = this.add.text(62, 44, job.desc, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.12), 12, 15)}px`,
      color: isLocked ? '#8a85a2' : '#b9b6cf',
      wordWrap: { width: w - 74 },
    });

    const moodToken = tuned.mood > 0 ? `+${tuned.mood}` : `${tuned.mood}`;
    const stats = this.add.text(62, h - 14, `+$${tuned.money} • -${tuned.energy}⚡ • +${tuned.stress}😰 • ${moodToken}🙂`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.12), 12, 15)}px`,
      color: isLocked ? '#8f88a0' : '#9fffc0',
      fontStyle: 'bold',
    }).setOrigin(0, 1);

    container.add([bg, icon, title, desc, stats]);

    if (!isLocked) {
      const zone = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => renderCard(true));
      zone.on('pointerout', () => renderCard(false));
      zone.on('pointerdown', onClick);
      container.add(zone);
    }

    return container;
  }

  private getJobOutcome(job: JobDef, stage: number, burnoutActive: boolean): { money: number; energy: number; stress: number; mood: number } {
    const stageDelta = Math.max(0, stage - 1);
    const burnoutMult = burnoutActive ? GameStateManager.BURNOUT_WORK_MULTIPLIER : 1;
    const money = Math.round(job.money * (1 + stageDelta * 0.28) * burnoutMult);
    const energy = Math.max(10, job.energy - stageDelta * 2);
    const stress = Math.max(2, Math.round(job.stress - stageDelta * 1.4));
    const mood = job.mood < 0
      ? Math.round(job.mood * Math.max(0.65, 1 - stageDelta * 0.07))
      : job.mood;

    return { money, energy, stress, mood };
  }

  private doJob(job: JobDef) {
    if (this.shiftInProgress) {
      return;
    }

    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();
    const tuned = this.getJobOutcome(job, state.stage, mgr.isBurnoutActive(state));

    if (state.energy < tuned.energy) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 95,
        I18n.t('СМЕНА НЕДОСТУПНА'),
        I18n.t(`Нужно ${tuned.energy}⚡, сейчас только ${state.energy}⚡.`),
        true,
      );
      return;
    }

    // Set flag immediately to prevent double-click
    this.shiftInProgress = true;

    this.playShiftSequence(job, tuned, () => {
      // Quest tracking: a completed shift counts toward job-related quests.
      QuestManager.getInstance().incrementCounter('jobs_done', 1);

      const dayEnded = mgr.applyActionEffects(tuned.energy, {
        money: tuned.money,
        mood: tuned.mood,
        stress: tuned.stress
      }, { context: 'work', ignoreBurnoutPenalty: true });

      mgr.logEvent(`Отработал смену: ${job.name} (+$${tuned.money})`);

      const report = this.buildShiftReport(tuned);
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 100,
        I18n.t(`Смена закрыта: +$${tuned.money}`),
        report,
      );

      this.time.delayedCall(1250, () => {
        this.shiftInProgress = false;
        if (dayEnded) {
          this.scene.stop();
          return;
        }
        this.scene.stop();
        this.scene.resume('HubScene');
      });
    });
  }

  private playShiftSequence(
    job: JobDef,
    tuned: { money: number; energy: number; stress: number; mood: number },
    onComplete: () => void,
  ) {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const shiftHours = this.getShiftHours(tuned.energy);

    const overlay = this.add.rectangle(0, 0, width, height, 0x04050d, 0.66)
      .setOrigin(0)
      .setDepth(60)
      .setInteractive();

    const panel = this.add.rectangle(width / 2, height / 2, Math.min(width - 24, 420), 132, 0x121529, 0.98)
      .setStrokeStyle(1.5, 0x6f7dc9, 0.85)
      .setDepth(61);

    const title = this.add.text(width / 2, height / 2 - 36, `${job.icon} ${job.name}`, {
      fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(62);

    const status = this.add.text(width / 2, height / 2 - 8, I18n.t(`Смена ~${shiftHours}ч началась...`), {
      fontFamily: 'Arial', fontSize: '12px', color: '#9ad1ff', align: 'center'
    }).setOrigin(0.5).setDepth(62);

    const progressBg = this.add.rectangle(width / 2, height / 2 + 20, 220, 12, 0x26304d, 0.95)
      .setOrigin(0.5)
      .setDepth(62);
    const progressFill = this.add.rectangle(width / 2 - 110, height / 2 + 20, 8, 12, 0x7de2d1, 1)
      .setOrigin(0, 0.5)
      .setDepth(63);

    const cleanup = () => {
      overlay.destroy();
      panel.destroy();
      title.destroy();
      status.destroy();
      progressBg.destroy();
      progressFill.destroy();
    };

    this.tweens.add({
      targets: progressFill,
      width: 220,
      duration: 950,
      ease: 'Sine.InOut',
      onUpdate: () => {
        const p = Phaser.Math.Clamp(progressFill.width / 220, 0, 1);
        if (p > 0.38 && p < 0.72) {
          status.setText(I18n.t('Пик нагрузки... держишь темп.'));
        } else if (p >= 0.72) {
          status.setText(I18n.t('Смена завершается, касса закрывается...'));
        }
      },
      onComplete: () => {
        cleanup();
        onComplete();
      },
    });
  }

  private getShiftHours(energyCost: number): number {
    return Phaser.Math.Clamp(Math.round(energyCost / 4), 4, 12);
  }

  private buildShiftReport(tuned: { money: number; energy: number; stress: number; mood: number }): string {
    const strain = tuned.stress >= 16 ? I18n.t('Сильно вымотался.') : tuned.stress >= 10 ? I18n.t('Нагрузка ощутимая.') : I18n.t('Смена прошла ровно.');
    const emotion = tuned.mood <= -16 ? I18n.t('Настроение просело.') : tuned.mood <= -10 ? I18n.t('Эмоционально тяжеловато.') : I18n.t('Настроение под контролем.');
    const burnoutHint = GameStateManager.getInstance().isBurnoutActive()
      ? ` ${I18n.t('Выгорание режет доход на 30%.')}`
      : '';
    return I18n.t('{strain} {emotion} Итог: +${money}, -{energy}⚡.{burnoutHint}', {
      strain,
      emotion,
      money: tuned.money,
      energy: tuned.energy,
      burnoutHint,
    });
  }
}

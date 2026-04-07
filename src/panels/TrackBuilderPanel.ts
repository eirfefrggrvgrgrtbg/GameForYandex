/**
 * TrackBuilderPanel — explicit 5-step studio pipeline.
 * 1) Lyrics -> 2) Beat -> 3) Vocals -> 4) Mix&Master -> 5) Release/Promo
 */
import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { TrackComponents } from '../data/TrackConfig';
import { TrackManager } from '../core/TrackManager';
import { UIFactory } from '../ui/UIFactory';

interface StepOption {
  label: string;
  cost: number;
  energyCost: number;
  baseQuality: number;
  desc: string;
  minSkillLevel?: number;
}

interface BuildStep {
  title: string;
  icon: string;
  skillKey?: keyof PlayerState['skills'];
  options: StepOption[];
}

const SKILL_LABELS: Record<keyof PlayerState['skills'], string> = {
  text: 'Текст',
  flow: 'Флоу',
  beatmaking: 'Биты',
  mixing: 'Сведение',
  visual: 'Визуал',
  promotion: 'Промо',
  performance: 'Лайв',
  schoolStudy: 'Учёба',
};

const STEPS: BuildStep[] = [
  {
    title: 'НАПИСАТЬ ТЕКСТ',
    icon: '✍️',
    skillKey: 'text',
    options: [
      { label: 'Черновик сам', cost: 0, energyCost: 16, baseQuality: 0, desc: 'Сильно зависит от твоего навыка текста.' },
      { label: 'Доработка с референсами', cost: 18, energyCost: 22, baseQuality: 24, desc: 'Чуть стабильнее, но уходит больше времени.' },
      { label: 'Гострайтер', cost: 85, energyCost: 6, baseQuality: 68, desc: 'Быстрый и качественный текст, но дорого.' },
    ],
  },
  {
    title: 'СДЕЛАТЬ / КУПИТЬ БИТ',
    icon: '🎹',
    skillKey: 'beatmaking',
    options: [
      { label: 'Сделать бит самому', cost: 0, energyCost: 22, baseQuality: 0, desc: 'Качество зависит от навыка битмейкинга.' },
      { label: 'Купить лизинг', cost: 25, energyCost: 6, baseQuality: 48, desc: 'Базовый бит. Для школьника это уже ощутимо.' },
      { label: 'Эксклюзивный бит', cost: 100, energyCost: 6, baseQuality: 80, desc: 'Серьёзный звук за серьёзные деньги.' },
    ],
  },
  {
    title: 'ЗАПИСАТЬ ВОКАЛ',
    icon: '🎤',
    skillKey: 'flow',
    options: [
      { label: 'Домашний дубль', cost: 0, energyCost: 18, baseQuality: 0, desc: 'Качество читки зависит от твоего флоу.' },
      { label: 'Аренда будки', cost: 45, energyCost: 12, baseQuality: 60, desc: 'Чище звук, меньше ошибок.' },
      { label: 'Профи-студия', cost: 130, energyCost: 10, baseQuality: 84, desc: 'Топовый вокал и контроль дублей.', minSkillLevel: 3 },
    ],
  },
  {
    title: 'СВЕДЕНИЕ И МАСТЕРИНГ',
    icon: '🎚️',
    skillKey: 'mixing',
    options: [
      { label: 'Свести самому', cost: 0, energyCost: 20, baseQuality: 0, desc: 'Качество зависит от навыка сведения.' },
      { label: 'Онлайн мастеринг', cost: 30, energyCost: 5, baseQuality: 48, desc: 'Быстрое компромиссное качество.' },
      { label: 'Инженер по сведению', cost: 110, energyCost: 0, baseQuality: 80, desc: 'Лучший финальный звук.' },
    ],
  },
  {
    title: 'РЕЛИЗ / ПРОМО',
    icon: '📣',
    skillKey: 'promotion',
    options: [
      { label: 'Органика', cost: 0, energyCost: 0, baseQuality: 15, desc: 'Без бюджета: только алгоритмы и фанаты.' },
      { label: 'Продвижение руками', cost: 0, energyCost: 16, baseQuality: 35, desc: 'Посты, шорты, комьюнити, много времени.' },
      { label: 'Таргет-реклама', cost: 70, energyCost: 0, baseQuality: 62, desc: 'Стабильный прирост охвата и просмотров.' },
      { label: 'Промо-агентство', cost: 190, energyCost: 0, baseQuality: 90, desc: 'Максимальный рывок на старте релиза.', minSkillLevel: 2 },
    ],
  },
];

export default class TrackBuilderPanel extends Phaser.Scene {
  private step = 0;
  private choices: number[] = [];
  private trackNameDraft = '';
  private isEditingTrackName = false;
  private nameError = '';
  private resizeBound = false;

  get totalCost(): number {
    const stage = GameStateManager.getInstance().getState().stage;
    return this.getTotalCostForStage(stage);
  }

  get totalEnergy(): number {
    return this.choices.reduce((sum, optionIdx, stepIdx) => sum + STEPS[stepIdx].options[optionIdx].energyCost, 0);
  }

  private getStageCostMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const multipliers: Record<number, number> = {
      1: 1,
      2: 1.08,
      3: 1.75,
      4: 2.7,
      5: 4.2,
    };
    return multipliers[stageLevel] ?? 4.2;
  }

  private getOptionCostForStage(baseCost: number, stage: number): number {
    if (baseCost <= 0) {
      return 0;
    }
    const scaled = baseCost * this.getStageCostMultiplier(stage);
    return Math.max(1, Math.round(scaled / 5) * 5);
  }

  private getTotalCostForStage(stage: number): number {
    return this.choices.reduce((sum, optionIdx, stepIdx) => {
      const baseCost = STEPS[stepIdx].options[optionIdx].cost;
      return sum + this.getOptionCostForStage(baseCost, stage);
    }, 0);
  }

  constructor() {
    super('TrackBuilderPanel');
  }

  init() {
    this.step = 0;
    this.choices = [];
    this.trackNameDraft = TrackManager.getInstance().generateTrackName();
    this.isEditingTrackName = false;
    this.nameError = '';
    this.resizeBound = false;
  }

  create() {
    const debt = GameStateManager.getInstance().getCreativeDebtSnapshot();
    if (debt.blocked) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 95,
        'ТВОРЧЕСТВО ЗАБЛОКИРОВАНО',
        `Сначала погаси долг за жильё: $${debt.debt}.`,
        true,
      );
      this.time.delayedCall(800, () => this.closeToStudio());
      return;
    }

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.input.keyboard?.on('keydown', this.onTrackNameKeyDown, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.input.keyboard?.off('keydown', this.onTrackNameKeyDown, this);
        this.resizeBound = false;
      });
    }

    this.renderStep();
  }

  private onTrackNameKeyDown(event: KeyboardEvent) {
    if (this.step !== STEPS.length || !this.isEditingTrackName) {
      return;
    }

    if (event.key === 'Enter') {
      this.isEditingTrackName = false;
      this.renderStep();
      return;
    }

    if (event.key === 'Escape') {
      this.isEditingTrackName = false;
      this.renderStep();
      return;
    }

    if (event.key === 'Backspace') {
      this.trackNameDraft = this.trackNameDraft.slice(0, -1);
      this.renderStep();
      return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    if (event.key.length === 1 && this.trackNameDraft.length < 30) {
      this.trackNameDraft += event.key;
      this.renderStep();
    }
  }

  private normalizeTrackName(value: string): string {
    return value.replace(/\s+/g, ' ').trim().slice(0, 30);
  }

  private openNativeNamePrompt() {
    const typed = window.prompt('Введите название трека', this.trackNameDraft);
    if (typed === null) {
      return;
    }
    this.trackNameDraft = this.normalizeTrackName(typed);
    this.renderStep();
  }

  private renderStep() {
    this.children.removeAll(true);

    const { width, height } = this.cameras.main;
    const state = GameStateManager.getInstance().getState();

    this.add.rectangle(0, 0, width, height, 0x000000, 0.92).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xff8844).setOrigin(0.5, 0);

    this.add.text(width / 2, 18, '🎵 СТУДИЙНАЯ СЕССИЯ', {
      font: 'bold 18px Arial', color: '#ff8844'
    }).setOrigin(0.5);

    const totalDots = STEPS.length + 1;
    for (let i = 0; i < totalDots; i++) {
      const done = i < this.step;
      const active = i === this.step;
      const color = done ? 0x00e676 : active ? 0xff8844 : 0x333355;
      this.add.circle(width / 2 - (totalDots - 1) * 16 + i * 32, 44, 7, color);
    }

    if (this.step < STEPS.length) {
      this.renderChoiceStep(width, height, state);
    } else {
      this.renderConfirmStep(width, height, state);
    }

    this.add.rectangle(width / 2, height - 28, width, 36, 0x111122).setOrigin(0.5);
    this.add.text(
      width / 2,
      height - 28,
      `План: -$${this.totalCost} | -${this.totalEnergy}⚡   ||   Сейчас: $${state.money} | ${state.energy}⚡`,
      { font: '11px monospace', color: '#aaaacc' }
    ).setOrigin(0.5);
  }

  private renderChoiceStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    const stepData = STEPS[this.step];
    const stage = state.stage;
    const cw = Math.min(width - 20, 640);
    const cx = (width - cw) / 2;

    this.add.text(width / 2, 68, `ШАГ ${this.step + 1}/5: ${stepData.icon} ${stepData.title}`, {
      font: 'bold 20px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    if (stepData.skillKey) {
      const level = state.skills[stepData.skillKey].level;
      this.add.text(width / 2, 92, `${SKILL_LABELS[stepData.skillKey]} ур. ${level}`, {
        font: '13px Arial', color: '#8fb8ff'
      }).setOrigin(0.5);
    }

    const startY = 120;
    const rowH = 98;

    stepData.options.forEach((opt, index) => {
      const y = startY + index * rowH;
      const blockers = this.getOptionBlockers(opt, stepData.skillKey, state, this.step, stage);
      const canPick = blockers.length === 0;
      const scaledCost = this.getOptionCostForStage(opt.cost, stage);

      const card = this.add.rectangle(width / 2, y + 40, cw, rowH - 8, canPick ? 0x1a1a2e : 0x111111)
        .setOrigin(0.5)
        .setStrokeStyle(2, canPick ? 0x445566 : 0x2a2a2a);

      this.add.text(cx + 12, y + 10, opt.label, {
        font: 'bold 15px Arial', color: canPick ? '#ffffff' : '#6d6d6d'
      });

      const qualityLabel = opt.baseQuality > 0
        ? `База качества: ${opt.baseQuality}`
        : `Скилл-зависимо: ${stepData.skillKey ? SKILL_LABELS[stepData.skillKey] : 'навык'}`;
      this.add.text(cx + 12, y + 32, qualityLabel, {
        font: '12px Arial', color: canPick ? '#9ee493' : '#5b5b5b'
      });

      this.add.text(cx + 12, y + 50, opt.desc, {
        font: '11px Arial', color: canPick ? '#8b8ba8' : '#4f4f4f'
      });

      const costLabel = `${scaledCost > 0 ? `-$${scaledCost}` : 'Бесплатно'}${opt.energyCost > 0 ? ` | -${opt.energyCost}⚡` : ''}`;
      this.add.text(cx + cw - 10, y + 10, costLabel, {
        font: '12px Arial', color: canPick ? '#ffcc44' : '#6f6740'
      }).setOrigin(1, 0);

      if (!canPick) {
        this.add.text(cx + cw - 10, y + 52, blockers[0], {
          font: '11px Arial', color: '#ff6688', align: 'right'
        }).setOrigin(1, 0);
      }

      if (canPick) {
        card.setInteractive({ useHandCursor: true });
        card.on('pointerover', () => card.setStrokeStyle(2, 0xff8844));
        card.on('pointerout', () => card.setStrokeStyle(2, 0x445566));
        card.on('pointerdown', () => {
          this.choices.push(index);
          this.step += 1;
          this.renderStep();
        });
      }
    });

    this.renderFooterNav(width, height);
  }

  private renderConfirmStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    const cw = Math.min(width - 20, 640);
    const cx = (width - cw) / 2;
    const stage = state.stage;
    const totalCost = this.getTotalCostForStage(stage);

    this.add.text(width / 2, 66, 'ШАГ 5/5: ✅ ПОДТВЕРДИТЬ РЕЛИЗ', {
      font: 'bold 20px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, 220, cw, 300, 0x121224, 0.95)
      .setOrigin(0.5)
      .setStrokeStyle(1.5, 0x3f3f66, 0.9);

    this.add.text(cx + 16, 92, 'Выбранная цепочка:', {
      font: 'bold 14px Arial', color: '#b6b6df'
    });

    STEPS.forEach((stepData, idx) => {
      const selected = stepData.options[this.choices[idx]];
      const y = 126 + idx * 45;
      const scaledCost = this.getOptionCostForStage(selected.cost, stage);
      this.add.text(cx + 16, y, `${idx + 1}. ${stepData.icon} ${selected.label}`, {
        font: '13px Arial', color: '#ffffff'
      });
      this.add.text(cx + cw - 14, y, `-$${scaledCost} | -${selected.energyCost}⚡`, {
        font: '12px monospace', color: '#ffcc66'
      }).setOrigin(1, 0);
    });

    const normalizedName = this.normalizeTrackName(this.trackNameDraft);
    const canRelease = state.money >= totalCost && state.energy >= this.totalEnergy && normalizedName.length > 0;

    this.add.text(cx + 16, 322, 'Название трека (обязательно):', {
      font: '12px Arial', color: '#b6b6df'
    });

    const nameField = this.add.rectangle(width / 2, 350, cw - 32, 40, 0x0c0c18, 0.95)
      .setOrigin(0.5)
      .setStrokeStyle(2, this.isEditingTrackName ? 0xff8844 : 0x3f3f66, 1);

    const caret = this.isEditingTrackName && Math.floor(this.time.now / 350) % 2 === 0 ? '|' : '';
    const shownName = (normalizedName || 'Нажми, чтобы ввести название') + caret;
    this.add.text(cx + 20, 350, shownName, {
      font: '14px Arial',
      color: normalizedName ? '#ffffff' : '#6f6f84',
    }).setOrigin(0, 0.5);

    nameField.setInteractive({ useHandCursor: true });
    nameField.on('pointerdown', () => {
      this.isEditingTrackName = true;
      this.nameError = '';
      this.renderStep();
    });

    const mobileInputBtn = this.add.text(cx + cw - 18, 350, 'Ввод', {
      font: '12px Arial',
      color: '#0b0b0b',
      backgroundColor: '#ffb26b',
      padding: { x: 10, y: 6 },
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    mobileInputBtn.on('pointerdown', () => this.openNativeNamePrompt());

    const releaseBtn = this.add.text(width / 2, 405, '🚀 ВЫПУСТИТЬ ТРЕК', {
      font: 'bold 20px Arial',
      color: canRelease ? '#0b0b0b' : '#5c5c5c',
      backgroundColor: canRelease ? '#ff8844' : '#2f2f2f',
      padding: { x: 30, y: 16 },
    }).setOrigin(0.5);

    if (canRelease) {
      releaseBtn.setInteractive({ useHandCursor: true });
      releaseBtn.on('pointerdown', () => this.releaseTrack(normalizedName));
    } else {
      const reason = normalizedName.length === 0
        ? 'Введи название трека'
        : state.money < totalCost
          ? `Нужно $${totalCost}`
          : `Нужно ${this.totalEnergy}⚡`;
      this.add.text(width / 2, 448, reason, {
        font: '12px Arial', color: '#ff6688'
      }).setOrigin(0.5);
    }

    if (this.nameError) {
      this.add.text(width / 2, 470, this.nameError, {
        font: '12px Arial', color: '#ff6688'
      }).setOrigin(0.5);
    }

    this.renderFooterNav(width, height);
  }

  private renderFooterNav(width: number, height: number) {
    if (this.step > 0) {
      const back = this.add.text(20, height - 50, '← Назад', {
        font: '14px Arial', color: '#aaaaaa'
      }).setInteractive({ useHandCursor: true });
      back.on('pointerdown', () => {
        this.step -= 1;
        this.choices.pop();
        this.renderStep();
      });

      const cancel = this.add.text(width / 2, height - 50, 'Отмена', {
        font: '14px Arial', color: '#ff5555'
      }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      cancel.on('pointerdown', () => this.closeToStudio());
      return;
    }

    const cancel = this.add.text(20, height - 50, '← Отмена', {
      font: '14px Arial', color: '#ff5555'
    }).setInteractive({ useHandCursor: true });
    cancel.on('pointerdown', () => this.closeToStudio());
  }

  private closeToStudio() {
    this.scene.stop();
    this.scene.launch('StudioPanel');
  }

  private getOptionBlockers(
    option: StepOption,
    skillKey: keyof PlayerState['skills'] | undefined,
    state: ReturnType<typeof GameStateManager.prototype.getState>,
    stepIndex: number,
    stage: number,
  ): string[] {
    const blockers: string[] = [];
    const selectedBeforeStep = this.choices.reduce((sum, optionIdx, idx) => {
      if (idx >= stepIndex) {
        return sum;
      }
      const baseCost = STEPS[idx].options[optionIdx].cost;
      return sum + this.getOptionCostForStage(baseCost, stage);
    }, 0);
    const optionCost = this.getOptionCostForStage(option.cost, stage);

    if (state.money < selectedBeforeStep + optionCost) {
      blockers.push(`Нужно $${selectedBeforeStep + optionCost}`);
    }
    if (state.energy < this.totalEnergy + option.energyCost) {
      blockers.push(`Нужно ${this.totalEnergy + option.energyCost}⚡`);
    }
    if (option.minSkillLevel && skillKey) {
      const level = state.skills[skillKey].level;
      if (level < option.minSkillLevel) {
        blockers.push(`Нужен ${SKILL_LABELS[skillKey]} ур. ${option.minSkillLevel}`);
      }
    }

    return blockers;
  }

  private scoreFromStep(stepIndex: number, state: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const stepData = STEPS[stepIndex];
    const selectedOption = stepData.options[this.choices[stepIndex]];
    const skillLevel = stepData.skillKey ? state.skills[stepData.skillKey].level : 1;

    const base = selectedOption.baseQuality > 0 ? selectedOption.baseQuality : 18;
    const skillMultiplier = selectedOption.baseQuality > 0 ? 1.9 : 6.8;
    const variance = Phaser.Math.Between(-6, 10);
    const value = Math.round(base + skillLevel * skillMultiplier + variance);
    return Phaser.Math.Clamp(value, 1, 100);
  }

  private scorePromo(stepIndex: number, state: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const stepData = STEPS[stepIndex];
    const selectedOption = stepData.options[this.choices[stepIndex]];
    const promoSkill = state.skills.promotion.level;
    const variance = Phaser.Math.Between(-5, 8);
    const value = Math.round(selectedOption.baseQuality + promoSkill * 3.2 + variance);
    return Phaser.Math.Clamp(value, 5, 100);
  }

  private releaseTrack(trackName: string) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const normalizedName = this.normalizeTrackName(trackName);
    const totalCost = this.getTotalCostForStage(state.stage);

    if (!gsm.canDoCreativeActions()) {
      const debt = gsm.getCreativeDebtSnapshot();
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 95,
        'ТВОРЧЕСТВО ЗАБЛОКИРОВАНО',
        `Погаси долг за жильё: $${debt.debt}.`,
        true,
      );
      return;
    }

    if (!normalizedName) {
      this.nameError = 'Название не может быть пустым.';
      this.renderStep();
      return;
    }

    if (state.money < totalCost || state.energy < this.totalEnergy) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 95,
        'Недостаточно ресурсов',
        'Проверь бюджет и энергию перед релизом.',
        true,
      );
      return;
    }

    gsm.applyActionEffects(this.totalEnergy, { money: -totalCost });

    const components: TrackComponents = {
      lyricsQuality: this.scoreFromStep(0, state),
      beatQuality: this.scoreFromStep(1, state),
      recordingQuality: this.scoreFromStep(2, state),
      mixingQuality: this.scoreFromStep(3, state),
      promoScore: this.scorePromo(4, state),
      hasFeature: false,
      hasClip: false,
    };

    const skillLevels = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      flow: state.skills.flow.level,
      mixing: state.skills.mixing.level,
      promotion: state.skills.promotion.level,
    };

    const trackManager = TrackManager.getInstance();
    const { track, dropViews, reviewDueDay } = trackManager.releaseTrack(
      normalizedName,
      state.day,
      components,
      skillLevels,
      state.popularity,
      state.stage,
      state.premiumUpgrades.musicloudPro,
    );

    gsm.applyActionEffects(0, {
      mood: 2,
    });
    gsm.incrementReleases();

    this.scene.stop();
    this.scene.launch('TrackReleasePanel', { track, dropViews, reviewDueDay });
  }
}

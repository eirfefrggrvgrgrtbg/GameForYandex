import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { TrackComponents, getMoodBoostByCriticScore } from '../data/TrackConfig';
import { TrackManager } from '../core/TrackManager';
import { UIFactory } from '../ui/UIFactory';
import { EquipmentId, EQUIPMENT_ITEMS } from '../data/EquipmentConfig';
import { calcFeatArtistCutPercent, calcFeatSynergyPercent } from '../data/FeatArtistsConfig';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

type TrackBuildSkillKey = Exclude<keyof PlayerState['skills'], 'schoolStudy'>;

interface StageOption {
  label: string;
  cost: number;
  baseQuality: number;
  desc: string;
  minSkillLevel?: number;
  reqItem?: EquipmentId;
  isFeatCatalog?: boolean;
}

interface BuildStage {
  id: string;
  title: string;
  subtitle: string;
  skillKey?: TrackBuildSkillKey;
  accentColor: number;
  bgGradient: [number, number];
  icon: string;
  options: StageOption[];
}

const BUILD_STAGES: BuildStage[] = [
  {
    id: 'beat',
    title: I18n.t('БИТ'),
    subtitle: I18n.t('Выбери основу трека'),
    skillKey: 'beatmaking',
    accentColor: 0xff3366,
    bgGradient: [0x1a0a0f, 0x2d1319],
    icon: '🔥',
    options: [
      { label: I18n.t('Сделать самому'), cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: I18n.t('Крутой бит самому'), cost: 0, baseQuality: 35, desc: 'Жирный звук', reqItem: 'midi_controller' },
      { label: I18n.t('Лизинг бита'), cost: 25, baseQuality: 48, desc: 'Готовый бит' },
      { label: I18n.t('Эксклюзив'), cost: 100, baseQuality: 80, desc: 'Лучший звук на рынке', minSkillLevel: 2 },
    ]
  },
  {
    id: 'lyrics',
    title: I18n.t('ТЕКСТ'),
    subtitle: I18n.t('Напиши рифмы'),
    skillKey: 'text',
    accentColor: 0x33ccff,
    bgGradient: [0x0a1419, 0x13232d],
    icon: '✍️',
    options: [
      { label: I18n.t('Написать самому'), cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: I18n.t('С референсами'), cost: 0, baseQuality: 24, desc: 'Помогает рифмовать', reqItem: 'lyric_notebook' },
      { label: I18n.t('Купить хук'), cost: 18, baseQuality: 24, desc: 'Платный кусок текста' },
      { label: I18n.t('Гострайтер'), cost: 85, baseQuality: 68, desc: 'Профи напишет', minSkillLevel: 2 },
    ]
  },
  {
    id: 'vocal',
    title: I18n.t('ВОКАЛ'),
    subtitle: I18n.t('Запиши голос'),
    skillKey: 'flow',
    accentColor: 0x66ff33,
    bgGradient: [0x0f1a0a, 0x1a2d13],
    icon: '🎤',
    options: [
      { label: I18n.t('Встроенный микро'), cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: I18n.t('Плотный вокал'), cost: 0, baseQuality: 45, desc: 'Аппаратура тащит', reqItem: 'vocal_chain' },
      { label: I18n.t('Чистый звук'), cost: 0, baseQuality: 60, desc: 'Полная изоляция', reqItem: 'booth_curtain' },
      { label: I18n.t('Аренда будки'), cost: 45, baseQuality: 60, desc: 'Профессионально' },
      { label: I18n.t('Профи-студия'), cost: 130, baseQuality: 84, desc: 'Идеальная запись', minSkillLevel: 3 },
    ]
  },
  {
    id: 'feat',
    title: I18n.t('ФИТ'),
    subtitle: I18n.t('Соло или с гостем?'),
    accentColor: 0xaa33ff,
    bgGradient: [0x14091a, 0x23132d],
    icon: '👥',
    options: [
      { label: I18n.t('Писать соло'), cost: 0, baseQuality: 0, desc: 'Только ты' },
      { label: I18n.t('Пригласить артиста'), cost: 0, baseQuality: 0, desc: 'Выбрать из каталога', isFeatCatalog: true },
    ]
  },
  {
    id: 'mixing',
    title: I18n.t('СВЕДЕНИЕ'),
    subtitle: I18n.t('Финальная обработка'),
    skillKey: 'mixing',
    accentColor: 0xffcc00,
    bgGradient: [0x1a1609, 0x2d2313],
    icon: '🎚️',
    options: [
      { label: I18n.t('Свести самому'), cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: I18n.t('Свой мастеринг'), cost: 0, baseQuality: 50, desc: 'Про-звук бесплатно', reqItem: 'mastering_suite' },
      { label: I18n.t('Онлайн мастеринг'), cost: 30, baseQuality: 48, desc: 'Автоматика' },
      { label: I18n.t('Профи-инженер'), cost: 110, baseQuality: 80, desc: 'Топовый звук', reqItem: 'mix_monitors' },
    ]
  },
  {
    id: 'promo',
    title: I18n.t('ПРОМО'),
    subtitle: I18n.t('Подготовь релиз'),
    skillKey: 'promotion',
    accentColor: 0xff5500,
    bgGradient: [0x1a0f09, 0x2d1913],
    icon: '📢',
    options: [
      { label: I18n.t('Органика'), cost: 0, baseQuality: 15, desc: 'Только алгоритмы' },
      { label: I18n.t('Промо руками'), cost: 0, baseQuality: 35, desc: 'Посты и сторис' },
      { label: I18n.t('Мощный контент'), cost: 0, baseQuality: 70, desc: 'Шикарная картинка', reqItem: 'promo_camera' },
      { label: I18n.t('Таргет-реклама'), cost: 70, baseQuality: 62, desc: 'Платный охват' },
      { label: I18n.t('Промо-агентство'), cost: 190, baseQuality: 90, desc: 'Максимум показов', minSkillLevel: 2 },
    ]
  }
];

interface TrackProgress {
  beat?: number;
  lyrics?: number;
  vocal?: number;
  feat?: number;
  mixing?: number;
  promo?: number;
}

interface FeatDealDraft {
  extraFee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
  artistCutDelta: number;
  labels: string[];
}

const EMPTY_FEAT_DEAL: FeatDealDraft = {
  extraFee: 0,
  qualityBonus: 0,
  promoBonus: 0,
  fanBoost: 0,
  artistCutDelta: 0,
  labels: [],
};

export default class TrackBuilderPanel extends Phaser.Scene {
  private currentStageIndex = 0;
  private trackProgress: TrackProgress = {};
  private featDeal: FeatDealDraft = { ...EMPTY_FEAT_DEAL };
  private trackName = '';
  private mainContainer!: Phaser.GameObjects.Container;
  private lastInteractionTime = 0;

  constructor() {
    super('TrackBuilderPanel');
  }

  init(data?: { resuming?: boolean }) {
    // Only reset if this is a fresh session, not a resume from FeatPanel
    if (!data || !data.resuming) {
      this.currentStageIndex = 0;
      this.trackProgress = {};
      this.featDeal = { ...EMPTY_FEAT_DEAL };
      this.trackName = TrackManager.getInstance().generateTrackName();
      GameStateManager.getInstance().clearSelectedFeat();
    }
    this.lastInteractionTime = 0;
  }

  create() {
    this.lastInteractionTime = this.time.now;

    const debt = GameStateManager.getInstance().getCreativeDebtSnapshot();
    if (debt.blocked) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        RS.closeBtnY(this.cameras.main.height),
        I18n.t('ТВОРЧЕСТВО ЗАБЛОКИРОВАНО'),
        I18n.t(`Погаси долг за жильё: $${debt.debt}.`),
        true,
      );
      this.time.delayedCall(800, () => this.closeToStudio());
      return;
    }

    this.mainContainer = this.add.container(0, 0);

    this.events.off('resume', this.handleSceneResume, this);
    this.events.on('resume', this.handleSceneResume, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('resume', this.handleSceneResume, this);
    });

    if (!this.scale.listeners('resize').some((fn: any) => fn.context === this)) {
      this.scale.on('resize', () => {
        if (this.scene.isActive()) {
          this.renderCurrentStage();
        }
      }, this);
    }

    this.renderCurrentStage();
  }

  private handleSceneResume(_sys?: Phaser.Scenes.Systems, data?: { featDeal?: Partial<FeatDealDraft> }) {
    this.lastInteractionTime = this.time.now;

    if (data?.featDeal) {
      this.featDeal = {
        extraFee: Math.max(0, Math.floor(data.featDeal.extraFee ?? 0)),
        qualityBonus: Math.max(0, Math.floor(data.featDeal.qualityBonus ?? 0)),
        promoBonus: Math.max(0, Math.floor(data.featDeal.promoBonus ?? 0)),
        fanBoost: Math.max(0, Math.floor(data.featDeal.fanBoost ?? 0)),
        artistCutDelta: Math.max(0, Math.floor(data.featDeal.artistCutDelta ?? 0)),
        labels: Array.isArray(data.featDeal.labels) ? data.featDeal.labels.slice(0, 4) : [],
      };
    }

    // Check if feat was selected
    const currentStage = BUILD_STAGES[this.currentStageIndex];
    if (currentStage && currentStage.id === 'feat') {
      const feat = GameStateManager.getInstance().getSelectedFeat();
      if (feat) {
        this.trackProgress.feat = 1; // Catalog option
        this.advanceToNextStage();
      } else {
        this.featDeal = { ...EMPTY_FEAT_DEAL };
        // User cancelled feat selection, re-render current stage
        this.renderCurrentStage();
      }
    } else {
      // Just re-render in case something changed
      this.renderCurrentStage();
    }
  }

  private getStageCostMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const multipliers: Record<number, number> = { 1: 1, 2: 1.5, 3: 4.8, 4: 14.5, 5: 42.0 };
    return multipliers[stageLevel] ?? 42.0;
  }

  private getOptionCostForStage(baseCost: number, stage: number): number {
    if (baseCost <= 0) return 0;
    return Math.max(1, Math.round((baseCost * this.getStageCostMultiplier(stage)) / 5) * 5);
  }

  private renderCurrentStage() {
    this.mainContainer.removeAll(true);

    const { width, height } = this.cameras.main;
    const stage = BUILD_STAGES[this.currentStageIndex];
    const gsm = GameStateManager.getInstance();
    const gState = gsm.getState();
    const currentSpent = this.calculateSpentMoney();

    // Background with gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(stage.bgGradient[0], stage.bgGradient[0], stage.bgGradient[1], stage.bgGradient[1], 1);
    bg.fillRect(0, 0, width, height);

    // Accent glow
    bg.fillStyle(stage.accentColor, 0.12);
    bg.fillCircle(width * 0.5, height * 0.3, Math.min(280, width * 0.4));
    this.mainContainer.add(bg);

    // Progress bar at top
    const progressBarY = 20;
    const progressBarW = Math.min(width - 40, 500);
    const progressBarH = 6;
    const progressBarX = (width - progressBarW) / 2;

    const progressBg = this.add.rectangle(width / 2, progressBarY, progressBarW, progressBarH, 0x1a1a2e, 0.6)
      .setOrigin(0.5);
    this.mainContainer.add(progressBg);

    const progressFill = this.add.rectangle(
      progressBarX,
      progressBarY,
      (progressBarW * this.currentStageIndex) / BUILD_STAGES.length,
      progressBarH,
      stage.accentColor,
      1
    ).setOrigin(0, 0.5);
    this.mainContainer.add(progressFill);

    // Stage counter
    this.mainContainer.add(this.add.text(width / 2, 40, `Этап ${this.currentStageIndex + 1} из ${BUILD_STAGES.length}`, {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#8a8a9e',
      align: 'center',
    }).setOrigin(0.5));

    // Icon and title — responsive for small screens
    const isCompact = height < 720;
    const iconSize = isCompact ? Math.round(height * 0.045) : Math.round(height * 0.055);
    const iconY = isCompact ? 62 : 80;
    this.mainContainer.add(this.add.text(width / 2, iconY, stage.icon, {
      fontSize: `${iconSize}px`,
      align: 'center',
    }).setOrigin(0.5).setPadding(0, 8, 0, 0));

    const titleFontSize = RS.titleFs(width);
    this.mainContainer.add(this.add.text(width / 2, iconY + (isCompact ? 46 : 60), stage.title, {
      fontFamily: 'Trebuchet MS',
      fontSize: `${titleFontSize}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5));

    // Removed subtitle to reduce text clutter

    // Track preview - just name
    const previewY = iconY + (isCompact ? 78 : 100);
    this.mainContainer.add(this.add.text(width / 2, previewY, `"${this.trackName}"`, {
      fontFamily: 'Trebuchet MS',
      fontSize: `${Math.round(RS.captionFs(width) * 1.2)}px`,
      color: '#ffd166',
      fontStyle: 'italic',
      align: 'center',
    }).setOrigin(0.5));

    this.mainContainer.add(this.add.text(width / 2, previewY + (isCompact ? 20 : 24), this.getTrackVibe(), {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#a6aed8',
      align: 'center',
    }).setOrigin(0.5));

    // Options — responsive card heights with overflow protection
    const cardsTopY = previewY + (isCompact ? 40 : 50);
    const cardW = RS.contentW(width);
    const maxOptions = stage.options.length;
    const backBtnArea = Math.max(52, Math.round(height * 0.075)) + 20;
    const availableH = height - cardsTopY - backBtnArea;
    const cardSpacing = RS.cardGap(width, height);
    const cardH = Math.max(RS.minTouch() + 14, Math.min(72, Math.floor((availableH - cardSpacing * (maxOptions - 1)) / maxOptions)));
    const optionsStartY = cardsTopY + cardH / 2;
    const labelFs = RS.bodyFs(width);
    const descFs = RS.captionFs(width);
    const costFs = RS.captionFs(width);
    const blockerFs = RS.tinyFs(width);

    stage.options.forEach((opt, idx) => {
      const cardY = optionsStartY + idx * (cardH + cardSpacing);
      const scaledCost = this.getOptionCostForStage(opt.cost, gState.stage);

      let blocker = '';
      if (opt.minSkillLevel && stage.skillKey && gState.skills[stage.skillKey].level < opt.minSkillLevel) {
        blocker = `Нужен навык: ${opt.minSkillLevel} ур.`;
      } else if (opt.reqItem && !gsm.getOwnedEquipmentIds().includes(opt.reqItem)) {
        const eqDef = EQUIPMENT_ITEMS.find((e) => e.id === opt.reqItem); 
        blocker = `Нужен предмет: ${eqDef?.icon || ''} ${eqDef?.title || 'Оборудование'}`;
      } else if (gState.money - currentSpent < scaledCost) {
        blocker = I18n.t('Мало денег');
      }
      const isLocked = blocker !== '';

      // Background card
      const cardBg = this.add.rectangle(width / 2, cardY, cardW, cardH, isLocked ? 0x1a1a2e : 0x252540)
        .setOrigin(0.5)
        .setStrokeStyle(2, isLocked ? 0x3a3a4e : stage.accentColor, isLocked ? 0.4 : 0.7)
        .setDepth(0);
      this.mainContainer.add(cardBg);

      // Label text
      const maxLabelW = cardW * 0.6;
      const labelText = this.add.text(width / 2 - cardW / 2 + 15, cardY - Math.round(cardH * 0.15), opt.label, {
        fontFamily: 'Arial',
        fontSize: `${labelFs}px`,
        color: isLocked ? '#6a6a7e' : '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: maxLabelW }
      }).setOrigin(0, 0.5).setDepth(10);
      this.mainContainer.add(labelText);

      // Description with skill level info
      let descText = opt.desc;
      if (scaledCost === 0 && stage.skillKey && opt.baseQuality <= 0) {
        const playerSkill = gState.skills[stage.skillKey].level;
        descText = `Твой навык: ${playerSkill} ур.`;
      } else if (opt.baseQuality > 0) {
        descText = `Качество ~${opt.baseQuality}`;
      }

      const descTextObj = this.add.text(width / 2 - cardW / 2 + 15, cardY + Math.round(cardH * 0.15), descText, {
        fontFamily: 'Arial',
        fontSize: `${descFs}px`,
        color: isLocked ? '#4a4a5e' : '#9a9aae',
        fontStyle: scaledCost === 0 && stage.skillKey ? 'bold' : 'normal',
        wordWrap: { width: maxLabelW }
      }).setOrigin(0, 0.5).setDepth(10);
      this.mainContainer.add(descTextObj);

      // Cost
      const costText = scaledCost > 0 ? `$${scaledCost}` : 'Бесплатно';
      const costTextObj = this.add.text(width / 2 + cardW / 2 - 15, cardY - Math.round(cardH * 0.15), costText, {
        fontFamily: 'monospace',
        fontSize: `${costFs}px`,
        color: isLocked ? '#5a5a6e' : (scaledCost > 0 ? '#ffd166' : '#66ff99'),
        fontStyle: 'bold',
      }).setOrigin(1, 0.5).setDepth(10);
      this.mainContainer.add(costTextObj);

      if (isLocked) {
        let blockerTextStr = blocker;
        // make sure there's enough space for blocker text
        const blockerText = this.add.text(width / 2 + cardW / 2 - 15, cardY + Math.round(cardH * 0.15), blockerTextStr, {
          fontFamily: 'Arial',
          fontSize: `${Math.round(blockerFs * 0.9)}px`,
          color: '#ff6b8a',
          wordWrap: { width: cardW * 0.4 },
          align: 'right'
        }).setOrigin(1, 0.5).setDepth(10);
        this.mainContainer.add(blockerText);
      }

      if (!isLocked) {
        cardBg.setInteractive({ useHandCursor: true });
        cardBg.on('pointerover', () => {
          cardBg.setStrokeStyle(2.5, stage.accentColor, 1);
        });
        cardBg.on('pointerout', () => {
          cardBg.setStrokeStyle(2, stage.accentColor, 0.7);
        });
        cardBg.on('pointerdown', () => {
          if (this.time.now - this.lastInteractionTime < 300) return;
          this.lastInteractionTime = this.time.now;
          this.selectOption(stage, idx, opt, scaledCost);
        });
      }
    });

    // Back button — safe zone from system navigation
    const backBtnY = RS.closeBtnY(height);
    const backBtnFs = RS.buttonFs(width);
    const backBtn = this.add.text(RS.sidePad(width), backBtnY, '← Назад', {
      fontFamily: 'Arial',
      fontSize: `${backBtnFs}px`,
      color: '#ff9fb8',
      backgroundColor: '#1a0a14',
      padding: { x: 10, y: 8 },
    }).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.time.now - this.lastInteractionTime < 300) return;
      this.lastInteractionTime = this.time.now;
      if (this.currentStageIndex > 0) {
        this.currentStageIndex--;
        this.renderCurrentStage();
      } else {
        this.closeToStudio();
      }
    });
    this.mainContainer.add(backBtn);

    // Sort container by depth to ensure text is above backgrounds
    this.mainContainer.sort('depth');
  }

  private selectOption(stage: BuildStage, optionIndex: number, opt: StageOption, _scaledCost: number) {
    const gsm = GameStateManager.getInstance();

    // Handle feat catalog
    if (opt.isFeatCatalog) {
      this.scene.pause();
      // Pass resuming flag so init() doesn't reset progress
      this.scene.launch('FeatPanel', { returnTo: 'TrackBuilderPanel', resuming: true, currentDeal: this.featDeal });
      return;
    }

    // Clear feat if selecting solo
    if (stage.id === 'feat' && !opt.isFeatCatalog) {
      gsm.clearSelectedFeat();
      this.featDeal = { ...EMPTY_FEAT_DEAL };
    }

    // Pay cost (Delayed until execution)
    // if (scaledCost > 0) {
    //   gState.money -= scaledCost;
    //   gsm.save();
    // }

    // Save progress
    this.trackProgress[stage.id as keyof TrackProgress] = optionIndex;

    // Show feedback
    this.showStageCompleteFeedback(stage, () => {
      this.advanceToNextStage();
    });
  }

  private showStageCompleteFeedback(stage: BuildStage, onComplete: () => void) {
    const { width, height } = this.cameras.main;

    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0);
    const checkmark = this.add.text(width / 2, height / 2 - 30, '✓', {
      fontSize: `${Math.round(Math.min(64, width * 0.15))}px`,
      color: Phaser.Display.Color.IntegerToColor(stage.accentColor).rgba,
    }).setOrigin(0.5).setAlpha(0);

    const label = this.add.text(width / 2, height / 2 + 40, `${stage.title} готов!`, {
      fontFamily: 'Trebuchet MS',
      fontSize: `${RS.headerFs(width)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    this.mainContainer.add([overlay, checkmark, label]);

    this.tweens.add({
      targets: checkmark,
      alpha: 1,
      scale: { from: 0.5, to: 1.2 },
      duration: 300,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: label,
      alpha: 1,
      y: height / 2 + 50,
      duration: 300,
      delay: 150,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.time.delayedCall(800, () => {
          overlay.destroy();
          checkmark.destroy();
          label.destroy();
          onComplete();
        });
      }
    });
  }

  private advanceToNextStage() {
    this.currentStageIndex++;

    if (this.currentStageIndex >= BUILD_STAGES.length) {
      this.promptForRelease();
    } else {
      this.renderCurrentStage();
    }
  }

  private getTrackVibe(): string {
    const completedStages = Object.keys(this.trackProgress).length;
    const totalStages = BUILD_STAGES.length;
    const progress = completedStages / totalStages;

    if (progress >= 1) return 'Готов к релизу';
    if (progress >= 0.8) return 'Почти готов';
    if (progress >= 0.5) return 'Трек собирается';
    if (progress >= 0.3) return 'Начало положено';
    return 'Только начинаем';
  }

  private promptForRelease() {
    const gsm = GameStateManager.getInstance();

    // Removed window.confirm() for Yandex Games compatibility
    // Now it seamlessly transitions to release if affordability checks pass

    // Check if player can afford the whole track
    const totalTrackCost = this.calculateSpentMoney(true);

    if (gsm.getState().money < totalTrackCost) {
      const { width, height } = this.cameras.main;
      UIFactory.createFeedbackToast(
        this,
        width / 2,
        RS.closeBtnY(height),
        I18n.t('НЕДОСТАТОЧНО ДЕНЕГ'),
        I18n.t(`Слишком много трат! У вас $${gsm.getState().money}, а на текущий момент счет составляет $${totalTrackCost}. Отредактируйте параметры!`),
        true
      );
      // Allow user to go back and adjust feat conditions or change artist.
      this.currentStageIndex = BUILD_STAGES.findIndex(s => s.id === 'feat');
      if (this.currentStageIndex >= 0) {
        this.renderCurrentStage();
      }
      return;
    }

    this.showTrackNameInputOverlay();
  }

  private showTrackNameInputOverlay() {
    const { width, height } = this.cameras.main;
    let trackNameInput = this.trackName || 'Трек ' + Phaser.Math.Between(1, 999);

    const overlayBg = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    overlayBg.setDepth(100);

    const panelW = Math.min(width - 40, 440);
    const panelH = Math.round(Math.min(260, height * 0.35));
    const panelBg = this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0x4a4a6a).setDepth(100);

    const inputTitleFs = RS.headerFs(width);
    const titleText = this.add.text(width / 2, height / 2 - Math.round(panelH * 0.3), 'ВВЕДИ НАЗВАНИЕ ТРЕКА:', {
      font: `bold ${inputTitleFs}px Arial`, color: '#ffffff',
    }).setOrigin(0.5).setDepth(100);

    const nameDisplayW = panelW - 80;
    const nameInputFs = RS.bodyFs(width) + 4;
    const nameBg = this.add.rectangle(width / 2, height / 2 - 20, nameDisplayW, 60, 0x0a0a1a)
      .setStrokeStyle(1, 0x9d4edd).setInteractive({ useHandCursor: true }).setDepth(100);

    const nameText = this.add.text(width / 2, height / 2 - 20, trackNameInput, {
      font: `${nameInputFs}px Arial`, color: '#ffffff',
    }).setOrigin(0.5).setDepth(100);

    const cursor = this.add.text(nameText.x + nameText.width / 2 + 2, height / 2 - 20, '_', {
      font: `${nameInputFs}px Arial`, color: '#9d4edd',
    }).setOrigin(0, 0.5).setAlpha(1).setDepth(100);

    const cursorTween = this.tweens.add({
      targets: cursor,
      alpha: 0,
      duration: 500,
      yoyo: true,
      repeat: -1
    });

    const updateCursor = () => {
      cursor.x = nameText.x + nameText.width / 2 + 2;
      if (!trackNameInput) {
        cursor.x = width / 2;
      }
    };
    updateCursor();

    const inputStyle = 'position: absolute; opacity: 0; pointer-events: none; z-index: -1;';
    const htmlInput = document.createElement('input');
    htmlInput.type = 'text';
    htmlInput.maxLength = 25;
    htmlInput.value = trackNameInput;
    htmlInput.setAttribute('style', inputStyle);
    document.body.appendChild(htmlInput);

    setTimeout(() => { htmlInput.focus(); }, 100);
    nameBg.on('pointerdown', () => { htmlInput.focus(); });

    const updateTextFromInput = () => {
      trackNameInput = htmlInput.value;
      if (trackNameInput) {
        nameText.setText(trackNameInput).setColor('#ffffff');
      } else {
        nameText.setText('название...').setColor('#555566');
      }
      updateCursor();
    };

    htmlInput.addEventListener('input', updateTextFromInput);

    let submitAllowed = true;

    const cleanup = () => {
      htmlInput.removeEventListener('input', updateTextFromInput);
      document.body.removeChild(htmlInput);
      overlayBg.destroy();
      panelBg.destroy();
      titleText.destroy();
      nameBg.destroy();
      nameText.destroy();
      cursor.destroy();
      if (cursorTween) cursorTween.stop();
      confirmBtn.destroy();
      confirmText.destroy();
      cancelBtn.destroy();
      cancelText.destroy();
      this.input.keyboard?.off('keydown-ENTER', onEnter);
    };

    const confirmRelease = () => {
      if (!submitAllowed) return;
      submitAllowed = false;
      this.trackName = trackNameInput.trim() || 'Без названия ' + Phaser.Math.Between(1, 999);
      cleanup();
      this.executeRelease();
    };

    const cancelRelease = () => {
      if (!submitAllowed) return;
      submitAllowed = false;
      cleanup();
    };

    const onEnter = (e: KeyboardEvent) => {
      e.stopPropagation();
      confirmRelease();
    };
    this.input.keyboard?.on('keydown-ENTER', onEnter);

    // confirm btn
    const overlayBtnFs = RS.buttonFs(width);
    const btnW = Math.min(160, Math.round(panelW * 0.4));
    const btnH = RS.minTouch() + 6;
    const confirmBtn = this.add.rectangle(width / 2 + Math.round(panelW * 0.22), height / 2 + Math.round(panelH * 0.22), btnW, btnH, 0x9d4edd)
      .setInteractive({ useHandCursor: true }).setDepth(100);
    const confirmText = this.add.text(confirmBtn.x, confirmBtn.y, 'ВЫПУСТИТЬ', {
      font: `bold ${overlayBtnFs}px Arial`, color: '#ffffff',
    }).setOrigin(0.5).setDepth(100);

    confirmBtn.on('pointerdown', () => confirmBtn.setAlpha(0.7));
    confirmBtn.on('pointerup', confirmRelease);

    // cancel btn
    const cancelBtn = this.add.rectangle(width / 2 - Math.round(panelW * 0.22), height / 2 + Math.round(panelH * 0.22), btnW, btnH, 0x4a4a6a)
      .setInteractive({ useHandCursor: true }).setDepth(100);
    const cancelText = this.add.text(cancelBtn.x, cancelBtn.y, I18n.t('НАЗАД'), {
      font: `bold ${overlayBtnFs}px Arial`, color: '#ffffff',
    }).setOrigin(0.5).setDepth(100);

    cancelBtn.on('pointerdown', () => cancelBtn.setAlpha(0.7));
    cancelBtn.on('pointerup', cancelRelease);
  }

  private executeRelease() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const selectedFeat = gsm.getSelectedFeat();

    const featSynergy = selectedFeat
      ? calcFeatSynergyPercent(selectedFeat, {
          text: state.skills.text.level,
          flow: state.skills.flow.level,
          promotion: state.skills.promotion.level,
          performance: state.skills.performance.level,
        })
      : 0;
    const featArtistCutPercent = selectedFeat
      ? calcFeatArtistCutPercent(selectedFeat, featSynergy, this.featDeal.artistCutDelta)
      : 0;
    const featPlayerRevenueShare = selectedFeat
      ? Phaser.Math.Clamp((100 - featArtistCutPercent) / 100, 0.45, 0.9)
      : 1;

    const trackCosts = this.calculateSpentMoney(true);

    const totalMoneySpent = trackCosts > 0 ? -trackCosts : 0;
    const dayEnded = gsm.applyActionEffects(30, { money: totalMoneySpent }, { context: 'music' });

    const featQualityBonus = (selectedFeat?.qualityBonus ?? 0) + this.featDeal.qualityBonus;
    const featPromoBonus = (selectedFeat?.promoBonus ?? 0) + this.featDeal.promoBonus;
    const featFanBoost = (selectedFeat?.fanBoost ?? 0) + this.featDeal.fanBoost;
    const synergyQualityBonus = selectedFeat
      ? Math.max(0, Math.round((featSynergy - 50) * 0.08))
      : 0;
    const synergyPromoBonus = selectedFeat
      ? Math.max(0, Math.round((featSynergy - 45) * 0.07))
      : 0;
    const featReachMultiplier = selectedFeat
      ? Phaser.Math.Clamp(1 + (featSynergy - 35) * 0.004 + featPromoBonus * 0.005, 1.02, 1.38)
      : 1;
    const featFanMultiplier = selectedFeat
      ? Phaser.Math.Clamp(1 + (featSynergy - 40) * 0.0035 + featFanBoost * 0.003, 1.03, 1.45)
      : 1;
    const featPopularityMultiplier = selectedFeat
      ? Phaser.Math.Clamp(1 + (featSynergy - 45) * 0.003, 1.0, 1.28)
      : 1;

    const components: TrackComponents = {
      beatQuality: Phaser.Math.Clamp(this.calculateStageQuality('beat', state) + Math.round(featQualityBonus * 0.8) + synergyQualityBonus, 1, 100),
      lyricsQuality: Phaser.Math.Clamp(this.calculateStageQuality('lyrics', state) + featQualityBonus + synergyQualityBonus, 1, 100),
      recordingQuality: Phaser.Math.Clamp(this.calculateStageQuality('vocal', state) + Math.round(featQualityBonus * 0.6) + synergyQualityBonus, 1, 100),
      mixingQuality: Phaser.Math.Clamp(this.calculateStageQuality('mixing', state) + Math.round(featQualityBonus * 0.55) + synergyQualityBonus, 1, 100),
      promoScore: Phaser.Math.Clamp(this.calculatePromoScore(state) + featPromoBonus + synergyPromoBonus, 5, 100),
      hasFeature: !!selectedFeat,
      hasClip: false,
    };

    const musicEfficiency = gsm.getMusicEfficiencyMultiplier(state);
    if (musicEfficiency < 0.999) {
      components.beatQuality = Phaser.Math.Clamp(Math.round(components.beatQuality * musicEfficiency), 1, 100);
      components.lyricsQuality = Phaser.Math.Clamp(Math.round(components.lyricsQuality * musicEfficiency), 1, 100);
      components.recordingQuality = Phaser.Math.Clamp(Math.round(components.recordingQuality * musicEfficiency), 1, 100);
      components.mixingQuality = Phaser.Math.Clamp(Math.round(components.mixingQuality * musicEfficiency), 1, 100);
      components.promoScore = Phaser.Math.Clamp(Math.round(components.promoScore * musicEfficiency), 5, 100);
    }

    const skillLevels = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      flow: state.skills.flow.level,
      mixing: state.skills.mixing.level,
      promotion: state.skills.promotion.level,
    };

    const setupBonuses = gsm.getSetupBonuses();
    const qualityBonus = gsm.consumeTrackQualityBonus();
    const tm = TrackManager.getInstance();
    const { track, dropViews, reviewDueDay } = tm.releaseTrack(
      this.trackName,
      state.day,
      components,
      skillLevels,
      state.popularity,
      state.stage,
      state.premiumUpgrades.musicloudPro,
      setupBonuses,
      {
        fans: state.fans,
        totalReleases: state.totalReleases,
        stress: state.stress,
        burnout: state.burnout,
      },
      qualityBonus,
      selectedFeat
        ? {
            artistName: selectedFeat.name,
            synergyPercent: featSynergy,
            artistCutPercent: featArtistCutPercent,
            playerRevenueShare: featPlayerRevenueShare,
            reachMultiplier: featReachMultiplier,
            fanMultiplier: featFanMultiplier,
            popularityMultiplier: featPopularityMultiplier,
            dealLabels: this.featDeal.labels,
          }
        : undefined,
    );

    gsm.incrementReleases();

    // Apply initial 10% fan/pop gain from drop
    const live = gsm.getState();
    live.mood = Math.min(100, live.mood + 2);
    const immediateFeatFans = selectedFeat
      ? Math.round(featFanBoost * Phaser.Math.Clamp(0.55 + featSynergy / 120, 0.7, 1.35))
      : 0;
    const immediateFeatPop = selectedFeat
      ? Math.max(1, Math.round((featSynergy - 30) / 26))
      : 0;
    if (track.accruedFanGain > 0 || featFanBoost > 0) {
      gsm.addFans(track.accruedFanGain + immediateFeatFans);
    }
    if (track.accruedPopGain > 0 || selectedFeat) {
      gsm.addPopularity(track.accruedPopGain + immediateFeatPop);
    }

    if (selectedFeat) {
      gsm.clearSelectedFeat();
    }
    this.featDeal = { ...EMPTY_FEAT_DEAL };
    gsm.save();

    this.scene.stop();
    this.events.off('resume', this.handleSceneResume, this);
    if (!dayEnded) {
      // Stage 4+ has zero critic delay: show full review panel right after release.
      if (reviewDueDay <= state.day && track.result) {
        track.reviewedDay = state.day;
        TrackManager.getInstance().markReviewAsShown(track.id);
        const criticScore = track.result.criticScore;
        const moodBoost = getMoodBoostByCriticScore(criticScore);
        live.mood = Math.max(0, Math.min(100, live.mood + moodBoost));
        gsm.save();
        this.scene.launch('TrackReviewPanel', { trackId: track.id });
        return;
      }

      this.scene.launch('TrackReleasePanel', { track, dropViews, reviewDueDay });
    }
  }

  private calculateSpentMoney(includeCurrent: boolean = false): number {
    let total = 0;
    const gsm = GameStateManager.getInstance();
    const stageLevel = gsm.getState().stage;
    const maxIndex = includeCurrent ? BUILD_STAGES.length : this.currentStageIndex;

    for (let i = 0; i < maxIndex; i++) {
      const stage = BUILD_STAGES[i];
      if (stage.id === 'feat') {
        const feat = gsm.getSelectedFeat();
        if (feat) {
          total += feat.fee + this.featDeal.extraFee;
        }
        continue;
      }
      const optIdx = this.trackProgress[stage.id as keyof TrackProgress];
      if (optIdx !== undefined) {
        const cost = stage.options[optIdx].cost;
        total += this.getOptionCostForStage(cost, stageLevel);
      }
    }
    return total;
  }

  private calculateStageQuality(stageId: string, gState: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const stageIndex = BUILD_STAGES.findIndex(s => s.id === stageId);
    if (stageIndex < 0) return 50;

    const stage = BUILD_STAGES[stageIndex];
    const optionIndex = this.trackProgress[stageId as keyof TrackProgress] ?? 0;
    const option = stage.options[optionIndex];
    if (!option) return 50;

    if (!stage.skillKey) return option.baseQuality;

    const baseSkillLevel = gState.skills[stage.skillKey].level;
    const setupBonuses = GameStateManager.getInstance().getSetupBonuses();
    const setupBonus = setupBonuses[stage.skillKey] ?? 0;
    const effectiveSkill = baseSkillLevel + setupBonus;

    const base = option.baseQuality > 0 ? option.baseQuality : 18;
    const skillMultiplier = option.baseQuality > 0 ? 1.9 : 6.8;
    const variance = Phaser.Math.Between(-6, 10);
    const value = Math.round(base + effectiveSkill * skillMultiplier + variance);
    return Phaser.Math.Clamp(value, 1, 100);
  }

  private calculatePromoScore(gState: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const promoStage = BUILD_STAGES.find(s => s.id === 'promo');
    if (!promoStage) return 35;

    const optionIndex = this.trackProgress.promo ?? 0;
    const option = promoStage.options[optionIndex];
    if (!option) return 35;

    const setupBonuses = GameStateManager.getInstance().getSetupBonuses();
    const promoSkill = gState.skills.promotion.level + (setupBonuses.promotion ?? 0);
    const variance = Phaser.Math.Between(-5, 8);
    const value = Math.round(option.baseQuality + promoSkill * 3.2 + variance);
    return Phaser.Math.Clamp(value, 5, 100);
  }

  private closeToStudio() {
    this.scene.stop();
    this.events.off('resume', this.handleSceneResume, this);
    this.scene.launch('StudioPanel');
  }
}

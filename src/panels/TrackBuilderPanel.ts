import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { TrackComponents } from '../data/TrackConfig';
import { TrackManager } from '../core/TrackManager';
import { UIFactory } from '../ui/UIFactory';

type TrackBuildSkillKey = Exclude<keyof PlayerState['skills'], 'schoolStudy'>;

interface StageOption {
  label: string;
  cost: number;
  baseQuality: number;
  desc: string;
  minSkillLevel?: number;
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
    title: 'БИТ',
    subtitle: 'Выбери основу трека',
    skillKey: 'beatmaking',
    accentColor: 0xff3366,
    bgGradient: [0x1a0a0f, 0x2d1319],
    icon: '🔥',
    options: [
      { label: 'Сделать самому', cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: 'Лизинг бита', cost: 25, baseQuality: 48, desc: 'Готовый бит' },
      { label: 'Эксклюзив', cost: 100, baseQuality: 80, desc: 'Топовый звук' },
    ]
  },
  {
    id: 'lyrics',
    title: 'ТЕКСТ',
    subtitle: 'Напиши рифмы',
    skillKey: 'text',
    accentColor: 0x33ccff,
    bgGradient: [0x0a1419, 0x13232d],
    icon: '✍️',
    options: [
      { label: 'Написать самому', cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: 'С референсами', cost: 18, baseQuality: 24, desc: 'Немного помощи' },
      { label: 'Гострайтер', cost: 85, baseQuality: 68, desc: 'Профи напишет' },
    ]
  },
  {
    id: 'vocal',
    title: 'ВОКАЛ',
    subtitle: 'Запиши голос',
    skillKey: 'flow',
    accentColor: 0x66ff33,
    bgGradient: [0x0f1a0a, 0x1a2d13],
    icon: '🎤',
    options: [
      { label: 'Дома на микрофон', cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: 'Аренда будки', cost: 45, baseQuality: 60, desc: 'Чистый звук' },
      { label: 'Профи-студия', cost: 130, baseQuality: 84, desc: 'Идеальная запись', minSkillLevel: 3 },
    ]
  },
  {
    id: 'feat',
    title: 'ФИТ',
    subtitle: 'Соло или с гостем?',
    accentColor: 0xaa33ff,
    bgGradient: [0x14091a, 0x23132d],
    icon: '👥',
    options: [
      { label: 'Писать соло', cost: 0, baseQuality: 0, desc: 'Только ты' },
      { label: 'Пригласить артиста', cost: 0, baseQuality: 0, desc: 'Выбрать из каталога', isFeatCatalog: true },
    ]
  },
  {
    id: 'mixing',
    title: 'СВЕДЕНИЕ',
    subtitle: 'Финальная обработка',
    skillKey: 'mixing',
    accentColor: 0xffcc00,
    bgGradient: [0x1a1609, 0x2d2313],
    icon: '🎚️',
    options: [
      { label: 'Свести самому', cost: 0, baseQuality: 0, desc: 'Твой навык решает' },
      { label: 'Онлайн мастеринг', cost: 30, baseQuality: 48, desc: 'Автоматика' },
      { label: 'Профи-инженер', cost: 110, baseQuality: 80, desc: 'Топовый звук' },
    ]
  },
  {
    id: 'promo',
    title: 'ПРОМО',
    subtitle: 'Подготовь релиз',
    skillKey: 'promotion',
    accentColor: 0xff5500,
    bgGradient: [0x1a0f09, 0x2d1913],
    icon: '📢',
    options: [
      { label: 'Органика', cost: 0, baseQuality: 15, desc: 'Только алгоритмы' },
      { label: 'Промо руками', cost: 0, baseQuality: 35, desc: 'Посты и сторис' },
      { label: 'Таргет-реклама', cost: 70, baseQuality: 62, desc: 'Платный охват' },
      { label: 'Промо-агентство', cost: 190, baseQuality: 90, desc: 'Максимум показов', minSkillLevel: 2 },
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
  labels: string[];
}

const EMPTY_FEAT_DEAL: FeatDealDraft = {
  extraFee: 0,
  qualityBonus: 0,
  promoBonus: 0,
  fanBoost: 0,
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
        this.cameras.main.height - 95,
        'ТВОРЧЕСТВО ЗАБЛОКИРОВАНО',
        `Погаси долг за жильё: $${debt.debt}.`,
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
    const multipliers: Record<number, number> = { 1: 1, 2: 1.08, 3: 1.75, 4: 2.7, 5: 4.2 };
    return multipliers[stageLevel] ?? 4.2;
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
      fontSize: '11px',
      color: '#8a8a9e',
      align: 'center',
    }).setOrigin(0.5));

    // Icon and title
    const iconY = 80;
    this.mainContainer.add(this.add.text(width / 2, iconY, stage.icon, {
      fontSize: '48px',
      align: 'center',
    }).setOrigin(0.5));

    this.mainContainer.add(this.add.text(width / 2, iconY + 60, stage.title, {
      fontFamily: 'Trebuchet MS',
      fontSize: '32px',
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5));

    // Removed subtitle to reduce text clutter

    // Track preview - just name
    const previewY = iconY + 100;
    this.mainContainer.add(this.add.text(width / 2, previewY, `"${this.trackName}"`, {
      fontFamily: 'Trebuchet MS',
      fontSize: '15px',
      color: Phaser.Display.Color.IntegerToColor(stage.accentColor).rgba,
      fontStyle: 'italic',
      align: 'center',
    }).setOrigin(0.5));

    this.mainContainer.add(this.add.text(width / 2, previewY + 20, this.getTrackVibe(), {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#a6aed8',
      align: 'center',
    }).setOrigin(0.5));

    // Options
    const optionsStartY = previewY + 48;
    const cardW = Math.min(width - 40, 380);
    const cardH = 72;
    const cardSpacing = 12;

    stage.options.forEach((opt, idx) => {
      const cardY = optionsStartY + idx * (cardH + cardSpacing);
      const scaledCost = this.getOptionCostForStage(opt.cost, gState.stage);

      let blocker = '';
      if (gState.money < scaledCost) {
        blocker = `Нужно $${scaledCost}`;
      } else if (opt.minSkillLevel && stage.skillKey && gState.skills[stage.skillKey].level < opt.minSkillLevel) {
        blocker = `Нужен уровень ${opt.minSkillLevel}`;
      }

      const isLocked = blocker !== '';
      
      // Background card
      const cardBg = this.add.rectangle(width / 2, cardY, cardW, cardH, isLocked ? 0x1a1a2e : 0x252540)
        .setOrigin(0.5)
        .setStrokeStyle(2, isLocked ? 0x3a3a4e : stage.accentColor, isLocked ? 0.4 : 0.7)
        .setDepth(0);
      this.mainContainer.add(cardBg);

      // Label text
      const labelText = this.add.text(width / 2 - cardW / 2 + 20, cardY - 16, opt.label, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: isLocked ? '#6a6a7e' : '#ffffff',
        fontStyle: 'bold',
      }).setDepth(10);
      this.mainContainer.add(labelText);

      // Description with skill level info
      let descText = opt.desc;
      if (scaledCost === 0 && stage.skillKey) {
        const playerSkill = gState.skills[stage.skillKey].level;
        descText = `Твой навык: ${playerSkill} ур.`;
      } else if (opt.baseQuality > 0) {
        descText = `Качество ~${opt.baseQuality}`;
      }

      const descTextObj = this.add.text(width / 2 - cardW / 2 + 20, cardY + 4, descText, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: isLocked ? '#4a4a5e' : '#9a9aae',
        fontStyle: scaledCost === 0 && stage.skillKey ? 'bold' : 'normal',
      }).setDepth(10);
      this.mainContainer.add(descTextObj);

      // Cost
      const costText = scaledCost > 0 ? `$${scaledCost}` : 'Бесплатно';
      const costTextObj = this.add.text(width / 2 + cardW / 2 - 20, cardY - 8, costText, {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: isLocked ? '#5a5a6e' : (scaledCost > 0 ? '#ffd166' : '#66ff99'),
        fontStyle: 'bold',
      }).setOrigin(1, 0.5).setDepth(10);
      this.mainContainer.add(costTextObj);

      if (isLocked) {
        const blockerText = this.add.text(width / 2 + cardW / 2 - 20, cardY + 14, blocker, {
          fontFamily: 'Arial',
          fontSize: '11px',
          color: '#ff6b8a',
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

    // Back button
    const backBtn = this.add.text(20, height - 30, '← Назад', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ff9fb8',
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

  private selectOption(stage: BuildStage, optionIndex: number, opt: StageOption, scaledCost: number) {
    const gsm = GameStateManager.getInstance();
    const gState = gsm.getState();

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

    // Pay cost
    if (scaledCost > 0) {
      gState.money -= scaledCost;
      gsm.save();
    }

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
      fontSize: '64px',
      color: Phaser.Display.Color.IntegerToColor(stage.accentColor).rgba,
    }).setOrigin(0.5).setAlpha(0);

    const label = this.add.text(width / 2, height / 2 + 40, `${stage.title} готов!`, {
      fontFamily: 'Trebuchet MS',
      fontSize: '20px',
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
    const feat = gsm.getSelectedFeat();
    const featCost = feat ? feat.fee + this.featDeal.extraFee : 0;

    if (feat) {
      const checklistText = this.featDeal.labels.length > 0
        ? this.featDeal.labels.join(', ')
        : 'базовые условия';
      const approved = window.confirm(
        `СЧЁТ ПО ФИТУ\n` +
        `${feat.name}\n` +
        `База: $${feat.fee}\n` +
        `Опции: +$${this.featDeal.extraFee}\n` +
        `ИТОГО: $${featCost}\n` +
        `Чеклист: ${checklistText}\n\n` +
        `Подтвердить и завершить 6 этапов?`
      );

      if (!approved) {
        const featStageIndex = BUILD_STAGES.findIndex((s) => s.id === 'feat');
        if (featStageIndex >= 0) {
          this.currentStageIndex = featStageIndex;
          this.renderCurrentStage();
          return;
        }
      }
    }

    // Check if player can afford the feat
    if (gsm.getState().money < featCost) {
      const { width } = this.cameras.main;
      UIFactory.createFeedbackToast(
        this,
        width / 2,
        50,
        'НЕДОСТАТОЧНО ДЕНЕГ',
        `Нужно $${featCost} для оплаты фита "${feat?.name}" c выбранными условиями.`,
        true
      );
      // Allow user to go back and adjust feat conditions or change artist.
      this.currentStageIndex = BUILD_STAGES.findIndex(s => s.id === 'feat');
      if (this.currentStageIndex >= 0) {
        this.renderCurrentStage();
      }
      return;
    }

    const typed = window.prompt('🔥 НАЗВАНИЕ ТРЕКА 🔥', this.trackName);
    if (!typed || typed.trim().length === 0) {
      this.currentStageIndex--;
      this.renderCurrentStage();
      return;
    }

    this.trackName = typed.replace(/\s+/g, ' ').trim().slice(0, 30);
    this.executeRelease();
  }

  private executeRelease() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const selectedFeat = gsm.getSelectedFeat();

    const featCost = selectedFeat ? selectedFeat.fee + this.featDeal.extraFee : 0;
    const totalMoneySpent = featCost > 0 ? -featCost : 0;
    const dayEnded = gsm.applyActionEffects(30, { money: totalMoneySpent });

    const featQualityBonus = (selectedFeat?.qualityBonus ?? 0) + this.featDeal.qualityBonus;
    const featPromoBonus = (selectedFeat?.promoBonus ?? 0) + this.featDeal.promoBonus;
    const featFanBoost = (selectedFeat?.fanBoost ?? 0) + this.featDeal.fanBoost;

    const components: TrackComponents = {
      beatQuality: Phaser.Math.Clamp(this.calculateStageQuality('beat', state) + Math.round(featQualityBonus * 0.8), 1, 100),
      lyricsQuality: Phaser.Math.Clamp(this.calculateStageQuality('lyrics', state) + featQualityBonus, 1, 100),
      recordingQuality: Phaser.Math.Clamp(this.calculateStageQuality('vocal', state) + Math.round(featQualityBonus * 0.6), 1, 100),
      mixingQuality: Phaser.Math.Clamp(this.calculateStageQuality('mixing', state) + Math.round(featQualityBonus * 0.55), 1, 100),
      promoScore: Phaser.Math.Clamp(this.calculatePromoScore(state) + featPromoBonus, 5, 100),
      hasFeature: !!selectedFeat,
      hasClip: false,
    };

    const skillLevels = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      flow: state.skills.flow.level,
      mixing: state.skills.mixing.level,
      promotion: state.skills.promotion.level,
    };

    const setupBonuses = gsm.getSetupBonuses();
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
    );

    const reviewedTrack = tm.finalizeTrackReviewNow(track.id, {
      day: state.day,
      stage: state.stage,
      popularity: state.popularity,
      monetizationUnlocked: state.monetizationUnlocked,
      musicloudPro: state.premiumUpgrades.musicloudPro,
      skills: skillLevels,
      setupBonuses,
    });

    gsm.incrementReleases();

    const live = gsm.getState();
    if (reviewedTrack?.result) {
      live.money += reviewedTrack.result.revenue;
      live.mood = Math.max(0, Math.min(100, live.mood + reviewedTrack.result.moodBoost + 2));
      gsm.addFans(reviewedTrack.result.fanGain + featFanBoost);
      gsm.addPopularity(reviewedTrack.result.popularityGain + (selectedFeat ? 1 : 0));
    } else {
      live.mood = Math.min(100, live.mood + 2);
      if (featFanBoost > 0) {
        gsm.addFans(featFanBoost);
      }
    }

    if (selectedFeat) {
      gsm.clearSelectedFeat();
    }
    this.featDeal = { ...EMPTY_FEAT_DEAL };
    gsm.save();

    this.scene.stop();
    this.events.off('resume', this.handleSceneResume, this);
    if (!dayEnded) {
      if (reviewedTrack?.result) {
        this.scene.launch('TrackReviewPanel', { trackId: reviewedTrack.id });
        return;
      }
      this.scene.launch('TrackReleasePanel', { track, dropViews, reviewDueDay });
    }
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

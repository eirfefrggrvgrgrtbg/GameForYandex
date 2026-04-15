import { SaveLoadService } from './SaveLoadService';
import type { PlayerState } from './PlayerState';
import { EventManager } from '../logic/EventManager';
import { StageProgression } from '../logic/StageProgression';
import { EndingResolver } from '../logic/EndingResolver';
import { TrackManager } from './TrackManager';
import { QuestManager } from './QuestManager';
import {
  EQUIPMENT_ITEMS,
  isEquipmentId,
  type EquipmentId,
  type EquipmentItem,
  type SetupSkillKey,
} from '../data/EquipmentConfig';
import { getFeatArtistById } from '../data/FeatArtistsConfig';
import { I18n } from '../i18n/I18n';

export type { PlayerState, TimePhase } from './PlayerState';
export type PremiumUpgradeKey = 'royaltyManager' | 'autoHustle' | 'musicloudPro' | 'unlimitedCard';
export type ActionEffectContext = 'general' | 'work' | 'music';

export class GameStateManager {
  public static readonly BURNOUT_STRESS_THRESHOLD = 70;
  public static readonly BURNOUT_WORK_MULTIPLIER = 0.7;
  public static readonly BURNOUT_MUSIC_MULTIPLIER = 0.8;
  public static readonly BURNOUT_GENERAL_MULTIPLIER = 0.85;

  private static instance: GameStateManager;
  private state: PlayerState;

  // We emit events when state changes so UI can react (though Phaser scenes can also just poll in update)
  public onStateChange: () => void = () => {};
  public onDayEnd: () => void = () => {};
  public onStageUp: (stageInfo: any) => void = () => {};
  public onEndingTriggered: () => void = () => {};
  public onTrackCycleComplete: (trackIds: string[]) => void = () => {};

  private constructor() {
    this.state = this.getDefaultState();
  }

  public static getInstance(): GameStateManager {
    if (!GameStateManager.instance) {
      GameStateManager.instance = new GameStateManager();
    }
    return GameStateManager.instance;
  }

  private getDefaultState(): PlayerState {
    const startLvl = 1;

    return {
      playerName: I18n.t(I18n.t('Игрок')),
      money: 25,
      energy: 100,
      day: 1,
      phase: 'Morning',
      mood: 80,
      stress: 0,
      burnout: 0,
      popularity: 0,
      fans: 0,
      stage: 1,
      monetizationUnlocked: false,
      pendingAdminMessage: null,
      studyReadiness: 100,
      examAttemptsLeft: 3,
      examsPassed: 0,
      controlFailsStage1: 0,
      skills: {
        text: { level: startLvl, exp: 0 },
        flow: { level: startLvl, exp: 0 },
        beatmaking: { level: startLvl, exp: 0 },
        mixing: { level: startLvl, exp: 0 },
        visual: { level: startLvl, exp: 0 },
        promotion: { level: startLvl, exp: 0 },
        performance: { level: startLvl, exp: 0 },
        schoolStudy: { level: startLvl, exp: 0 }
      },
      pendingEventId: null,
      eventCooldowns: {},
      eventHistory: [],
      totalReleases: 0,
      totalConcerts: 0,
      totalTours: 0,
      legendaryMoments: 0,
      retiredToThailand: false,
      skillAdLastDay: -99,
      gearAdsUsedInStage: 0,
      gearAdsStage: 1,
      premiumUpgrades: {
        royaltyManager: false,
        autoHustle: false,
        musicloudPro: false,
        unlimitedCard: false,
      },
      premiumNotifications: [],
      ownedEquipment: [],
      selectedFeatId: null,
      pendingTrackQualityBonus: 0,
      dayEndPending: false,
      dayEndReason: null,
      livingCostDebt: 0,
      creativeDebtLock: false,
      storyProgress: {
        stage2AccidentTriggered: false,
        stage2AccidentCutsceneSeen: false,
        stage2MedicalGoalActive: false,
        stage2MedicalFundsDelivered: false,
        stage3TransitionComplete: false,
        stage3UnlockedDay: null,
        stage3ConcertCutsceneSeen: false,
        concertsUnlocked: false,
      },
      devOverrides: {
        rentDisabled: false,
        weeklyCostsDisabled: false,
        rentMultiplier: 1,
        taskPanelEnabled: true,
        graduationCutsceneSeen: false,
        musicloudLetterSeen: false,
        stageTransitionPending: false,
        criticReviewShown: false,
        currentObjectiveState: 'story',
      },
    };
  }

  /**
   * Returns exp cost to level from `level` to `level+1`.
   * Every 10 levels the cost multiplier increases by 0.7, creating
   * clear difficulty tiers: 1-10 → normal, 11-20 → +70%, 21-30 → +140%, ...
   */
  public static getSkillLevelCost(level: number): number {
    const tier = Math.floor((level - 1) / 10); // 0,1,2,3…
    const tierMult = 1 + tier * 0.7;
    return Math.round(level * 80 * tierMult);
  }

  public addSkillExp(skillKey: keyof PlayerState['skills'], amount: number, context: ActionEffectContext = 'general') {
    if (!this.state) return;

    const multiplier = this.getActionEfficiencyMultiplier(context);
    const adjustedAmount = this.scalePositiveValue(amount, multiplier);
    if (adjustedAmount <= 0) {
      return;
    }

    const skill = this.state.skills[skillKey];
    skill.exp += adjustedAmount;

    // Tier-based level up: cost per level grows every 10 levels
    let needed = GameStateManager.getSkillLevelCost(skill.level);
    while (skill.exp >= needed) {
      skill.exp -= needed;
      skill.level += 1;
      needed = GameStateManager.getSkillLevelCost(skill.level);
    }
    this.save();
  }

  public addSkillLevel(skillKey: keyof PlayerState['skills'], levels: number = 1) {
    if (!this.state) return;

    const gain = Math.max(0, Math.floor(levels));
    if (gain <= 0) {
      return;
    }

    const skill = this.state.skills[skillKey];
    skill.level += gain;
    // Training level-ups use direct promotion, so reset carry-over XP.
    skill.exp = 0;
    this.save();
  }

  /** Adds a quality bonus from a minigame (0–25). Accumulates until next release. */
  public addTrackQualityBonus(bonus: number) {
    if (!this.state) return;
    this.state.pendingTrackQualityBonus = Math.min(30,
      (this.state.pendingTrackQualityBonus ?? 0) + Math.max(0, bonus));
  }

  /** Consumes and returns the pending quality bonus, resetting it to 0. */
  public consumeTrackQualityBonus(): number {
    if (!this.state) return 0;
    const b = this.state.pendingTrackQualityBonus ?? 0;
    this.state.pendingTrackQualityBonus = 0;
    return b;
  }

  public init() {
    const loadedState = SaveLoadService.load('player_save');
    if (loadedState) {
      const defaults = this.getDefaultState();
      const mergedSkills = { ...defaults.skills };

      (Object.keys(defaults.skills) as (keyof PlayerState['skills'])[]).forEach((skillKey) => {
        const loadedSkill = loadedState.skills?.[skillKey];
        mergedSkills[skillKey] = {
          level: loadedSkill?.level ?? defaults.skills[skillKey].level,
          exp: loadedSkill?.exp ?? defaults.skills[skillKey].exp,
        };
      });

      this.state = {
        ...defaults,
        ...loadedState,
        skills: mergedSkills,
        eventCooldowns: {
          ...defaults.eventCooldowns,
          ...(loadedState.eventCooldowns || {}),
        },
        eventHistory: loadedState.eventHistory || defaults.eventHistory,
        premiumUpgrades: {
          ...defaults.premiumUpgrades,
          ...(loadedState.premiumUpgrades || {}),
        },
        premiumNotifications: loadedState.premiumNotifications || defaults.premiumNotifications,
        ownedEquipment: (loadedState.ownedEquipment || [])
          .filter((itemId: string) => isEquipmentId(itemId))
          .filter((itemId: EquipmentId, idx: number, arr: EquipmentId[]) => arr.indexOf(itemId) === idx),
        storyProgress: {
          ...defaults.storyProgress,
          ...(loadedState.storyProgress || {}),
        },
        devOverrides: {
          ...defaults.devOverrides,
          ...(loadedState.devOverrides || {}),
        },
      };

      // Backward compatibility for old saves that were already on later stages.
      if (!loadedState.storyProgress && this.state.stage >= 3) {
        this.state.storyProgress.stage2AccidentTriggered = true;
        this.state.storyProgress.stage2AccidentCutsceneSeen = true;
        this.state.storyProgress.stage2MedicalGoalActive = false;
        this.state.storyProgress.stage2MedicalFundsDelivered = true;
        this.state.storyProgress.stage3TransitionComplete = true;
        this.state.storyProgress.stage3ConcertCutsceneSeen = true;
        this.state.storyProgress.concertsUnlocked = true;
        this.state.storyProgress.stage3UnlockedDay = this.state.day;
      }

      const loadedTracks = SaveLoadService.load('track_manager_save');
      if (loadedTracks) {
        TrackManager.getInstance().load(loadedTracks);
      }

      const loadedQuests = SaveLoadService.load('quest_manager_save');
      QuestManager.getInstance().load(loadedQuests || undefined);
    }
  }

  public resetForNewGame() {
    this.state = this.getDefaultState();
    TrackManager.getInstance().reset();
    QuestManager.getInstance().reset();
    this.save();
  }

  private applyUnlimitedCardBenefits() {
    if (this.state) {
      this.state.money += 5000000;
      this.state.energy = Math.max(this.state.energy, 9999999);
      const maxLvl = 100;
      (Object.keys(this.state.skills) as (keyof PlayerState['skills'])[]).forEach(key => {
        this.state.skills[key].level = Math.max(maxLvl, this.state.skills[key].level);
      });
    }
  }

  public getState(): PlayerState {
    return this.state;
  }

  public getPlayerName(): string {
    return this.state.playerName?.trim() || I18n.t(I18n.t('Игрок'));
  }

  public setPlayerName(name: string) {
    if (this.state) {
      this.state.playerName = name.trim();
      this.save();
    }
  }

  private ensureStoryProgress() {
    if (!this.state.storyProgress) {
      this.state.storyProgress = {
        stage2AccidentTriggered: false,
        stage2AccidentCutsceneSeen: false,
        stage2MedicalGoalActive: false,
        stage2MedicalFundsDelivered: false,
        stage3TransitionComplete: false,
        stage3UnlockedDay: null,
        stage3ConcertCutsceneSeen: false,
        concertsUnlocked: false,
      };
    }
  }

  public getStoryProgress() {
    this.ensureStoryProgress();
    return this.state.storyProgress;
  }

  public tryTriggerFamilyAccidentStory(): boolean {
    this.ensureStoryProgress();
    const progress = this.state.storyProgress;
    if (progress.stage2AccidentTriggered) {
      return false;
    }

    const triggerReached =
      this.state.stage === 2 &&
      this.state.fans >= 3000 &&
      this.state.totalReleases > 10;

    if (!triggerReached) {
      return false;
    }

    progress.stage2AccidentTriggered = true;
    progress.stage2AccidentCutsceneSeen = true;
    progress.stage2MedicalGoalActive = true;
    progress.stage2MedicalFundsDelivered = false;
    this.logEvent('Сюжет: поступил звонок из больницы. Срочно нужно $5000 на лечение родителей.');
    this.save();
    return true;
  }

  public shouldStartFamilyPaymentStory(): boolean {
    this.ensureStoryProgress();
    const progress = this.state.storyProgress;
    return (
      this.state.stage === 2 &&
      progress.stage2MedicalGoalActive &&
      !progress.stage2MedicalFundsDelivered &&
      this.state.money >= 5000
    );
  }

  public shouldStartConcertUnlockStory(): boolean {
    this.ensureStoryProgress();
    const progress = this.state.storyProgress;
    if (!progress.stage3TransitionComplete || progress.concertsUnlocked || progress.stage3ConcertCutsceneSeen) {
      return false;
    }
    if (progress.stage3UnlockedDay === null) {
      return false;
    }
    return this.state.stage >= 3 && this.state.day >= progress.stage3UnlockedDay + 2 && this.state.phase === 'Morning';
  }

  public getStoryObjectiveText(): string | null {
    this.ensureStoryProgress();
    const progress = this.state.storyProgress;

    if (progress.stage2MedicalGoalActive && !progress.stage2MedicalFundsDelivered) {
      const current = Math.min(this.state.money, 5000);
      return `СЮЖЕТ: собрать $5000 на лечение родителей (${current}/5000).`;
    }

    return null;
  }

  public runStoryAction(action: 'family_crisis_payment' | 'unlock_concerts') {
    this.ensureStoryProgress();
    const progress = this.state.storyProgress;

    if (action === 'family_crisis_payment') {
      if (!progress.stage2MedicalGoalActive || progress.stage2MedicalFundsDelivered) {
        return;
      }
      if (this.state.money < 5000) {
        this.logEvent('Сюжет: не хватило денег для перевода на лечение родителей.');
        this.save();
        return;
      }

      this.state.money -= 5000;
      progress.stage2MedicalFundsDelivered = true;
      progress.stage2MedicalGoalActive = false;
      progress.stage3TransitionComplete = true;
      progress.stage3UnlockedDay = this.state.day;
      progress.stage3ConcertCutsceneSeen = true;
      progress.concertsUnlocked = true;

      if (this.state.stage < 3) {
        this.state.stage = 3;
      }

      this.checkMonetizationUnlock();
      this.logEvent('Сюжет: $5000 переданы в больницу. Начался новый этап карьеры.');
      this.save();
      return;
    }

    if (action === 'unlock_concerts') {
      if (progress.concertsUnlocked) {
        return;
      }
      progress.concertsUnlocked = true;
      progress.stage3ConcertCutsceneSeen = true;
      this.logEvent('Сюжет: концерты разблокированы. Пора выходить на сцену.');
      this.save();
    }
  }

  private canProgressToStage(targetStage: number): boolean {
    if (targetStage <= this.state.stage) {
      return false;
    }
    if (targetStage === 2) {
      return this.state.examsPassed > 0;
    }
    if (targetStage === 3) {
      this.ensureStoryProgress();
      return this.state.storyProgress.stage3TransitionComplete;
    }
    return true;
  }

  private getHighestAllowedStage(currentStage: number, fanBasedStage: number): number {
    let allowed = currentStage;
    for (let candidate = currentStage + 1; candidate <= fanBasedStage; candidate += 1) {
      if (!this.canProgressToStage(candidate)) {
        break;
      }
      allowed = candidate;
    }
    return allowed;
  }

  public save() {
    this.settleLivingDebtIfPossible();
    SaveLoadService.save('player_save', this.state);
    SaveLoadService.save('track_manager_save', TrackManager.getInstance().save());
    SaveLoadService.save('quest_manager_save', QuestManager.getInstance().save());
    QuestManager.getInstance().checkQuests();
    this.onStateChange();
  }

  public advancePhase() {
    if (this.state.phase === 'Morning') {
      this.state.phase = 'Day';
      this.save();
      return false;
    } else if (this.state.phase === 'Day') {
      this.state.phase = 'Evening';
      this.save();
      return false;
    } else {
      // Evening ends, trigger End Of Day
      this.state.dayEndPending = true;
      this.state.dayEndReason = 'night';
      this.save();
      this.onDayEnd();
      return true;
    }
  }

  public advanceDay() {
    this.state.day += 1;
    this.state.phase = 'Morning';
    this.state.dayEndPending = false;
    this.state.dayEndReason = null;

    // Passive recovery overnight
    this.state.burnout = Math.max(0, this.state.burnout - 2); 
    this.state.energy = Math.max(this.state.energy, Math.max(100 - this.state.burnout, 50)); 

    // Day reset logic
    if (this.state.stage === 1) {
      this.state.studyReadiness = Math.max(0, this.state.studyReadiness - 20); // Drops daily
    }
    this.state.stress = Math.max(0, this.state.stress - 10);
    this.state.mood = Math.max(0, this.state.mood - 5);

    if (this.state.premiumUpgrades.autoHustle) {
      const boostedSkills = this.applyAutoHustleBonus();
      if (boostedSkills.length > 0) {
        this.queuePremiumNotification(`Автотренинг активен: опыт получили ${boostedSkills.join(', ')}.`);
      }
    }

    // Weekly living costs scale with career phase.
    if (this.state.day % 7 === 0 && !this.state.devOverrides?.weeklyCostsDisabled) {
      this.applyWeeklyLivingCost();
    }

    // Resolve post-release lifecycle and delayed critic reviews
    const setupBonuses = this.getSetupBonuses();
    const reviewTick = TrackManager.getInstance().advanceDay({
      day: this.state.day,
      stage: this.state.stage,
      popularity: this.state.popularity,
      fans: this.state.fans,
      totalReleases: this.state.totalReleases,
      stress: this.state.stress,
      burnout: this.state.burnout,
      monetizationUnlocked: this.state.monetizationUnlocked,
      musicloudPro: this.state.premiumUpgrades.musicloudPro,
      skills: {
        text: this.state.skills.text.level,
        beatmaking: this.state.skills.beatmaking.level,
        flow: this.state.skills.flow.level,
        mixing: this.state.skills.mixing.level,
        promotion: this.state.skills.promotion.level,
      },
      setupBonuses,
    });

    // Revenue from COMPLETED tracks passive growth only (not post-release cycle)
    if (reviewTick.totalRevenue !== 0) {
      this.state.money += reviewTick.totalRevenue;
    }

    if (reviewTick.totalMoodBoost !== 0) {
      this.state.mood = Math.min(100, Math.max(0, this.state.mood + reviewTick.totalMoodBoost));
    }

    // Gradual fan/popularity gains from post-release lifecycle
    if (reviewTick.totalPopularityGain !== 0) {
      this.state.popularity = Math.min(100, Math.max(0, this.state.popularity + reviewTick.totalPopularityGain));
    }

    if (reviewTick.totalFanGain !== 0) {
      const oldStage = this.state.stage;
      this.state.fans = Math.max(0, this.state.fans + reviewTick.totalFanGain);

      const fanBasedStage = StageProgression.getStageLevel(this.state.fans);
      const nextStage = this.getHighestAllowedStage(oldStage, fanBasedStage);
      if (nextStage > oldStage) {
        this.state.stage = nextStage;
        this.checkMonetizationUnlock();
        this.onStageUp(StageProgression.getStageInfoByLevel(nextStage));
      }
    }

    // Notify about completed track cycles
    if (reviewTick.completedTrackIds.length > 0) {
      this.onTrackCycleComplete(reviewTick.completedTrackIds);
    }

    if (this.state.premiumUpgrades.royaltyManager) {
      const royalty = TrackManager.getInstance().getRoyaltyManagerPayout();
      if (royalty.amount > 0 && royalty.trackName) {
        this.state.money += royalty.amount;
        this.queuePremiumNotification(`Менеджер Роялти: +$${royalty.amount} от \"${royalty.trackName}\".`);
      }
    }

    // Roll daily event (17.5% chance)
    const rolledEvent = EventManager.rollDailyEvent(this.state);
    if (rolledEvent) {
      this.state.pendingEventId = rolledEvent.id;
    }

    this.save();
  }

  public clearPendingEvent() {
    this.state.pendingEventId = null;
    this.save();
  }

  public logEvent(entry: string) {
    this.state.eventHistory.unshift(entry); // newest first
    if (this.state.eventHistory.length > 50) {
      this.state.eventHistory.length = 50; // cap at 50 entries
    }
  }

  public recordEventFired(eventId: string) {
    this.state.eventCooldowns[eventId] = this.state.day;
  }

  public isBurnoutActive(state: PlayerState = this.state): boolean {
    return state.stress > GameStateManager.BURNOUT_STRESS_THRESHOLD;
  }

  public getActionEfficiencyMultiplier(context: ActionEffectContext = 'general', state: PlayerState = this.state): number {
    if (!this.isBurnoutActive(state)) {
      return 1;
    }

    if (context === 'work') {
      return GameStateManager.BURNOUT_WORK_MULTIPLIER;
    }
    if (context === 'music') {
      return GameStateManager.BURNOUT_MUSIC_MULTIPLIER;
    }
    return GameStateManager.BURNOUT_GENERAL_MULTIPLIER;
  }

  public getWorkEfficiencyMultiplier(state: PlayerState = this.state): number {
    return this.getActionEfficiencyMultiplier('work', state);
  }

  public getMusicEfficiencyMultiplier(state: PlayerState = this.state): number {
    return this.getActionEfficiencyMultiplier('music', state);
  }

  public getGeneralEfficiencyMultiplier(state: PlayerState = this.state): number {
    return this.getActionEfficiencyMultiplier('general', state);
  }

  private scalePositiveValue(value: number, multiplier: number): number {
    if (value <= 0 || multiplier >= 0.999) {
      return value;
    }
    return Math.max(1, Math.round(value * multiplier));
  }

  private scaleDeltaForStat(delta: number, stat: 'money' | 'mood' | 'studyReadiness' | 'stress' | 'burnout', multiplier: number): number {
    if (delta === 0 || multiplier >= 0.999) {
      return delta;
    }

    const beneficial =
      (stat === 'money' || stat === 'mood' || stat === 'studyReadiness') ? delta > 0 : delta < 0;

    if (!beneficial) {
      return delta;
    }

    const magnitude = Math.max(1, Math.round(Math.abs(delta) * multiplier));
    return delta > 0 ? magnitude : -magnitude;
  }

  public applyActionEffects(
    energyCost: number,
    stateMods: Partial<PlayerState>,
    options: { context?: ActionEffectContext; ignoreBurnoutPenalty?: boolean; consumePhase?: boolean } = {}
  ): boolean {
    const context = options.context ?? 'general';
    const multiplier = options.ignoreBurnoutPenalty ? 1 : this.getActionEfficiencyMultiplier(context);
    const consumePhase = options.consumePhase ?? true;

    this.state.energy = Math.max(0, this.state.energy - energyCost);

    if (typeof stateMods.money === 'number') {
      const moneyDelta = this.scaleDeltaForStat(stateMods.money, 'money', multiplier);
      this.state.money += moneyDelta;
    }
    if (typeof stateMods.mood === 'number') {
      const moodDelta = this.scaleDeltaForStat(stateMods.mood, 'mood', multiplier);
      this.state.mood = Math.min(100, Math.max(0, this.state.mood + moodDelta));
    }
    if (typeof stateMods.stress === 'number') {
      const stressDelta = this.scaleDeltaForStat(stateMods.stress, 'stress', multiplier);
      this.state.stress = Math.min(100, Math.max(0, this.state.stress + stressDelta));
    }
    if (typeof stateMods.burnout === 'number') {
      const burnoutDelta = this.scaleDeltaForStat(stateMods.burnout, 'burnout', multiplier);
      this.state.burnout = Math.min(100, Math.max(0, this.state.burnout + burnoutDelta));
    }
    if (typeof stateMods.studyReadiness === 'number') {
      const studyDelta = this.scaleDeltaForStat(stateMods.studyReadiness, 'studyReadiness', multiplier);
      this.state.studyReadiness = Math.min(100, Math.max(0, this.state.studyReadiness + studyDelta));
    }

    // Note: old skill update logic removed. Skills are now updated via ActionsConfig.skillExp explicitly in HubScene or Minigames

    if (this.state.energy <= 0) {
      this.state.dayEndPending = true;
      this.state.dayEndReason = 'energy';
      this.save();
      this.onDayEnd();
      return true; // Day ended, don't advance phase
    }

    if (!consumePhase) {
      this.save();
      return false;
    }

    // Executing an action consumes the phase.
    return this.advancePhase();
  }

  public isDayEndPending(): boolean {
    return this.state.dayEndPending;
  }

  public getSelectedFeat() {
    return getFeatArtistById(this.state.selectedFeatId);
  }

  public setSelectedFeat(featId: string | null) {
    const normalized = getFeatArtistById(featId)?.id ?? null;
    this.state.selectedFeatId = normalized;
    this.save();
  }

  public clearSelectedFeat() {
    if (!this.state.selectedFeatId) {
      return;
    }
    this.state.selectedFeatId = null;
    this.save();
  }

  public addFans(amount: number) {
    const oldStage = this.state.stage;
    this.state.fans = Math.max(0, this.state.fans + amount);

    const fanBasedStage = StageProgression.getStageLevel(this.state.fans);
    const nextStage = this.getHighestAllowedStage(oldStage, fanBasedStage);
    if (nextStage > oldStage) {
      this.state.stage = nextStage;
      this.checkMonetizationUnlock();
      this.onStageUp(StageProgression.getStageInfoByLevel(nextStage));
    }
    
    this.save();
  }

  public addPopularity(amount: number) {
    const oldPopularity = this.state.popularity;
    this.state.popularity = Math.max(0, Math.min(100, this.state.popularity + amount));
    
    // Bug 15 fix: Allow alternative stage progression through popularity
    // If popularity reaches certain thresholds AND player has some fans, allow stage progression
    // This makes popularity meaningful while still requiring some fan base
    const currentStage = this.state.stage;
    const fanBasedStage = StageProgression.getStageLevel(this.state.fans);
    
    // Stricter popularity thresholds to avoid skipping too fast.
    const popularityRequirements = [0, 70, 82, 92, 98];
    
    // Check if we can advance to the next stage based on popularity
    for (let targetStage = currentStage + 1; targetStage <= 5; targetStage++) {
      const popRequired = popularityRequirements[targetStage - 1];
      if (!this.canProgressToStage(targetStage)) {
        break;
      }
      
      // Can advance if: 1) have enough popularity, 2) no ahead-of-fans jump.
      if (this.state.popularity >= popRequired && targetStage <= fanBasedStage && targetStage > this.state.stage) {
        // Only trigger if this is a new threshold crossing
        if (oldPopularity < popRequired) {
          const stageInfo = StageProgression.getStageInfoByLevel(targetStage);
          this.state.stage = targetStage;
          this.checkMonetizationUnlock();
          this.onStageUp(stageInfo);
          break; // Only advance one stage at a time
        }
      }
    }
    
    this.save();
  }

  public checkEndingConditions(): boolean {
    return EndingResolver.shouldTriggerEnding(this.state);
  }

  public triggerEnding() {
    this.onEndingTriggered();
  }

  // Career tracking
  public incrementReleases() {
    this.state.totalReleases++;
    this.save();
  }

  public incrementConcerts() {
    this.state.totalConcerts++;
    this.save();
  }

  public incrementTours() {
    this.state.totalTours++;
    this.save();
  }

  public incrementLegendaryMoments() {
    this.state.legendaryMoments++;
    this.save();
  }

  public setRetiredToThailand() {
    this.state.retiredToThailand = true;
    this.save();
  }

  public setStage(stage: number) {
    const fanStage = StageProgression.getStageLevel(this.state.fans);
    let requested = Math.max(1, Math.max(stage, fanStage));
    if (requested >= 3 && !this.canProgressToStage(3) && this.state.stage < 3) {
      requested = 2;
    }
    this.state.stage = requested;
    this.checkMonetizationUnlock();
    this.save();
  }

  public consumeAdminMessage(): string | null {
    const message = this.state.pendingAdminMessage;
    this.state.pendingAdminMessage = null;
    this.save();
    return message;
  }

  public canUseSkillAd(): boolean {
    return this.state.day - this.state.skillAdLastDay >= 2;
  }

  public markSkillAdUsed() {
    this.state.skillAdLastDay = this.state.day;
    this.save();
  }

  public canUseGearAd(): boolean {
    if (this.state.gearAdsStage !== this.state.stage) {
      this.state.gearAdsStage = this.state.stage;
      this.state.gearAdsUsedInStage = 0;
    }
    return this.state.gearAdsUsedInStage < 2;
  }

  public consumeGearAdUse(): boolean {
    if (!this.canUseGearAd()) {
      return false;
    }
    this.state.gearAdsUsedInStage += 1;
    this.save();
    return true;
  }

  public consumePremiumNotifications(): string[] {
    if (this.state.premiumNotifications.length === 0) {
      return [];
    }

    const notifications = [...this.state.premiumNotifications];
    this.state.premiumNotifications = [];
    this.save();
    return notifications;
  }

  public canDoCreativeActions(): boolean {
    return !this.state.creativeDebtLock;
  }

  public getCreativeDebtSnapshot(): { blocked: boolean; debt: number } {
    return {
      blocked: this.state.creativeDebtLock,
      debt: Math.max(0, this.state.livingCostDebt),
    };
  }

  public getWeeklyLivingCost(stage: number = this.state.stage): number {
    const stageLevel = Math.max(1, Math.min(5, stage));

    if (this.state.devOverrides?.rentDisabled) {
      return 0;
    }
    
    // In transition phase: finished exams but still in stage 1 -> rent is free!
    if (stageLevel === 1 && this.state.examsPassed > 0) {
      return 0;
    }

    const byStage: Record<number, number> = {
      1: 0,
      2: 120, // 50% discount from 240
      3: 900, // 50% discount from 1800
      4: 4250, // 50% discount from 8500
      5: 17500, // 50% discount from 35000
    };
    const base = byStage[stageLevel] ?? 17500;
    const multiplier = Math.max(0, this.state.devOverrides?.rentMultiplier ?? 1);
    return Math.round(base * multiplier);
  }

  public grantPremiumUpgradeFromPayment(key: PremiumUpgradeKey): { ok: boolean; message: string; alreadyOwned: boolean } {
    if (this.state.premiumUpgrades[key]) {
      return { ok: true, message: 'Улучшение уже куплено и активно.', alreadyOwned: true };
    }

    this.state.premiumUpgrades[key] = true;

    if (key === 'unlimitedCard') {
      this.applyUnlimitedCardBenefits();
    }

    if (key === 'musicloudPro') {
      const boosted = TrackManager.getInstance().applyMusicloudProToCurrentTracks();
      if (boosted.boostedTracks > 0) {
        this.queuePremiumNotification(
          `Musicloud Pro синхронизирован: бонус применен к ${boosted.boostedTracks} трекам (+${boosted.totalAddedViews.toLocaleString()} просмотров).`
        );
      }
    }

    this.logEvent(`Премиум активирован через Яндекс Игры: ${this.getPremiumUpgradeLabel(key)}.`);
    this.save();
    return { ok: true, message: 'Покупка подтверждена Яндекс Играми. Улучшение активно навсегда.', alreadyOwned: false };
  }

  public getOwnedEquipmentIds(): EquipmentId[] {
    return [...this.state.ownedEquipment];
  }

  public getOwnedEquipmentItems(): EquipmentItem[] {
    const owned = new Set(this.state.ownedEquipment);
    return EQUIPMENT_ITEMS.filter((item) => owned.has(item.id));
  }

  public getSetupBonuses(): Record<SetupSkillKey, number> {
    const total: Record<SetupSkillKey, number> = {
      text: 0,
      beatmaking: 0,
      flow: 0,
      mixing: 0,
      promotion: 0,
      visual: 0,
      performance: 0,
    };

    const owned = new Set(this.state.ownedEquipment);
    EQUIPMENT_ITEMS.forEach((item) => {
      if (!owned.has(item.id)) {
        return;
      }

      Object.entries(item.bonuses).forEach(([skillKey, rawBonus]) => {
        const bonus = rawBonus ?? 0;
        if (bonus <= 0) {
          return;
        }
        const key = skillKey as SetupSkillKey;
        total[key] += bonus;
      });
    });

    return total;
  }

  public purchaseEquipment(itemId: EquipmentId): { ok: boolean; message: string } {
    const item = EQUIPMENT_ITEMS.find((entry) => entry.id === itemId);
    if (!item) {
      return { ok: false, message: 'Оборудование не найдено.' };
    }

    if (this.state.ownedEquipment.includes(item.id)) {
      return { ok: false, message: 'Этот предмет уже в твоём сетапе.' };
    }

    if (this.state.stage < item.minStage) {
      return { ok: false, message: `Откроется с этапа ${item.minStage}.` };
    }

    if (this.state.money < item.price) {
      return { ok: false, message: `Нужно $${item.price}.` };
    }

    this.state.money -= item.price;
    this.state.ownedEquipment.push(item.id);
    this.logEvent(`Куплено оборудование: ${item.title} (-$${item.price}).`);
    this.save();

    return { ok: true, message: `${item.title} добавлен в раздел «Мой Сетап».` };
  }

  private queuePremiumNotification(message: string) {
    this.state.premiumNotifications.push(message);
    if (this.state.premiumNotifications.length > 12) {
      this.state.premiumNotifications.splice(0, this.state.premiumNotifications.length - 12);
    }
  }

  private applyWeeklyLivingCost() {
    const due = this.getWeeklyLivingCost();
    if (due <= 0) {
      return;
    }

    // Ensure money is never negative before calculation
    this.state.money = Math.max(0, this.state.money);

    if (this.state.money >= due) {
      this.state.money -= due;
      this.logEvent(`Еженедельные расходы оплачены: -$${due}.`);
      return;
    }

    const paidNow = this.state.money;
    const unpaid = due - paidNow;
    this.state.money = 0;
    this.state.livingCostDebt += unpaid;
    this.state.creativeDebtLock = true;

    this.state.mood = Math.max(0, this.state.mood - 38);
    this.state.stress = Math.min(100, this.state.stress + 40);
    this.state.burnout = Math.min(100, this.state.burnout + 12);

    this.logEvent(`Не удалось оплатить жильё. Долг +$${unpaid} (итого $${this.state.livingCostDebt}).`);
  }

  private settleLivingDebtIfPossible() {
    if (this.state.livingCostDebt <= 0) {
      this.state.livingCostDebt = 0;
      this.state.creativeDebtLock = false;
      return;
    }

    if (this.state.money < this.state.livingCostDebt) {
      this.state.creativeDebtLock = true;
      return;
    }

    const paid = this.state.livingCostDebt;
    this.state.money -= paid;
    this.state.livingCostDebt = 0;
    this.state.creativeDebtLock = false;
    this.state.mood = Math.min(100, this.state.mood + 8);
    this.logEvent(`Погашен долг за жильё: -$${paid}. Творчество снова доступно.`);
  }

  private applyAutoHustleBonus(): string[] {
    const skillPool: (keyof PlayerState['skills'])[] = [
      'text',
      'flow',
      'beatmaking',
      'mixing',
      'visual',
      'promotion',
      'performance',
    ];

    const selected: (keyof PlayerState['skills'])[] = [];
    const bag = [...skillPool];
    while (selected.length < 3 && bag.length > 0) {
      const idx = Math.floor(Math.random() * bag.length);
      const picked = bag.splice(idx, 1)[0];
      selected.push(picked);
      // Give exp instead of direct level increase to respect the progression system
      const currentLevel = this.state.skills[picked].level;
      const expGain = Math.round(currentLevel * 50); // Scale with level
      this.addSkillExp(picked, expGain);
    }

    return selected.map((skillKey) => this.getPremiumSkillLabel(skillKey));
  }

  private getPremiumUpgradeLabel(key: PremiumUpgradeKey): string {
    const labels: Record<PremiumUpgradeKey, string> = {
      royaltyManager: I18n.t(I18n.t('Менеджер роялти')),
      autoHustle: I18n.t(I18n.t('Автотренинг')),
      musicloudPro: 'Musicloud Pro',
      unlimitedCard: I18n.t(I18n.t('Продюсерский пакет')),
    };
    return labels[key];
  }

  private getPremiumSkillLabel(skillKey: keyof PlayerState['skills']): string {
    const labels: Record<keyof PlayerState['skills'], string> = {
      text: I18n.t(I18n.t('Текст')),
      flow: I18n.t(I18n.t('Флоу')),
      beatmaking: 'Бит',
      mixing: I18n.t(I18n.t('Сведение')),
      visual: 'Вайб',
      promotion: I18n.t(I18n.t('Промо')),
      performance: I18n.t(I18n.t('Харизма')),
      schoolStudy: I18n.t(I18n.t('Учёба')),
    };
    return labels[skillKey];
  }

  private checkMonetizationUnlock() {
    if (this.state.monetizationUnlocked) {
      return;
    }

    if (this.state.stage >= 2 && this.state.examsPassed > 0) {
      this.state.monetizationUnlocked = true;
      this.state.pendingAdminMessage = 'Привет!\n\nМы внимательно следили за вашими релизами. Ваши треки уверенно набирают аудиторию, и мы видим в вас реальный потенциал.\n\nПлатформа принимает решение подключить вам базовую монетизацию. Продолжайте выпускать музыку — теперь ваш рост начнет приносить доход.\n\nС уважением, поддержка Musicloud.';
    }
  }
}

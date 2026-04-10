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

export type { PlayerState, TimePhase } from './PlayerState';
export type PremiumUpgradeKey = 'royaltyManager' | 'autoHustle' | 'musicloudPro' | 'unlimitedCard';

export class GameStateManager {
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
      playerName: 'Игрок',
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
      dayEndPending: false,
      dayEndReason: null,
      livingCostDebt: 0,
      creativeDebtLock: false,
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

  public addSkillExp(skillKey: keyof PlayerState['skills'], amount: number) {
    if (!this.state) return;
    const skill = this.state.skills[skillKey];
    skill.exp += amount;

    // Improved level up logic: level * 80 exp (was level * 100)
    // This makes progression more balanced across levels
    let needed = skill.level * 80;
    while (skill.exp >= needed) {
      skill.exp -= needed;
      skill.level += 1;
      needed = skill.level * 80;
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
        devOverrides: {
          ...defaults.devOverrides,
          ...(loadedState.devOverrides || {}),
        },
      };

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

  public applyPremiumDonation() {
    if (this.state) {
      this.state.money += 5000000;
      this.state.energy = Math.max(this.state.energy, 9999999);
      const maxLvl = 100;
      (Object.keys(this.state.skills) as (keyof PlayerState['skills'])[]).forEach(key => {
        this.state.skills[key].level = Math.max(maxLvl, this.state.skills[key].level);
      });
      this.save();
    }
  }

  public getState(): PlayerState {
    return this.state;
  }

  public getPlayerName(): string {
    return this.state.playerName?.trim() || 'Игрок';
  }

  public setPlayerName(name: string) {
    if (this.state) {
      this.state.playerName = name.trim();
      this.save();
    }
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
        this.queuePremiumNotification(`Авто-Хасл активен: +1 ${boostedSkills.join(', +1 ')}`);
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
      const oldFans = this.state.fans;
      this.state.fans = Math.max(0, this.state.fans + reviewTick.totalFanGain);

      const stageUp = StageProgression.checkStageUp(oldFans, this.state.fans);
      if (stageUp) {
        const canProgress = (stageUp.level === 2 && this.state.examsPassed > 0) || this.state.stage > 1 || stageUp.level <= 1;
        if (canProgress) {
          this.state.stage = stageUp.level;
          this.checkMonetizationUnlock();
          this.onStageUp(stageUp);
        }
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

  public applyActionEffects(energyCost: number, stateMods: Partial<PlayerState>): boolean {
    this.state.energy = Math.max(0, this.state.energy - energyCost);
    if (stateMods.money) this.state.money += stateMods.money;
    if (stateMods.mood) this.state.mood = Math.min(100, Math.max(0, this.state.mood + stateMods.mood));
    if (stateMods.stress) this.state.stress = Math.min(100, Math.max(0, this.state.stress + stateMods.stress));
    if (stateMods.burnout) this.state.burnout = Math.min(100, Math.max(0, this.state.burnout + stateMods.burnout));
    if (stateMods.studyReadiness) this.state.studyReadiness = Math.min(100, Math.max(0, this.state.studyReadiness + stateMods.studyReadiness));

    // Note: old skill update logic removed. Skills are now updated via ActionsConfig.skillExp explicitly in HubScene or Minigames

    if (this.state.energy <= 0) {
      this.state.dayEndPending = true;
      this.state.dayEndReason = 'energy';
      this.save();
      this.onDayEnd();
      return true; // Day ended, don't advance phase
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
    const oldFans = this.state.fans;
    this.state.fans = Math.max(0, this.state.fans + amount);
    
    // Check for stage progression
    const stageUp = StageProgression.checkStageUp(oldFans, this.state.fans);
    if (stageUp) {
      const canProgress = (stageUp.level === 2 && this.state.examsPassed > 0) || this.state.stage > 1 || stageUp.level <= 1;
      if (canProgress) {
        this.state.stage = stageUp.level;
        this.checkMonetizationUnlock();
        this.onStageUp(stageUp);
      }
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
    
    // Popularity thresholds for each stage: 50% for stage 2, 65% for stage 3, 80% for stage 4, 95% for stage 5
    const popularityRequirements = [0, 50, 65, 80, 95];
    
    // Check if we can advance to the next stage based on popularity
    for (let targetStage = currentStage + 1; targetStage <= 5; targetStage++) {
      const popRequired = popularityRequirements[targetStage - 1];
      
      // Can advance if: 1) have enough popularity, 2) not more than 1 stage ahead of fan-based stage
      if (this.state.popularity >= popRequired && targetStage <= fanBasedStage + 1 && targetStage > this.state.stage) {
        // Only trigger if this is a new threshold crossing
        if (oldPopularity < popRequired) {
          const stageInfo = StageProgression.getStageInfo(this.state.fans);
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
    const trueStage = Math.max(stage, StageProgression.getStageLevel(this.state.fans));
    this.state.stage = Math.max(1, trueStage);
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

  public purchasePremiumUpgrade(key: PremiumUpgradeKey): { ok: boolean; message: string } {
    if (this.state.premiumUpgrades[key]) {
      return { ok: false, message: 'Улучшение уже куплено.' };
    }

    this.state.premiumUpgrades[key] = true;

    if (key === 'unlimitedCard') {
      this.applyPremiumDonation();
    }

    if (key === 'musicloudPro') {
      const boosted = TrackManager.getInstance().applyMusicloudProToCurrentTracks();
      if (boosted.boostedTracks > 0) {
        this.queuePremiumNotification(
          `Musicloud Pro синхронизирован: буст применён к ${boosted.boostedTracks} трекам (+${boosted.totalAddedViews.toLocaleString()} просмотров).`
        );
      }
    }

    this.save();
    return { ok: true, message: 'Покупка подтверждена. Улучшение активно навсегда.' };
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

  private getPremiumSkillLabel(skillKey: keyof PlayerState['skills']): string {
    const labels: Record<keyof PlayerState['skills'], string> = {
      text: 'Текст',
      flow: 'Флоу',
      beatmaking: 'Бит',
      mixing: 'Сведение',
      visual: 'Вайб',
      promotion: 'Промо',
      performance: 'Харизма',
      schoolStudy: 'Учёба',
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

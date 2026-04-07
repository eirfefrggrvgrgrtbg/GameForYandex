import { SaveLoadService } from './SaveLoadService';
import type { PlayerState } from './PlayerState';
import { EventManager } from '../logic/EventManager';
import { StageProgression } from '../logic/StageProgression';
import { EndingResolver } from '../logic/EndingResolver';
import { TrackManager } from './TrackManager';

export type { PlayerState, TimePhase } from './PlayerState';
export type PremiumUpgradeKey = 'royaltyManager' | 'autoHustle' | 'musicloudPro';

export class GameStateManager {
  private static instance: GameStateManager;
  private state: PlayerState;

  // We emit events when state changes so UI can react (though Phaser scenes can also just poll in update)
  public onStateChange: () => void = () => {};
  public onDayEnd: () => void = () => {};
  public onStageUp: (stageInfo: any) => void = () => {};
  public onEndingTriggered: () => void = () => {};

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
      skills: {
        text: { level: 1, exp: 0 },
        flow: { level: 1, exp: 0 },
        beatmaking: { level: 1, exp: 0 },
        mixing: { level: 1, exp: 0 },
        visual: { level: 1, exp: 0 },
        promotion: { level: 1, exp: 0 },
        performance: { level: 1, exp: 0 },
        schoolStudy: { level: 1, exp: 0 }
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
      },
      premiumNotifications: [],
      livingCostDebt: 0,
      creativeDebtLock: false,
    };
  }

  public addSkillExp(skillKey: keyof PlayerState['skills'], amount: number) {
    if (!this.state) return;
    const skill = this.state.skills[skillKey];
    skill.exp += amount;
    
    // Level up logic (requires level * 100 exp)
    let needed = skill.level * 100;
    while (skill.exp >= needed) {
      skill.exp -= needed;
      skill.level += 1;
      needed = skill.level * 100;
    }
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
      };
    }
  }

  public resetForNewGame() {
    this.state = this.getDefaultState();
    TrackManager.getInstance().reset();
    this.save();
  }

  public getState(): PlayerState {
    return this.state;
  }

  public setPlayerName(name: string) {
    const trimmed = name.trim().slice(0, 20);
    this.state.playerName = trimmed.length > 0 ? trimmed : 'Игрок';
    this.save();
  }

  public getPlayerName(): string {
    return this.state.playerName?.trim() || 'Игрок';
  }

  public save() {
    this.settleLivingDebtIfPossible();
    SaveLoadService.save('player_save', this.state);
    this.onStateChange();
  }

  public advancePhase() {
    if (this.state.phase === 'Morning') {
      this.state.phase = 'Day';
    } else if (this.state.phase === 'Day') {
      this.state.phase = 'Evening';
    } else {
      // Evening ends, trigger End Of Day
      this.onDayEnd();
      return; 
    }
    this.save();
  }

  public advanceDay() {
    this.state.day += 1;
    this.state.phase = 'Morning';
    this.state.energy = Math.max(100 - this.state.burnout, 50); // Burnout caps max energy roughly
    
    // Day reset logic
    this.state.studyReadiness = Math.max(0, this.state.studyReadiness - 20); // Drops daily
    this.state.stress = Math.max(0, this.state.stress - 10);
    this.state.mood = Math.max(0, this.state.mood - 5);

    if (this.state.premiumUpgrades.autoHustle) {
      const boostedSkills = this.applyAutoHustleBonus();
      if (boostedSkills.length > 0) {
        this.queuePremiumNotification(`Авто-Хасл активен: +1 ${boostedSkills.join(', +1 ')}`);
      }
    }

    // Weekly living costs scale with career phase.
    if (this.state.day % 7 === 0) {
      this.applyWeeklyLivingCost();
    }

    // Resolve delayed critic reviews (Drop -> Review -> Boom)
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
    });

    if (reviewTick.totalRevenue !== 0) {
      this.state.money += reviewTick.totalRevenue;
    }

    if (reviewTick.totalMoodBoost !== 0) {
      this.state.mood = Math.min(100, Math.max(0, this.state.mood + reviewTick.totalMoodBoost));
    }

    if (reviewTick.totalPopularityGain !== 0) {
      this.state.popularity = Math.min(100, Math.max(0, this.state.popularity + reviewTick.totalPopularityGain));
    }

    if (reviewTick.totalFanGain !== 0) {
      const oldFans = this.state.fans;
      this.state.fans = Math.max(0, this.state.fans + reviewTick.totalFanGain);

      const stageUp = StageProgression.checkStageUp(oldFans, this.state.fans);
      if (stageUp) {
        this.state.stage = stageUp.level;
        this.checkMonetizationUnlock();
        this.onStageUp(stageUp);
      }
    }

    if (this.state.premiumUpgrades.royaltyManager) {
      const royalty = TrackManager.getInstance().getRoyaltyManagerPayout();
      if (royalty.amount > 0 && royalty.trackName) {
        this.state.money += royalty.amount;
        this.queuePremiumNotification(`Менеджер Роялти: +$${royalty.amount} от \"${royalty.trackName}\".`);
      }
    }

    // Roll daily event (35% chance)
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

  public applyActionEffects(energyCost: number, stateMods: Partial<PlayerState>) {
    this.state.energy -= energyCost;
    if (stateMods.money) this.state.money += stateMods.money;
    if (stateMods.mood) this.state.mood = Math.min(100, Math.max(0, this.state.mood + stateMods.mood));
    if (stateMods.stress) this.state.stress = Math.min(100, Math.max(0, this.state.stress + stateMods.stress));
    if (stateMods.burnout) this.state.burnout = Math.min(100, Math.max(0, this.state.burnout + stateMods.burnout));
    if (stateMods.studyReadiness) this.state.studyReadiness = Math.min(100, Math.max(0, this.state.studyReadiness + stateMods.studyReadiness));
    
    // Note: old skill update logic removed. Skills are now updated via ActionsConfig.skillExp explicitly in HubScene or Minigames
    
    this.advancePhase(); // Executing an action consumes the phase
  }

  public addFans(amount: number) {
    const oldFans = this.state.fans;
    this.state.fans = Math.max(0, this.state.fans + amount);
    
    // Check for stage progression
    const stageUp = StageProgression.checkStageUp(oldFans, this.state.fans);
    if (stageUp) {
      this.state.stage = stageUp.level;
      this.checkMonetizationUnlock();
      this.onStageUp(stageUp);
    }
    
    this.save();
  }

  public addPopularity(amount: number) {
    this.state.popularity = Math.max(0, Math.min(100, this.state.popularity + amount));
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
    this.state.stage = Math.max(1, stage);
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
    const byStage: Record<number, number> = {
      1: 10,
      2: 50,
      3: 190,
      4: 540,
      5: 1800,
    };
    return byStage[stageLevel] ?? 1800;
  }

  public purchasePremiumUpgrade(key: PremiumUpgradeKey, price: number): { ok: boolean; message: string } {
    if (this.state.premiumUpgrades[key]) {
      return { ok: false, message: 'Улучшение уже куплено.' };
    }

    if (this.state.money < price) {
      return { ok: false, message: `Нужно $${price.toLocaleString()}.` };
    }

    this.state.money -= price;
    this.state.premiumUpgrades[key] = true;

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

    if (this.state.money >= due) {
      this.state.money -= due;
      this.logEvent(`Еженедельные расходы оплачены: -$${due}.`);
      return;
    }

    const paidNow = Math.max(0, this.state.money);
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
      this.state.skills[picked].level += 1;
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
      performance: 'Перфоманс',
      schoolStudy: 'Учёба',
    };
    return labels[skillKey];
  }

  private checkMonetizationUnlock() {
    if (this.state.monetizationUnlocked) {
      return;
    }

    if (this.state.stage >= 2) {
      this.state.monetizationUnlocked = true;
      this.state.pendingAdminMessage = 'Школа позади. Домашек больше нет. Musicloud предложил монетизацию. Теперь я локальный артист, но город уже ждёт.';
    }
  }
}

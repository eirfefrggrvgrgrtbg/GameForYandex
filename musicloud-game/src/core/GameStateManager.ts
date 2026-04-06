import { SaveLoadService } from './SaveLoadService';
import type { PlayerState } from './PlayerState';

export type { PlayerState, TimePhase } from './PlayerState';

export class GameStateManager {
  private static instance: GameStateManager;
  private state: PlayerState;

  // We emit events when state changes so UI can react (though Phaser scenes can also just poll in update)
  public onStateChange: () => void = () => {};
  public onDayEnd: () => void = () => {};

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
      money: 50,
      energy: 100,
      day: 1,
      phase: 'Morning',
      mood: 80,
      stress: 0,
      burnout: 0,
      popularity: 0,
      fans: 0,
      stage: 1,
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
        performance: { level: 1, exp: 0 }
      }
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
      this.state = { ...this.getDefaultState(), ...loadedState };
    }
  }

  public getState(): PlayerState {
    return this.state;
  }

  public save() {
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

    // Weekly rent or allowance
    if (this.state.day % 7 === 0) {
      if (this.state.stage === 1) this.state.money += 50; // Allowance
      else this.state.money -= 100; // Rent
    }

    this.save();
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
    this.state.fans = Math.max(0, this.state.fans + amount);
    this.save();
  }

  public addPopularity(amount: number) {
    this.state.popularity = Math.max(0, Math.min(100, this.state.popularity + amount));
    this.save();
  }
}

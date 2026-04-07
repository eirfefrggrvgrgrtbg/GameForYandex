import { GameStateManager } from '../core/GameStateManager';

export interface ConcertResult {
  success: boolean;
  fansGained: number;
  moneyGained: number;
  message: string;
}

export interface TourResult {
  success: boolean;
  fansGained: number;
  moneyGained: number;
  message: string;
}

export class CareerManager {
  private static getStageIncomeMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const table: Record<number, number> = {
      1: 0.4,
      2: 0.9,
      3: 2.05,
      4: 4.2,
      5: 11,
    };
    return table[stageLevel] ?? 11;
  }

  private static getStageCostMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const table: Record<number, number> = {
      1: 1,
      2: 1.22,
      3: 1.95,
      4: 3.85,
      5: 6.4,
    };
    return table[stageLevel] ?? 6.4;
  }

  private static getStageFanMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const table: Record<number, number> = {
      1: 0.9,
      2: 1.18,
      3: 1.62,
      4: 2.55,
      5: 4.0,
    };
    return table[stageLevel] ?? 4.0;
  }

  static getConcertEconomy(type: 'local' | 'club' | 'major', stage: number): { cost: number; energyCost: number; baseFans: number; baseMoney: number; risk: number } {
    let cost = 0;
    let energyCost = 0;
    let baseFans = 0;
    let baseMoney = 0;
    let risk = 0;

    if (type === 'local') {
      energyCost = 28;
      baseFans = 20;
      baseMoney = 45;
      risk = 0.08;
    } else if (type === 'club') {
      cost = 130;
      energyCost = 50;
      baseFans = 140;
      baseMoney = 260;
      risk = 0.18;
    } else {
      cost = 700;
      energyCost = 72;
      baseFans = 900;
      baseMoney = 1900;
      risk = 0.42;
    }

    const costMult = this.getStageCostMultiplier(stage);
    const incomeMult = this.getStageIncomeMultiplier(stage);
    const fanMult = this.getStageFanMultiplier(stage);

    return {
      cost: Math.round(cost * costMult),
      energyCost,
      baseFans: Math.round(baseFans * fanMult),
      baseMoney: Math.round(baseMoney * incomeMult),
      risk,
    };
  }

  static getTourEconomy(type: 'small' | 'medium' | 'major', stage: number): { cost: number; energyCost: number; baseFans: number; baseMoney: number; risk: number } {
    let cost = 0;
    let energyCost = 0;
    let baseFans = 0;
    let baseMoney = 0;
    let risk = 0;

    if (type === 'small') {
      cost = 1200;
      energyCost = 85;
      baseFans = 4500;
      baseMoney = 5800;
      risk = 0.24;
    } else if (type === 'medium') {
      cost = 3500;
      energyCost = 100;
      baseFans = 18000;
      baseMoney = 30000;
      risk = 0.36;
    } else {
      cost = 12000;
      energyCost = 120;
      baseFans = 52000;
      baseMoney = 120000;
      risk = 0.52;
    }

    const costMult = this.getStageCostMultiplier(stage);
    const incomeMult = this.getStageIncomeMultiplier(stage);
    const fanMult = this.getStageFanMultiplier(stage);

    return {
      cost: Math.round(cost * costMult),
      energyCost,
      baseFans: Math.round(baseFans * fanMult),
      baseMoney: Math.round(baseMoney * incomeMult),
      risk,
    };
  }
  
  static processConcert(type: 'local' | 'club' | 'major'): ConcertResult {
    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();
    const economy = this.getConcertEconomy(type, state.stage);
    const { cost, energyCost, baseFans, baseMoney, risk } = economy;

    // Success chance mod by performance skill, popularity, burnout
    const perfSkill = state.skills.performance.level;
    const failChance = Math.max(0, risk - (perfSkill * 0.02) - (state.popularity * 0.001) + (state.burnout * 0.005));

    const isSuccess = Math.random() > failChance;

    mgr.applyActionEffects(energyCost, { money: -cost });

    if (isSuccess) {
      const fansGain = Math.round(baseFans * (1 + (perfSkill * 0.1)));
      const moneyGain = Math.round(baseMoney * (1 + (perfSkill * 0.05)));
      
      mgr.addFans(fansGain);
      mgr.applyActionEffects(0, { money: moneyGain, mood: 10, stress: 5 });
      mgr.addSkillExp('performance', type === 'local' ? 10 : type === 'club' ? 25 : 50);

      return {
        success: true,
        fansGained: fansGain,
        moneyGained: moneyGain,
        message: `Отличный концерт! Толпа в восторге. +${fansGain} фанатов, +$${moneyGain}.`
      };
    } else {
      // Failure
      mgr.applyActionEffects(0, { mood: -20, stress: 30, burnout: 10 });
      return {
        success: false,
        fansGained: 0,
        moneyGained: 0,
        message: `Провал... Аппаратура сломалась, ты забыл текст. Зрители недовольны.`
      };
    }
  }

  static processTour(type: 'small' | 'medium' | 'major'): TourResult {
    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();
    const economy = this.getTourEconomy(type, state.stage);
    const { cost, energyCost, baseFans, baseMoney, risk } = economy;

    const perfSkill = state.skills.performance.level;
    const failChance = Math.max(0, risk - (perfSkill * 0.03) - (state.popularity * 0.002) + (state.burnout * 0.01));

    const isSuccess = Math.random() > failChance;

    mgr.applyActionEffects(Math.min(state.energy, energyCost), { money: -cost, burnout: type === 'major' ? 30 : 15 });

    if (isSuccess) {
      const fansGain = Math.round(baseFans * (1 + (perfSkill * 0.1)));
      const moneyGain = Math.round(baseMoney * (1 + (perfSkill * 0.05)));
      
      mgr.addFans(fansGain);
      mgr.applyActionEffects(0, { money: moneyGain, mood: 20 });
      mgr.addSkillExp('performance', type === 'small' ? 50 : type === 'medium' ? 100 : 200);

      return {
        success: true,
        fansGained: fansGain,
        moneyGained: moneyGain,
        message: `Успешный тур! Билеты распроданы, фанаты счастливы. +${fansGain} фанатов, +$${moneyGain}.`
      };
    } else {
      mgr.applyActionEffects(0, { mood: -30, stress: 40, burnout: 20 });
      return {
        success: false,
        fansGained: 0,
        moneyGained: 0,
        message: `Тур обернулся катастрофой! Отмены концертов, скандалы. Огромные убытки и стресс.`
      };
    }
  }
}

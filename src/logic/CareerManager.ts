import { I18n } from '../i18n/I18n';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import type { ConcertAnswerEffects, ConcertTier } from '../data/ConcertScenarios';

export interface ConcertModeConfig {
  tier: ConcertTier;
  title: string;
  venue: string;
  riskLabel: 'Низкий' | 'Средний' | 'Высокий';
  questionCount: number;
  minStage: number;
  minFans: number;
  energyCost: number;
  entryCost: number;
  potential: {
    money: { min: number; max: number };
    fans: { min: number; max: number };
    listens: { min: number; max: number };
    popularity: { min: number; max: number };
    stress: { min: number; max: number };
    mood: { min: number; max: number };
  };
}

export interface ConcertSessionResult {
  success: boolean;
  dayEnded: boolean;
  moneyDelta: number;
  entryCost: number;
  fansDelta: number;
  listensDelta: number;
  popularityDelta: number;
  stressDelta: number;
  moodDelta: number;
  performanceExp: number;
  summary: string;
  notes: string[];
  affectedTracks: string[];
}

export interface TourResult {
  success: boolean;
  fansGained: number;
  moneyGained: number;
  message: string;
}

type TierBase = {
  title: string;
  venue: string;
  riskLabel: 'Низкий' | 'Средний' | 'Высокий';
  questionCount: number;
  minStage: number;
  minFans: number;
  entryCost: number;
  energyCost: number;
  ranges: ConcertModeConfig['potential'];
};

const TIER_BASE: Record<ConcertTier, TierBase> = {
  niche: {
    title: I18n.t('Нишевый концерт'),
    venue: 'Небольшой клуб',
    riskLabel: 'Низкий',
    questionCount: 3,
    minStage: 3,
    minFans: 1200,
    entryCost: 0,
    energyCost: 24,
    ranges: {
      money: { min: -10, max: 60 },
      fans: { min: -5, max: 25 },
      listens: { min: 0, max: 80 },
      popularity: { min: 0, max: 1 },
      stress: { min: -3, max: 8 },
      mood: { min: -5, max: 5 },
    },
  },
  medium: {
    title: I18n.t('Средний концерт'),
    venue: 'Клубная площадка',
    riskLabel: 'Средний',
    questionCount: 5,
    minStage: 3,
    minFans: 2600,
    entryCost: 90,
    energyCost: 36,
    ranges: {
      money: { min: -25, max: 130 },
      fans: { min: -10, max: 60 },
      listens: { min: 0, max: 200 },
      popularity: { min: 0, max: 2 },
      stress: { min: -5, max: 12 },
      mood: { min: -8, max: 8 },
    },
  },
  high: {
    title: I18n.t('Высокий концерт'),
    venue: 'Большая арена',
    riskLabel: 'Высокий',
    questionCount: 7,
    minStage: 4,
    minFans: 7000,
    entryCost: 320,
    energyCost: 52,
    ranges: {
      money: { min: -50, max: 550 },
      fans: { min: -20, max: 140 },
      listens: { min: 0, max: 500 },
      popularity: { min: 0, max: 3 },
      stress: { min: -8, max: 18 },
      mood: { min: -10, max: 10 },
    },
  },
};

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

  private static clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  static getConcertModeConfig(tier: ConcertTier, stage: number, fans: number): ConcertModeConfig {
    const base = TIER_BASE[tier];
    const stageLevel = Math.max(1, Math.min(5, stage));
    const fanCount = Math.max(0, fans);

    const incomeScale = this.clamp(1 + (stageLevel - 3) * 0.18 + Math.log10(fanCount + 1) * 0.05, 0.9, 1.7);
    const fanScale = this.clamp(1 + (stageLevel - 3) * 0.14 + Math.log10(fanCount + 1) * 0.06, 0.85, 1.8);
    const listenScale = this.clamp(1 + (stageLevel - 3) * 0.22 + Math.log10(fanCount + 1) * 0.08, 0.9, 2.2);

    return {
      tier,
      title: base.title,
      venue: base.venue,
      riskLabel: base.riskLabel,
      questionCount: base.questionCount,
      minStage: base.minStage,
      minFans: base.minFans,
      energyCost: Math.round(base.energyCost + Math.max(0, stageLevel - 3) * 3),
      entryCost: Math.round(base.entryCost * (1 + Math.max(0, stageLevel - 3) * 0.35)),
      potential: {
        money: {
          min: base.ranges.money.min,
          max: Math.round(base.ranges.money.max * incomeScale),
        },
        fans: {
          min: base.ranges.fans.min,
          max: Math.round(base.ranges.fans.max * fanScale),
        },
        listens: {
          min: base.ranges.listens.min,
          max: Math.round(base.ranges.listens.max * listenScale),
        },
        popularity: {
          min: base.ranges.popularity.min,
          max: base.ranges.popularity.max,
        },
        stress: {
          min: base.ranges.stress.min,
          max: base.ranges.stress.max,
        },
        mood: {
          min: base.ranges.mood.min,
          max: base.ranges.mood.max,
        },
      },
    };
  }

  static resolveConcertSession(tier: ConcertTier, totals: ConcertAnswerEffects): ConcertSessionResult {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const cfg = this.getConcertModeConfig(tier, state.stage, state.fans);

    if (state.stage < cfg.minStage || state.fans < cfg.minFans || state.energy < cfg.energyCost || state.money < cfg.entryCost) {
      return {
        success: false,
        dayEnded: false,
        moneyDelta: 0,
        entryCost: 0,
        fansDelta: 0,
        listensDelta: 0,
        popularityDelta: 0,
        stressDelta: 0,
        moodDelta: 0,
        performanceExp: 0,
        summary: 'Концерт не состоялся: условия больше не выполнены.',
        notes: ['Проверь энергию, деньги, этап и фан-базу.'],
        affectedTracks: [],
      };
    }

    const perfSkill = state.skills.performance.level;
    const perfBonus = this.clamp((perfSkill - 1) * 0.06, 0, 0.42);
    const stressPenalty = this.clamp(state.stress / 220 + state.burnout / 260, 0, 0.45);
    const fanTrust = this.clamp(Math.log10(Math.max(1, state.fans) + 1) * 0.06, 0, 0.22);
    const concertMomentum = this.clamp(Math.log2(state.totalConcerts + 1) * 0.03, 0, 0.18);

    const moneyRaw = this.clamp(totals.money, cfg.potential.money.min, cfg.potential.money.max);
    const fansRaw = this.clamp(totals.fans, cfg.potential.fans.min, cfg.potential.fans.max);
    const listensRaw = this.clamp(totals.listens, cfg.potential.listens.min, cfg.potential.listens.max);
    const popularityRaw = this.clamp(totals.popularity, -2, cfg.potential.popularity.max);
    const stressRaw = this.clamp(totals.stress, cfg.potential.stress.min, cfg.potential.stress.max);
    const moodRaw = this.clamp(totals.mood, cfg.potential.mood.min, cfg.potential.mood.max);

    const moneyAdjusted = Math.round(moneyRaw * (1 + perfBonus * 0.32 - stressPenalty * 0.2));
    const fansAdjusted = Math.round(fansRaw * (1 + perfBonus * 0.45 - stressPenalty * 0.35));
    const listensAdjusted = Math.max(
      0,
      Math.round(listensRaw * (1 + perfBonus * 0.6 + fanTrust + concertMomentum - stressPenalty * 0.45)),
    );

    let popularityAdjusted = popularityRaw;
    if (popularityAdjusted > 0) {
      const baseChance = tier === 'niche' ? 0.22 : tier === 'medium' ? 0.32 : 0.44;
      const chance = this.clamp(baseChance + perfBonus * 0.25 + fanTrust * 0.2 - stressPenalty * 0.2, 0.08, 0.75);
      if (Math.random() > chance) {
        popularityAdjusted = 0;
      }
    }
    popularityAdjusted = this.clamp(
      popularityAdjusted,
      -2,
      tier === 'niche' ? 1 : tier === 'medium' ? 2 : 3,
    );

    const stressAdjusted = Math.round(stressRaw * (1 + stressPenalty * 0.35));
    const moodAdjusted = Math.round(moodRaw * (1 + perfBonus * 0.25 - stressPenalty * 0.2));
    const moneyDelta = moneyAdjusted - cfg.entryCost;

    const listenBoost = TrackManager.getInstance().applyConcertListenBoost(listensAdjusted);

    const dayEnded = gsm.applyActionEffects(cfg.energyCost, {
      money: moneyDelta,
      mood: moodAdjusted,
      stress: stressAdjusted,
    });

    if (fansAdjusted !== 0) {
      gsm.addFans(fansAdjusted);
    }
    if (popularityAdjusted !== 0) {
      gsm.addPopularity(popularityAdjusted);
    }

    const baseExp = tier === 'niche' ? 16 : tier === 'medium' ? 28 : 42;
    const performanceExp = this.clamp(
      Math.round(baseExp + Math.max(0, fansAdjusted) / 12 + listensAdjusted / 160),
      baseExp,
      tier === 'high' ? 120 : 90,
    );
    gsm.addSkillExp('performance', performanceExp);

    const score =
      moneyDelta +
      fansAdjusted * 3 +
      listensAdjusted * 0.22 +
      popularityAdjusted * 160 +
      moodAdjusted * 10 -
      Math.max(0, stressAdjusted) * 9;
    const successThreshold = tier === 'niche' ? 40 : tier === 'medium' ? 170 : 430;
    const success = score >= successThreshold;

    if (success) {
      gsm.incrementConcerts();
    }

    const summary = success
      ? `${cfg.title}: выступление зашло, ты усилил позицию в лайве.`
      : `${cfg.title}: концерт прошел тяжело, зал принял неоднозначно.`;

    const notes: string[] = [];
    if (moneyDelta > 0) {
      notes.push(`Чистый заработок: +$${moneyDelta}.`);
    } else {
      notes.push(`По деньгам вышел минус: $${moneyDelta}.`);
    }
    notes.push(`Прослушивания от концерта: +${listenBoost.appliedViews}.`);
    if (popularityAdjusted > 0) {
      notes.push(`Популярность выросла на +${popularityAdjusted}.`);
    } else if (popularityAdjusted < 0) {
      notes.push(`Популярность просела на ${popularityAdjusted}.`);
    }
    if (stressAdjusted >= 10) {
      notes.push('Высокий накал сцены сильно поднял стресс.');
    }

    return {
      success,
      dayEnded,
      moneyDelta,
      entryCost: cfg.entryCost,
      fansDelta: fansAdjusted,
      listensDelta: listenBoost.appliedViews,
      popularityDelta: popularityAdjusted,
      stressDelta: stressAdjusted,
      moodDelta: moodAdjusted,
      performanceExp,
      summary,
      notes,
      affectedTracks: listenBoost.affectedTracks,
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
        message: I18n.t(`Успешный тур! Билеты распроданы, фанаты счастливы. +${fansGain} фанатов, +$${moneyGain}.`)
      };
    }

    mgr.applyActionEffects(0, { mood: -30, stress: 40, burnout: 20 });
    return {
      success: false,
      fansGained: 0,
      moneyGained: 0,
      message: I18n.t('Тур прошел тяжело: отмены концертов, сложные переговоры, большие расходы и стресс.')
    };
  }
}

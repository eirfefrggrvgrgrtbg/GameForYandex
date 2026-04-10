/**
 * QuestsConfig.ts — Stage-based quest definitions for Musicloud.
 * Each stage has a pool of quests. Active quests are shown in the left widget.
 * Rewards are intentionally modest to keep economy stable and avoid free popularity spikes.
 */

export interface QuestReward {
  money?: number;
  popularity?: number;
  energy?: number;
  mood?: number;
}

export interface QuestDef {
  id: string;
  stage: number;
  title: string;
  description: string;
  icon: string;
  type: 'main' | 'side';              // main = story progression, side = optional
  target: number;                      // target amount to complete
  checkKey: string;                    // key used to check progress in PlayerState or counters
  reward: QuestReward;
  rewardLabel: string;                 // e.g. "+$15"
  order: number;                       // display priority within stage
}

// How many quests are visible at once per stage
export const QUESTS_VISIBLE_PER_STAGE: Record<number, number> = {
  1: 3,
  2: 3,
  3: 4,
  4: 4,
  5: 4,
};

// ===== STAGE 1: Школа и первая популярность =====
// Available: подработки (fastfood, waiter, loader), school, studio (text, beat), track release
// NOT available: concerts, tours, clips, pro equipment, feat
const STAGE_1_QUESTS: QuestDef[] = [
  {
    id: 's1_first_job', stage: 1, title: 'Первая подработка',
    description: 'Зайди в «Работа» и выполни 1 смену',
    icon: '🍔',
    type: 'main', target: 1, checkKey: 'jobs_done',
    reward: { money: 5, energy: 5 }, rewardLabel: '+$5, +5 Энергии', order: 1,
  },
  {
    id: 's1_write_lyrics', stage: 1, title: 'Первые рифмы',
    description: 'Зайди в «Навыки» и подними «Текст» до 2', icon: '✍️',
    type: 'main', target: 2, checkKey: 'skill_text',
    reward: { mood: 5 }, rewardLabel: '+5🙂', order: 2,
  },
  {
    id: 's1_first_track', stage: 1, title: 'Первый трек',
    description: 'Зайди в «Музыка» и выпусти 1 трек', icon: '🎵',
    type: 'main', target: 1, checkKey: 'totalReleases',
    reward: { money: 20, popularity: 1 }, rewardLabel: '+$20 +1⭐', order: 3,
  },
  {
    id: 's1_earn_money', stage: 1, title: 'На плаву',
    description: 'Зайди в «Работа» и накопи $80', icon: '💰',
    type: 'side', target: 80, checkKey: 'money',
    reward: { money: 15 }, rewardLabel: '+$15', order: 4,
  },
  {
    id: 's1_do_homework', stage: 1, title: 'Сдай домашку',
    description: 'Зайди в «Дом» и подними учёбу до 60%', icon: '📚',
    type: 'main', target: 60, checkKey: 'studyReadiness',
    reward: { money: 10, mood: 5 }, rewardLabel: '+$10 +5🙂', order: 5,
  },
  {
    id: 's1_skill_text_3', stage: 1, title: 'Прокачай текст',
    description: 'Зайди в «Навыки» и подними «Текст» до 3', icon: '✏️',
    type: 'side', target: 3, checkKey: 'skill_text',
    reward: { money: 15, popularity: 1 }, rewardLabel: '+$15 +1⭐', order: 6,
  },
  {
    id: 's1_three_jobs', stage: 1, title: 'Стабильный доход',
    description: 'Зайди в «Работа» и выполни 3 смены', icon: '💼',
    type: 'side', target: 3, checkKey: 'jobs_done',
    reward: { money: 20 }, rewardLabel: '+$20', order: 7,
  },
  {
    id: 's1_two_tracks', stage: 1, title: 'Набираем обороты',
    description: 'Зайди в «Музыка» и выпусти 2 трека', icon: '🎶',
    type: 'side', target: 2, checkKey: 'totalReleases',
    reward: { money: 25, popularity: 2 }, rewardLabel: '+$25 +2⭐', order: 8,
  },
  {
    id: 's1_jobs_5', stage: 1, title: 'Рабочий ритм',
    description: 'Зайди в «Работа» и доведи смены до 5', icon: '🧤',
    type: 'side', target: 5, checkKey: 'jobs_done',
    reward: { money: 18, energy: 6 }, rewardLabel: '+$18 +6⚡', order: 9,
  },
  {
    id: 's1_release_3', stage: 1, title: 'Третий дроп',
    description: 'Зайди в «Музыка» и выпусти 3 трека', icon: '💿',
    type: 'main', target: 3, checkKey: 'totalReleases',
    reward: { money: 28, mood: 6 }, rewardLabel: '+$28 +6🙂', order: 10,
  },
  {
    id: 's1_money_120', stage: 1, title: 'Финансовый запас',
    description: 'Зайди в «Работа» и накопи $120', icon: '💵',
    type: 'side', target: 120, checkKey: 'money',
    reward: { money: 20 }, rewardLabel: '+$20', order: 11,
  },
  {
    id: 's1_study_80', stage: 1, title: 'Крепкая база',
    description: 'Зайди в «Дом» и подними учёбу до 80%', icon: '📘',
    type: 'main', target: 80, checkKey: 'studyReadiness',
    reward: { mood: 8 }, rewardLabel: '+8🙂', order: 12,
  },
  {
    id: 's1_skill_beat_2', stage: 1, title: 'Пульс бита',
    description: 'Зайди в «Навыки» и подними «Биты» до 2', icon: '🥁',
    type: 'side', target: 2, checkKey: 'skill_beatmaking',
    reward: { money: 14, energy: 4 }, rewardLabel: '+$14 +4⚡', order: 13,
  },
  {
    id: 's1_skill_flow_2', stage: 1, title: 'Держи флоу',
    description: 'Зайди в «Навыки» и подними «Флоу» до 2', icon: '🌊',
    type: 'side', target: 2, checkKey: 'skill_flow',
    reward: { mood: 6 }, rewardLabel: '+6🙂', order: 14,
  },
  {
    id: 's1_skill_mix_2', stage: 1, title: 'Чистый звук',
    description: 'Зайди в «Навыки» и подними «Mix» до 2', icon: '🎚️',
    type: 'side', target: 2, checkKey: 'skill_mixing',
    reward: { money: 12, mood: 5 }, rewardLabel: '+$12 +5🙂', order: 15,
  },
  {
    id: 's1_views_90', stage: 1, title: 'Первые цифры',
    description: 'Зайди в «Музыка» и доведи трек до 90 просмотров', icon: '👁',
    type: 'side', target: 90, checkKey: 'best_track_views',
    reward: { money: 18 }, rewardLabel: '+$18', order: 16,
  },
];

// ===== STAGE 2: Локальная звезда (500+ fans) =====
// Available: new jobs (office, mixing, ghostwrite, call center), equipment shop, feat, monetization
const STAGE_2_QUESTS: QuestDef[] = [
  {
    id: 's2_release_3', stage: 2, title: 'Дроп-марафон',
    description: 'Зайди в «Музыка» и доведи релизы до 3', icon: '🎵',
    type: 'main', target: 3, checkKey: 'totalReleases',
    reward: { money: 30, popularity: 2 }, rewardLabel: '+$30 +2⭐', order: 1,
  },
  {
    id: 's2_earn_200', stage: 2, title: 'Рента закрыта',
    description: 'Зайди в «Работа» и накопи $200', icon: '💰',
    type: 'main', target: 200, checkKey: 'money',
    reward: { money: 25 }, rewardLabel: '+$25', order: 2,
  },
  {
    id: 's2_skill_beat_4', stage: 2, title: 'Битмейкер',
    description: 'Зайди в «Навыки» и подними «Биты» до 4', icon: '🥁',
    type: 'side', target: 4, checkKey: 'skill_beatmaking',
    reward: { money: 20, popularity: 1 }, rewardLabel: '+$20 +1⭐', order: 3,
  },
  {
    id: 's2_fans_1000', stage: 2, title: '1K фанатов',
    description: 'Зайди в «Музыка» и доведи фанатов до 1000', icon: '👥',
    type: 'main', target: 1000, checkKey: 'fans',
    reward: { money: 40, popularity: 3 }, rewardLabel: '+$40 +3⭐', order: 4,
  },
  {
    id: 's2_buy_equipment', stage: 2, title: 'Апгрейд сетапа',
    description: 'Купи 2 оборудование во вкладке "Оборудование"', icon: '🎸',
    type: 'side', target: 1, checkKey: 'equipment_count',
    reward: { money: 15, mood: 5 }, rewardLabel: '+$15 +5🙂', order: 5,
  },
  {
    id: 's2_five_jobs', stage: 2, title: 'Трудоголик',
    description: 'Зайди в «Работа» и доведи смены до 5', icon: '💼',
    type: 'side', target: 5, checkKey: 'jobs_done',
    reward: { money: 30 }, rewardLabel: '+$30', order: 6,
  },
  {
    id: 's2_skill_mix_3', stage: 2, title: 'Сведение на уровне',
    description: 'Зайди в «Навыки» и подними «Mix» до 3', icon: '🎚️',
    type: 'side', target: 3, checkKey: 'skill_mixing',
    reward: { money: 15 }, rewardLabel: '+$15', order: 7,
  },
];

// ===== STAGE 3: Звезда города (2000+ fans) =====
// Available: pro studio, concerts, clips, sound-design job, ghost-producer job
const STAGE_3_QUESTS: QuestDef[] = [
  {
    id: 's3_release_5', stage: 3, title: 'Каталог растёт',
    description: 'Зайди в «Музыка» и доведи релизы до 5', icon: '🎵',
    type: 'main', target: 5, checkKey: 'totalReleases',
    reward: { money: 60, popularity: 3 }, rewardLabel: '+$60 +3⭐', order: 1,
  },
  {
    id: 's3_concert_1', stage: 3, title: 'Первый концерт',
    description: 'Зайди в «Карьера» и проведи 1 концерт', icon: '🎤',
    type: 'main', target: 1, checkKey: 'totalConcerts',
    reward: { money: 80, popularity: 4 }, rewardLabel: '+$80 +4⭐', order: 2,
  },
  {
    id: 's3_fans_5000', stage: 3, title: '5K фанатов',
    description: 'Зайди в «Музыка» и доведи фанатов до 5000', icon: '👥',
    type: 'main', target: 5000, checkKey: 'fans',
    reward: { money: 100, popularity: 5 }, rewardLabel: '+$100 +5⭐', order: 3,
  },
  {
    id: 's3_earn_500', stage: 3, title: 'Финансовая подушка',
    description: 'Зайди в «Работа» и накопи $500', icon: '💰',
    type: 'side', target: 500, checkKey: 'money',
    reward: { money: 40 }, rewardLabel: '+$40', order: 4,
  },
  {
    id: 's3_skill_flow_5', stage: 3, title: 'Мастер флоу',
    description: 'Зайди в «Навыки» и подними «Флоу» до 5', icon: '🌊',
    type: 'side', target: 5, checkKey: 'skill_flow',
    reward: { money: 30, popularity: 2 }, rewardLabel: '+$30 +2⭐', order: 5,
  },
  {
    id: 's3_equip_3', stage: 3, title: 'Студийный набор',
    description: 'Открой «Магазин» во вкладке «Работа» и купи 3 предмета', icon: '🎸',
    type: 'side', target: 3, checkKey: 'equipment_count',
    reward: { money: 50, mood: 5 }, rewardLabel: '+$50 +5🙂', order: 6,
  },
  {
    id: 's3_views_10k', stage: 3, title: '10K прослушиваний',
    description: 'Зайди в «Музыка» и доведи трек до 10K просмотров', icon: '👁',
    type: 'side', target: 10000, checkKey: 'best_track_views',
    reward: { money: 70, popularity: 3 }, rewardLabel: '+$70 +3⭐', order: 7,
  },
];

// ===== STAGE 4: Почти легенда (10000+ fans) =====
// Available: tours, host korps, commercial feat, tv-promo
const STAGE_4_QUESTS: QuestDef[] = [
  {
    id: 's4_release_8', stage: 4, title: 'Сильный каталог',
    description: 'Зайди в «Музыка» и доведи релизы до 8', icon: '🎵',
    type: 'main', target: 8, checkKey: 'totalReleases',
    reward: { money: 120, popularity: 4 }, rewardLabel: '+$120 +4⭐', order: 1,
  },
  {
    id: 's4_tour_1', stage: 4, title: 'Первый тур',
    description: 'Зайди в «Карьера» и проведи 1 тур', icon: '🚌',
    type: 'main', target: 1, checkKey: 'totalTours',
    reward: { money: 200, popularity: 6 }, rewardLabel: '+$200 +6⭐', order: 2,
  },
  {
    id: 's4_fans_25k', stage: 4, title: '25K фанатов',
    description: 'Зайди в «Музыка» и доведи фанатов до 25K', icon: '👥',
    type: 'main', target: 25000, checkKey: 'fans',
    reward: { money: 250, popularity: 8 }, rewardLabel: '+$250 +8⭐', order: 3,
  },
  {
    id: 's4_concerts_3', stage: 4, title: 'Гастрольный артист',
    description: 'Зайди в «Карьера» и доведи концерты до 3', icon: '🎤',
    type: 'side', target: 3, checkKey: 'totalConcerts',
    reward: { money: 150, popularity: 4 }, rewardLabel: '+$150 +4⭐', order: 4,
  },
  {
    id: 's4_earn_2000', stage: 4, title: 'Жирный бюджет',
    description: 'Зайди в «Работа» и накопи $2000', icon: '💰',
    type: 'side', target: 2000, checkKey: 'money',
    reward: { money: 100 }, rewardLabel: '+$100', order: 5,
  },
  {
    id: 's4_views_100k', stage: 4, title: '100K прослушиваний',
    description: 'Зайди в «Музыка» и доведи трек до 100K просмотров', icon: '👁',
    type: 'side', target: 100000, checkKey: 'best_track_views',
    reward: { money: 150, popularity: 5 }, rewardLabel: '+$150 +5⭐', order: 6,
  },
];

// ===== STAGE 5: Топ-1 артист (50000+ fans) =====
const STAGE_5_QUESTS: QuestDef[] = [
  {
    id: 's5_release_12', stage: 5, title: 'Платиновый каталог',
    description: 'Зайди в «Музыка» и доведи релизы до 12', icon: '🎵',
    type: 'main', target: 12, checkKey: 'totalReleases',
    reward: { money: 300, popularity: 6 }, rewardLabel: '+$300 +6⭐', order: 1,
  },
  {
    id: 's5_tours_3', stage: 5, title: 'Мировое турне',
    description: 'Зайди в «Карьера» и проведи 3 тура', icon: '🚌',
    type: 'main', target: 3, checkKey: 'totalTours',
    reward: { money: 500, popularity: 10 }, rewardLabel: '+$500 +10⭐', order: 2,
  },
  {
    id: 's5_fans_100k', stage: 5, title: '100K фанатов',
    description: 'Зайди в «Музыка» и доведи фанатов до 100K', icon: '👥',
    type: 'main', target: 100000, checkKey: 'fans',
    reward: { money: 1000, popularity: 15 }, rewardLabel: '+$1000 +15⭐', order: 3,
  },
  {
    id: 's5_views_1m', stage: 5, title: '1M прослушиваний',
    description: 'Зайди в «Музыка» и доведи трек до 1M просмотров', icon: '👁',
    type: 'side', target: 1000000, checkKey: 'best_track_views',
    reward: { money: 500, popularity: 8 }, rewardLabel: '+$500 +8⭐', order: 4,
  },
  {
    id: 's5_concerts_10', stage: 5, title: 'Концертный король',
    description: 'Зайди в «Карьера» и доведи концерты до 10', icon: '🎤',
    type: 'side', target: 10, checkKey: 'totalConcerts',
    reward: { money: 400, popularity: 6 }, rewardLabel: '+$400 +6⭐', order: 5,
  },
];

const QUEST_REWARD_SCALE = 2 / 3;

function scaleRewardValue(value?: number): number | undefined {
  if (typeof value !== 'number' || value <= 0) return undefined;
  return Math.max(1, Math.round(value * QUEST_REWARD_SCALE));
}

function buildRewardLabel(reward: QuestReward): string {
  const parts: string[] = [];
  if (reward.money) parts.push(`+$${reward.money}`);
  if (reward.energy) parts.push(`+${reward.energy}⚡`);
  if (reward.mood) parts.push(`+${reward.mood}🙂`);
  return parts.join(' ');
}

function normalizeQuestReward(quest: QuestDef): QuestDef {
  const reward: QuestReward = {};

  const money = scaleRewardValue(quest.reward.money);
  const energy = scaleRewardValue(quest.reward.energy);
  const mood = scaleRewardValue(quest.reward.mood);

  if (money !== undefined) reward.money = money;
  if (energy !== undefined) reward.energy = energy;
  if (mood !== undefined) reward.mood = mood;

  return {
    ...quest,
    reward,
    rewardLabel: buildRewardLabel(reward),
  };
}

export const ALL_QUESTS: QuestDef[] = [
  ...STAGE_1_QUESTS,
  ...STAGE_2_QUESTS,
  ...STAGE_3_QUESTS,
  ...STAGE_4_QUESTS,
  ...STAGE_5_QUESTS,
].map(normalizeQuestReward);

export function getQuestsForStage(stage: number): QuestDef[] {
  // Include quests from current stage AND any uncompleted from previous stages
  return ALL_QUESTS.filter(q => q.stage <= stage).sort((a, b) => {
    if (a.stage !== b.stage) return a.stage - b.stage;
    if (a.type !== b.type) return a.type === 'main' ? -1 : 1;
    return a.order - b.order;
  });
}

export function getMaxVisibleQuests(stage: number): number {
  return QUESTS_VISIBLE_PER_STAGE[Math.min(5, Math.max(1, stage))] ?? 3;
}

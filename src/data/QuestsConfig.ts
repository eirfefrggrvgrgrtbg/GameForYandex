import { I18n } from '../i18n/I18n';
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
  requires?: string[];
  availableFromDay?: number;
}

// How many quests are visible at once per stage
export const QUESTS_VISIBLE_PER_STAGE: Record<number, number> = {
  1: 2,
  2: 2,
  3: 2,
  4: 2,
  5: 2,
};

// ===== STAGE 1: Школа — 1й этап (до 200 фанатов) =====
// Story: Школьник открывает для себя рэп. Балансирует между учёбой и первыми треками.
// NOT available: concerts, tours, clips, pro equipment, feat
const STAGE_1_QUESTS: QuestDef[] = [
  {
    id: 's1_first_job', stage: 1, title: I18n.t('Первая подработка'),
    description: I18n.t('Зайди в «Работа» и выполни 1 смену.'),
    icon: '🍔',
    type: 'main', target: 1, checkKey: 'jobs_done',
    reward: { money: 5, energy: 5 }, rewardLabel: '+$5, +5 Энергии', order: 1,
  },
  {
    id: 's1_write_lyrics', stage: 1, title: I18n.t('Первые рифмы'),
    description: I18n.t('Зайди в «Навыки» и подними «Текст» до 2.'), icon: '✍️',
    type: 'main', target: 2, checkKey: 'skill_text',
    reward: { mood: 5 }, rewardLabel: '+5🙂', order: 2, requires: ['s1_first_job'],
  },
  {
    id: 's1_first_track', stage: 1, title: I18n.t('Первый трек'),
    description: I18n.t('Зайди в «Музыка» и выпусти 1 трек.'), icon: '🎵',
    type: 'main', target: 1, checkKey: 'totalReleases',
    reward: { money: 20 }, rewardLabel: '+$20', order: 3, requires: ['s1_write_lyrics'],
  },
  {
    id: 's1_earn_money', stage: 1, title: I18n.t('На плаву'),
    description: I18n.t('Зайди в «Работа» и накопи $80'), icon: '💰',
    type: 'side', target: 80, checkKey: 'money',
    reward: { money: 15 }, rewardLabel: '+$15', order: 4, requires: ['s1_first_job'],
  },
  {
    id: 's1_do_homework', stage: 1, title: I18n.t('Сдай домашку'),
    description: I18n.t('Зайди в «Дом» и подними учёбу до 60%.'), icon: '📚',
    type: 'main', target: 60, checkKey: 'studyReadiness',
    reward: { money: 10, mood: 5 }, rewardLabel: '+$10 +5🙂', order: 5, requires: ['s1_first_track'],
  },
  {
    id: 's1_skill_text_3', stage: 1, title: I18n.t('Прокачай текст'),
    description: I18n.t('Зайди в «Навыки» и подними «Текст» до 3'), icon: '✏️',
    type: 'side', target: 3, checkKey: 'skill_text',
    reward: { money: 15 }, rewardLabel: '+$15', order: 6, requires: ['s1_write_lyrics'],
  },
  {
    id: 's1_three_jobs', stage: 1, title: I18n.t('Стабильный доход'),
    description: I18n.t('Зайди в «Работа» и выполни 3 смены'), icon: '💼',
    type: 'side', target: 3, checkKey: 'jobs_done',
    reward: { money: 20 }, rewardLabel: '+$20', order: 7, requires: ['s1_first_job'],
  },
  {
    id: 's1_two_tracks', stage: 1, title: I18n.t('Набираем обороты'),
    description: I18n.t('Зайди в «Музыка» и выпусти 2 трека'), icon: '🎶',
    type: 'side', target: 2, checkKey: 'totalReleases',
    reward: { money: 25 }, rewardLabel: '+$25', order: 8, requires: ['s1_first_track'],
  },
  {
    id: 's1_jobs_5', stage: 1, title: I18n.t('Рабочий ритм'),
    description: I18n.t('Зайди в «Работа» и доведи смены до 5'), icon: '🧤',
    type: 'side', target: 5, checkKey: 'jobs_done',
    reward: { money: 18, energy: 6 }, rewardLabel: '+$18 +6⚡', order: 9, requires: ['s1_three_jobs'],
  },
  {
    id: 's1_release_3', stage: 1, title: I18n.t('Третий дроп'),
    description: I18n.t('Зайди в «Музыка» и выпусти 3 трека'), icon: '💿',
    type: 'main', target: 3, checkKey: 'totalReleases',
    reward: { money: 28, mood: 6 }, rewardLabel: '+$28 +6🙂', order: 10, requires: ['s1_do_homework'],
  },
  {
    id: 's1_money_120', stage: 1, title: I18n.t('Финансовый запас'),
    description: I18n.t('Зайди в «Работа» и накопи $120'), icon: '💵',
    type: 'side', target: 120, checkKey: 'money',
    reward: { money: 20 }, rewardLabel: '+$20', order: 11, requires: ['s1_earn_money'],
  },
  {
    id: 's1_study_80', stage: 1, title: I18n.t('Крепкая база'),
    description: I18n.t('Зайди в «Дом» и подними учёбу до 80%.'), icon: '📘',
    type: 'main', target: 80, checkKey: 'studyReadiness',
    reward: { mood: 8 }, rewardLabel: '+8🙂', order: 12, requires: ['s1_release_3'],
  },
  {
    id: 's1_skill_beat_2', stage: 1, title: I18n.t('Пульс бита'),
    description: I18n.t('Зайди в «Навыки» и подними «Биты» до 2'), icon: '🥁',
    type: 'side', target: 2, checkKey: 'skill_beatmaking',
    reward: { money: 14, energy: 4 }, rewardLabel: '+$14 +4⚡', order: 13, requires: ['s1_first_track'],
  },
  {
    id: 's1_skill_flow_2', stage: 1, title: I18n.t('Держи флоу'),
    description: I18n.t('Зайди в «Навыки» и подними «Флоу» до 2'), icon: '🌊',
    type: 'side', target: 2, checkKey: 'skill_flow',
    reward: { mood: 6 }, rewardLabel: '+6🙂', order: 14, requires: ['s1_first_track'],
  },
  {
    id: 's1_skill_mix_2', stage: 1, title: I18n.t('Чистый звук'),
    description: I18n.t('Зайди в «Навыки» и подними «Mix» до 2'), icon: '🎚️',
    type: 'side', target: 2, checkKey: 'skill_mixing',
    reward: { money: 12, mood: 5 }, rewardLabel: '+$12 +5🙂', order: 15, requires: ['s1_first_track'],
  },
  {
    id: 's1_views_90', stage: 1, title: I18n.t('Первые цифры'),
    description: I18n.t('Зайди в «Музыка» и доведи трек до 90 просмотров'), icon: '👁',
    type: 'side', target: 90, checkKey: 'best_track_views',
    reward: { money: 18 }, rewardLabel: '+$18', order: 16, requires: ['s1_first_track'],
  },
  {
    id: 's1_final_exam', stage: 1, title: I18n.t('🎓 Сдать финальный экзамен'),
    description: I18n.t('Когда придёт день экзамена, зайди в «Школа» и сдай финал.'), icon: '🎓',
    type: 'main', target: 1, checkKey: 'examsPassed',
    reward: { money: 30, mood: 15 }, rewardLabel: '+$30 +15🙂', order: 99, requires: ['s1_study_80'], availableFromDay: 45,
  },
];

// ===== STAGE 2: После школы — выживание и рост (200–1000 фанатов) =====
// Story: Вышел из школы. Надо платить аренду, строить карьеру. Мама всё болееет.
// Available: new jobs (office, mixing, ghostwrite, call center), equipment shop, feat, monetization
const STAGE_2_QUESTS: QuestDef[] = [
  {
    id: 's2_release_3', stage: 2, title: I18n.t('Дроп-марафон'),
    description: I18n.t('Зайди в «Музыка» и доведи релизы до 3'), icon: '🎵',
    type: 'main', target: 3, checkKey: 'totalReleases',
    reward: { money: 30 }, rewardLabel: '+$30', order: 1,
  },
  {
    id: 's2_earn_200', stage: 2, title: I18n.t('Рента закрыта'),
    description: I18n.t('Зайди в «Работа» и накопи $200'), icon: '💰',
    type: 'main', target: 200, checkKey: 'money',
    reward: { money: 25 }, rewardLabel: '+$25', order: 2,
  },
  {
    id: 's2_skill_beat_4', stage: 2, title: I18n.t('Битмейкер'),
    description: I18n.t('Зайди в «Навыки» и подними «Биты» до 4'), icon: '🥁',
    type: 'side', target: 4, checkKey: 'skill_beatmaking',
    reward: { money: 20 }, rewardLabel: '+$20', order: 3, requires: ['s2_release_3'],
  },
  {
    id: 's2_fans_1000', stage: 2, title: I18n.t('🌆 Местная слава'),
    description: I18n.t('Набери 1000 фанатов. Ты выжил после школы — теперь заяви о себе городу.'), icon: '👥',
    type: 'main', target: 1000, checkKey: 'fans',
    reward: { money: 40 }, rewardLabel: '+$40', order: 99, requires: ['s2_release_3', 's2_earn_200'],
  },
  {
    id: 's2_buy_equipment', stage: 2, title: I18n.t('Апгрейд сетапа'),
    description: 'Купи 2 оборудование во вкладке "Оборудование"', icon: '🎸',
    type: 'side', target: 2, checkKey: 'equipment_count',
    reward: { money: 15, mood: 5 }, rewardLabel: '+$15 +5🙂', order: 5, requires: ['s2_earn_200'],
  },
  {
    id: 's2_five_jobs', stage: 2, title: I18n.t('Трудоголик'),
    description: I18n.t('Зайди в «Работа» и доведи смены до 5'), icon: '💼',
    type: 'side', target: 5, checkKey: 'jobs_done',
    reward: { money: 30 }, rewardLabel: '+$30', order: 6,
  },
  {
    id: 's2_skill_mix_3', stage: 2, title: I18n.t('Сведение на уровне'),
    description: I18n.t('Зайди в «Навыки» и подними «Mix» до 3'), icon: '🎚️',
    type: 'side', target: 3, checkKey: 'skill_mixing',
    reward: { money: 15 }, rewardLabel: '+$15', order: 7, requires: ['s2_release_3'],
  },
];

// ===== STAGE 3: Звезда города — концерты и клипы (1000–10K фанатов) =====
// Story: Подписал договор с промоутером. Первый живой концерт. Растущая узнаваемость в городе.
// Available: pro studio, concerts, clips, sound-design job, ghost-producer job
const STAGE_3_QUESTS: QuestDef[] = [
  {
    id: 's3_release_5', stage: 3, title: I18n.t('Каталог растёт'),
    description: I18n.t('Зайди в «Музыка» и доведи релизы до 5'), icon: '🎵',
    type: 'main', target: 5, checkKey: 'totalReleases',
    reward: { money: 60 }, rewardLabel: '+$60', order: 1,
  },
  {
    id: 's3_concert_1', stage: 3, title: I18n.t('Первый концерт'),
    description: I18n.t('Зайди в «Карьера» и проведи 1 концерт'), icon: '🎤',
    type: 'main', target: 1, checkKey: 'totalConcerts',
    reward: { money: 80 }, rewardLabel: '+$80', order: 2,
  },
  {
    id: 's3_fans_5000', stage: 3, title: I18n.t('🏙️ Звезда города'),
    description: I18n.t('Набери 10K фанатов. После первого концерта весь город знает твоё имя.'), icon: '👥',
    type: 'main', target: 10000, checkKey: 'fans',
    reward: { money: 100 }, rewardLabel: '+$100', order: 99, requires: ['s3_release_5', 's3_concert_1'],
  },
  {
    id: 's3_earn_500', stage: 3, title: I18n.t('Финансовая подушка'),
    description: I18n.t('Зайди в «Работа» и накопи $500'), icon: '💰',
    type: 'side', target: 500, checkKey: 'money',
    reward: { money: 40 }, rewardLabel: '+$40', order: 4,
  },
  {
    id: 's3_skill_flow_5', stage: 3, title: I18n.t('Мастер флоу'),
    description: I18n.t('Зайди в «Навыки» и подними «Флоу» до 5'), icon: '🌊',
    type: 'side', target: 5, checkKey: 'skill_flow',
    reward: { money: 30 }, rewardLabel: '+$30', order: 5,
  },
  {
    id: 's3_equip_3', stage: 3, title: I18n.t('Студийный набор'),
    description: I18n.t('Открой «Магазин» во вкладке «Работа» и купи 3 предмета'), icon: '🎸',
    type: 'side', target: 3, checkKey: 'equipment_count',
    reward: { money: 50, mood: 5 }, rewardLabel: '+$50 +5🙂', order: 6,
  },
  {
    id: 's3_views_10k', stage: 3, title: I18n.t('10K прослушиваний'),
    description: I18n.t('Зайди в «Музыка» и доведи трек до 10K просмотров'), icon: '👁',
    type: 'side', target: 10000, checkKey: 'best_track_views',
    reward: { money: 70 }, rewardLabel: '+$70', order: 7,
  },
];

// ===== STAGE 4: Национальная звезда — туры и лейблы (10K–25K фанатов) =====
// Story: Лейблы предлагают контракты. Первый тур по России. Медиапрессинг.
// Available: tours, host korps, commercial feat, tv-promo
const STAGE_4_QUESTS: QuestDef[] = [
  {
    id: 's4_release_8', stage: 4, title: I18n.t('Сильный каталог'),
    description: I18n.t('Зайди в «Музыка» и доведи релизы до 8'), icon: '🎵',
    type: 'main', target: 8, checkKey: 'totalReleases',
    reward: { money: 120 }, rewardLabel: '+$120', order: 1,
  },
  {
    id: 's4_tour_1', stage: 4, title: I18n.t('Первый тур'),
    description: I18n.t('Зайди в «Карьера» и проведи 1 тур'), icon: '🚌',
    type: 'main', target: 1, checkKey: 'totalTours',
    reward: { money: 200 }, rewardLabel: '+$200', order: 2,
  },
  {
    id: 's4_fans_25k', stage: 4, title: I18n.t('🌟 Национальная звезда'),
    description: I18n.t('Набери 25K фанатов. Первый тур позади — теперь вся страна знает твоё имя.'), icon: '👥',
    type: 'main', target: 25000, checkKey: 'fans',
    reward: { money: 250 }, rewardLabel: '+$250', order: 99, requires: ['s4_release_8', 's4_tour_1'],
  },
  {
    id: 's4_concerts_3', stage: 4, title: I18n.t('Гастрольный артист'),
    description: I18n.t('Зайди в «Карьера» и доведи концерты до 3'), icon: '🎤',
    type: 'side', target: 3, checkKey: 'totalConcerts',
    reward: { money: 150 }, rewardLabel: '+$150', order: 4,
  },
  {
    id: 's4_earn_2000', stage: 4, title: I18n.t('Жирный бюджет'),
    description: I18n.t('Зайди в «Работа» и накопи $2000'), icon: '💰',
    type: 'side', target: 2000, checkKey: 'money',
    reward: { money: 100 }, rewardLabel: '+$100', order: 5,
  },
  {
    id: 's4_views_100k', stage: 4, title: I18n.t('100K прослушиваний'),
    description: I18n.t('Зайди в «Музыка» и доведи трек до 100K просмотров'), icon: '👁',
    type: 'side', target: 100000, checkKey: 'best_track_views',
    reward: { money: 150 }, rewardLabel: '+$150', order: 6,
  },
];

// ===== STAGE 5: Легенда — наследие (25K+ фанатов) =====
// Story: Мировые туры. Менторство. Войти в историю русского рэпа навсегда.
const STAGE_5_QUESTS: QuestDef[] = [
  {
    id: 's5_release_12', stage: 5, title: I18n.t('Платиновый каталог'),
    description: I18n.t('Зайди в «Музыка» и доведи релизы до 12'), icon: '🎵',
    type: 'main', target: 12, checkKey: 'totalReleases',
    reward: { money: 300 }, rewardLabel: '+$300', order: 1,
  },
  {
    id: 's5_tours_3', stage: 5, title: I18n.t('Мировое турне'),
    description: I18n.t('Зайди в «Карьера» и проведи 3 тура'), icon: '🚌',
    type: 'main', target: 3, checkKey: 'totalTours',
    reward: { money: 500 }, rewardLabel: '+$500', order: 2,
  },
  {
    id: 's5_fans_100k', stage: 5, title: I18n.t('🏆 Войти в историю'),
    description: I18n.t('Набери 100K фанатов. Мировые туры, менторство — твоё имя войдёт в историю навсегда.'), icon: '👥',
    type: 'main', target: 100000, checkKey: 'fans',
    reward: { money: 1000 }, rewardLabel: '+$1000', order: 99, requires: ['s5_release_12', 's5_tours_3'],
  },
  {
    id: 's5_views_1m', stage: 5, title: I18n.t('1M прослушиваний'),
    description: I18n.t('Зайди в «Музыка» и доведи трек до 1M просмотров'), icon: '👁',
    type: 'side', target: 1000000, checkKey: 'best_track_views',
    reward: { money: 500 }, rewardLabel: '+$500', order: 4,
  },
  {
    id: 's5_concerts_10', stage: 5, title: I18n.t('Концертный король'),
    description: I18n.t('Зайди в «Карьера» и доведи концерты до 10'), icon: '🎤',
    type: 'side', target: 10, checkKey: 'totalConcerts',
    reward: { money: 400 }, rewardLabel: '+$400', order: 5,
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
  if (reward.popularity) parts.push(`+${reward.popularity}⭐`);
  if (reward.energy) parts.push(`+${reward.energy}⚡`);
  if (reward.mood) parts.push(`+${reward.mood}🙂`);
  return parts.join(' ');
}

function normalizeQuestReward(quest: QuestDef): QuestDef {
  const reward: QuestReward = {};

  const money = scaleRewardValue(quest.reward.money);
  const popularity = scaleRewardValue(quest.reward.popularity);
  const energy = scaleRewardValue(quest.reward.energy);
  const mood = scaleRewardValue(quest.reward.mood);

  if (money !== undefined) reward.money = money;
  if (popularity !== undefined) reward.popularity = popularity;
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
  return QUESTS_VISIBLE_PER_STAGE[Math.min(5, Math.max(1, stage))] ?? 2;
}

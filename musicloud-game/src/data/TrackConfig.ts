/**
 * TrackConfig.ts — All formulas and balance constants for track creation.
 * Adjust numbers here to rebalance without touching game logic.
 */

export interface TrackComponents {
  lyricsQuality: number;    // 0–100
  beatQuality: number;      // 0–100
  recordingQuality: number; // 0–100
  mixingQuality: number;    // 0–100
  promoScore: number;       // 0–100
  hasFeature: boolean;
  hasClip: boolean;
}

export interface TrackReleaseResult {
  quality: number;         // 0–100, weighted quality
  viralHit: boolean;       // bonus event
  views: number;
  fanGain: number;
  moodBoost: number;
  popularityGain: number;
  revenue: number;         // in currency
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  summary: string;         // short human-readable result
}

// ----- Component weights -----
export const QUALITY_WEIGHTS = {
  lyrics: 0.30,
  beat: 0.25,
  recording: 0.15,
  mixing: 0.20,
  // promo doesn't affect quality score -- only reach
};

// ----- Virality chance by quality tier -----
export const VIRAL_CHANCE: Record<string, number> = {
  S: 0.30,   // 30% chance to go viral
  A: 0.15,
  B: 0.06,
  C: 0.02,
  F: 0.005,
};

// ----- Promo multiplier on views -----
export function getPromoMultiplier(promoScore: number): number {
  // 0.5 at no promo, 2.5 at max promo
  return 0.5 + (promoScore / 100) * 2.0;
}

// ----- Clip multiplier -----
export const CLIP_BONUS = 1.25;

// ----- Feature bonus -----
export const FEATURE_QUALITY_BONUS = 8; // adds to quality

// ----- Base views formula -----
export function calcBaseViews(quality: number, popularity: number, viralHit: boolean): number {
  const base = quality * 120 + popularity * 30;
  const viral = viralHit ? 4.5 + Math.random() * 5 : 1;
  const noise = 0.7 + Math.random() * 0.6;
  return Math.round(base * viral * noise);
}

// ----- Revenue: roughly $0.006 per view -----
export const REVENUE_PER_VIEW = 0.006;

// ----- Grade thresholds -----
export function getGrade(quality: number): TrackReleaseResult['grade'] {
  if (quality >= 85) return 'S';
  if (quality >= 70) return 'A';
  if (quality >= 52) return 'B';
  if (quality >= 35) return 'C';
  return 'F';
}

// ----- Summary strings (Russian) -----
export const GRADE_SUMMARIES: Record<TrackReleaseResult['grade'], string[]> = {
  S: [
    'Улица в огне 🔥 — трек рвёт чарты!',
    'Абсолютный хит! Все говорят только о тебе.',
    'Треком недели стал именно этот! Ты звезда.',
  ],
  A: [
    'Сильный релиз. Фанаты в восторге.',
    'Трек зашёл. Хороший рост.',
    'Достойный релиз. Слушают охотно.',
  ],
  B: [
    'Неплохо. Стримы идут стабильно.',
    'Нормальный трек. Прошёл незаметно для масс, но фанаты оценили.',
    'Обычный релиз. Продолжай работать.',
  ],
  C: [
    'Мимо. Слушатели почти не заметили.',
    'Слабоватый релиз. Нужно поработать над качеством.',
    'Прошло незамеченным... Но опыт — тоже результат.',
  ],
  F: [
    'Провал. Трек удалили комментаторы за 1 час.',
    'Тихий ужас. Лучше такое не释放ть.',
    'Ноль просмотров, минус репутация. Сначала.',
  ],
};

import { I18n } from '../i18n/I18n';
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
  criticScore: number;     // 5-50 (sum of 5 categories, each 1-10)
  criticBreakdown: CriticBreakdown;
  viralHit: boolean;       // bonus event
  views: number;
  fanGain: number;
  moodBoost: number;
  popularityGain: number;
  revenue: number;         // in currency
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  status: 'flop' | 'norm' | 'hit';
  summary: string;         // short human-readable result
  verdict?: string;        // readable verdict aligned with score scale
  insights?: string[];     // short player-facing reasons for the result
}

export type CriticScoreBand = 'collapse' | 'weak' | 'mid' | 'good' | 'strong' | 'elite';

export interface CriticBreakdown {
  rhymesImagery: number;
  structureRhythm: number;
  styleImplementation: number;
  individualityCharisma: number;
  atmosphereVibe: number;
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
  // 0.75 at no promo, 2.20 at max promo
  return 0.75 + (promoScore / 100) * 1.45;
}

// ----- Clip multiplier -----
export const CLIP_BONUS = 1.25;

// ----- Feature bonus -----
export const FEATURE_QUALITY_BONUS = 8; // adds to quality

// ----- Base views formula -----
export function calcBaseViews(
  quality: number,
  popularity: number,
  stage: number,
  promotionSkill: number,
  viralHit: boolean
): number {
  const stageLevel = Math.max(1, Math.min(5, stage));
  const stageBase = [0, 45, 130, 320, 760, 1800][stageLevel];

  const qualityImpact = Math.max(0, quality - 15) * 4.2;
  const promoImpact = promotionSkill * 4;
  const popularityImpact = popularity * 3.2;

  let views = stageBase + qualityImpact + promoImpact + popularityImpact;
  const noise = 0.88 + Math.random() * 0.36;
  views *= noise;

  if (viralHit) {
    const viralMult = 1.35 + stageLevel * 0.16 + Math.random() * 0.45;
    views *= viralMult;
  }

  // Stage 1 is capped by reach, but a strong track still gets a noticeable breakthrough.
  if (stageLevel === 1) {
    const hardCap = viralHit ? 16000 : 9000;
    views = Math.min(views, hardCap);
  }

  return Math.max(5, Math.round(views));
}

// ----- Revenue: small at the beginning, meaningful later via scale -----
export const REVENUE_PER_VIEW = 0.011;

// ----- Critic delay by career stage (days after release) -----
export const CRITIC_DELAY_BY_STAGE: Record<number, number> = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

export function getCriticDelay(stage: number): number {
  const s = Math.max(1, Math.min(5, stage));
  return CRITIC_DELAY_BY_STAGE[s] ?? 0;
}

// ----- Post-release daily share distribution -----
// Day 0 (release) = 10%, Day 1 = 30%, Day 2 = 30%, Day 3 = 20%, Day 4 = 10%
export const POST_RELEASE_DAYS = 4;
export const POST_RELEASE_DAILY_SHARE = [0.10, 0.30, 0.30, 0.20, 0.10];

// Stage multiplier for post-release speed
export function getPostReleaseStageMultiplier(stage: number): number {
  if (stage <= 2) return 1.0;
  if (stage >= 4) return 1.12;
  return 1.05;
}

// ----- Grade thresholds -----
export function getGrade(quality: number): TrackReleaseResult['grade'] {
  if (quality >= 96) return 'S';
  if (quality >= 86) return 'A';
  if (quality >= 70) return 'B';
  if (quality >= 50) return 'C';
  return 'F';
}

export function getCriticScoreBand(criticScore: number): CriticScoreBand {
  if (criticScore >= 48) return 'elite';
  if (criticScore >= 43) return 'strong';
  if (criticScore >= 35) return 'good';
  if (criticScore >= 25) return 'mid';
  if (criticScore >= 15) return 'weak';
  return 'collapse';
}

export function getVerdictByScore(criticScore: number): string {
  const band = getCriticScoreBand(criticScore);
  if (band === 'elite') return 'ХИТ / ПОЧТИ ИДЕАЛ';
  if (band === 'strong') return 'ОЧЕНЬ СИЛЬНЫЙ РЕЛИЗ';
  if (band === 'good') return 'ХОРОШИЙ РЕЛИЗ';
  if (band === 'mid') return 'СРЕДНИЙ РЕЗУЛЬТАТ';
  if (band === 'weak') return 'СЛАБЫЙ РЕЛИЗ';
  return I18n.t(I18n.t('ПРОВАЛ'));
}

export function getMoodBoostByCriticScore(criticScore: number): number {
  const band = getCriticScoreBand(criticScore);
  if (band === 'elite') return 18;
  if (band === 'strong') return 12;
  if (band === 'good') return 7;
  if (band === 'mid') return 2;
  if (band === 'weak') return -2;
  return -6;
}

export function getTrackStatus(
  grade: TrackReleaseResult['grade'],
  views: number,
  criticScore?: number
): TrackReleaseResult['status'] {
  const fallbackScoreByGrade: Record<TrackReleaseResult['grade'], number> = {
    S: 49,
    A: 45,
    B: 38,
    C: 30,
    F: 12,
  };
  const score = criticScore ?? fallbackScoreByGrade[grade];
  const band = getCriticScoreBand(score);

  if (band === 'elite') {
    return 'hit';
  }
  if (band === 'strong') {
    return views >= 3000 ? 'hit' : 'norm';
  }
  if (band === 'good') {
    return views >= 90000 ? 'hit' : 'norm';
  }
  if (band === 'mid') {
    return views < 450 ? 'flop' : 'norm';
  }
  if (band === 'weak') {
    return views < 800 ? 'flop' : 'norm';
  }

  return views >= 2500 ? 'norm' : 'flop';
}

export function getReleaseSummary(criticScore: number, status: TrackReleaseResult['status']): string {
  const band = getCriticScoreBand(criticScore);

  if (band === 'elite') {
    return 'Почти идеальный релиз: критики и аудитория сработали в унисон.';
  }
  if (band === 'strong') {
    return status === 'hit'
      ? 'Очень сильный трек: заметный прорыв по охвату и росту аудитории.'
      : 'Сильная музыка, но охват пока ограничен размером текущей базы.';
  }
  if (band === 'good') {
    return status === 'hit'
      ? 'Хороший материал сработал выше ожиданий и выбил трек в хиты.'
      : 'Ровный качественный релиз: есть рост, но без взрывного эффекта.';
  }
  if (band === 'mid') {
    return status === 'flop'
      ? 'Материал средний, а старт охвата слабый — релиз не закрепился.'
      : 'Средний релиз: часть аудитории зацепил, но без мощного рывка.';
  }
  if (band === 'weak') {
    return status === 'norm'
      ? 'Музыка слабовата, но промо и инерция удержали релиз от провала.'
      : 'Слабый трек: не хватило качества и вовлечения аудитории.';
  }

  return status === 'norm'
    ? 'Критика провальная, но охват позволил дотянуть до нейтрального итога.'
    : 'Провал: критики и аудитория не приняли релиз.';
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

// ----- Critic reactions: stage-aware templates -----
// Stages 1-2: unknown artist (nobody)
export const CRITIC_REACTIONS_NOBODY: Record<TrackReleaseResult['grade'], string[]> = {
  S: [
    'Кто этот парень?! Это бомба для новичка! 🔥',
    'Откуда он взялся? Трек на уровне звёзд!',
    'Неизвестный артист, а талант — на миллион.',
  ],
  A: [
    'Неплохо для неизвестного исполнителя. У парня есть потенциал.',
    'Интересный дебют. Стоит приглядеться к этому артисту.',
    'Для ноунейма — очень крепко. Уважение.',
  ],
  B: [
    'Сыровато, но интересно. Стоит следить за ним.',
    'У парня есть потенциал, но нужно поработать.',
    'Средненько, но для новичка — сойдёт.',
  ],
  C: [
    'Неожиданно достойно… ну, для ноунейма.',
    'Слабовато. Но кто знает — может, в следующий раз повезёт.',
    'Пока что это уровень гаража. Но амбиции видны.',
  ],
  F: [
    'Кто тебя вообще пустил к микрофону?',
    'Лучше бы занялся чем-то другим. Серьёзно.',
    'Это было... больно слушать. Мимо.',
  ],
};

// Stages 3+: known artist with expectations
export const CRITIC_REACTIONS_EXPECTED: Record<TrackReleaseResult['grade'], string[]> = {
  S: [
    'От него ждали — и он не подвёл! Это новый уровень. 🔥',
    'Хайп оправдан! Трек превзошёл все ожидания.',
    'Слушатели ждали — и получили бомбу. Респект.',
  ],
  A: [
    'Новый дроп оправдал ожидания. Планка держится.',
    'Интересно, оправдал ли он ожидания? Да, вполне.',
    'Сильный релиз от артиста, за которым уже следят.',
  ],
  B: [
    'Ожидали большего, но в целом — достойно.',
    'Новый трек удерживает планку, но не выше.',
    'Фанаты ждали возвращения — получили ровный трек.',
  ],
  C: [
    'Не дотянул до ожиданий. Слушатели разочарованы.',
    'После прошлого успеха ждали большего. Мимо.',
    'Аудитория ждала камбэк — а получила проходняк.',
  ],
  F: [
    'После такого релиза карьера под вопросом.',
    'Фанаты в шоке. Это провал для артиста его уровня.',
    'Ожидания были высоки. Результат — катастрофа.',
  ],
};

// Helper to pick a critic reaction
export function pickCriticReaction(grade: TrackReleaseResult['grade'], stage: number): string {
  const pool = stage >= 3 ? CRITIC_REACTIONS_EXPECTED[grade] : CRITIC_REACTIONS_NOBODY[grade];
  return pool[Math.floor(Math.random() * pool.length)];
}

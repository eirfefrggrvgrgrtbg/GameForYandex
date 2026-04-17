import type { PlayerState } from '../core/PlayerState';
import { EndingInfo, EndingResolver } from './EndingResolver';
import { I18n } from '../i18n/I18n';

export type CareerEndingBonusType = 'normal' | 'good' | 'best' | 'elite' | 'secret';

export interface CareerResultPayload {
  resultId: string;
  careerScore: number;
  careerTimeMs: number;
  careerDays: number;
  fans: number;
  money: number;
  popularity: number;
  totalReleases: number;
  totalConcerts: number;
  totalTours: number;
  legendaryMoments: number;
  finalStage: number;
  stageBonus: number;
  endingType: CareerEndingBonusType;
  endingBonus: number;
  endingTitle: string;
}

export function getStageBonus(stage: number): number {
  const normalizedStage = Math.max(1, Math.min(5, Math.floor(stage || 1)));
  const bonuses: Record<number, number> = {
    1: 0,
    2: 800,
    3: 2200,
    4: 5200,
    5: 10000,
  };

  return bonuses[normalizedStage] ?? 0;
}

export function getEndingBonus(endingType: CareerEndingBonusType): number {
  switch (endingType) {
    case 'good':
      return 2500;
    case 'best':
      return 6000;
    case 'elite':
    case 'secret':
      return 10000;
    case 'normal':
    default:
      return 0;
  }
}

export function resolveCareerEndingType(ending: EndingInfo): CareerEndingBonusType {
  switch (ending.category) {
    case 'GOOD':
    case 'GREAT':
      return 'good';
    case 'EXCELLENT':
      return 'best';
    case 'IDEAL':
      return ending.id === 'thailand' ? 'elite' : 'secret';
    case 'BAD':
    case 'NEUTRAL':
    default:
      return 'normal';
  }
}

export function getCareerDays(state: PlayerState): number {
  return Math.max(1, Math.floor(state.day || 1));
}

export function calculateCareerTimeMs(state: PlayerState): number {
  return getCareerDays(state) * 3 * 60 * 1000;
}

export function calculateCareerScore(state: PlayerState): number {
  const ending = EndingResolver.resolveEnding(state);
  return calculateCareerScoreForEnding(state, resolveCareerEndingType(ending));
}

export function calculateCareerScoreForEnding(
  state: PlayerState,
  endingType: CareerEndingBonusType,
): number {
  const stageBonus = getStageBonus(state.stage);
  const endingBonus = getEndingBonus(endingType);

  return Math.max(0, Math.floor(
    (state.fans || 0) * 1 +
    Math.floor((state.money || 0) * 0.08) +
    (state.popularity || 0) * 120 +
    (state.totalReleases || 0) * 180 +
    (state.totalConcerts || 0) * 260 +
    (state.totalTours || 0) * 420 +
    (state.legendaryMoments || 0) * 900 +
    stageBonus +
    endingBonus,
  ));
}

export function buildCareerResultPayload(
  state: PlayerState,
  ending: EndingInfo = EndingResolver.resolveEnding(state),
): CareerResultPayload {
  const endingType = resolveCareerEndingType(ending);
  const endingBonus = getEndingBonus(endingType);
  const stageBonus = getStageBonus(state.stage);
  const careerDays = getCareerDays(state);
  const careerScore = calculateCareerScoreForEnding(state, endingType);
  const careerTimeMs = calculateCareerTimeMs(state);
  const resultId = [
    state.playerName || 'player',
    careerDays,
    state.stage,
    state.fans,
    state.money,
    state.popularity,
    state.totalReleases,
    state.totalConcerts,
    state.totalTours,
    state.legendaryMoments,
    ending.id,
  ].join(':');

  return {
    resultId,
    careerScore,
    careerTimeMs,
    careerDays,
    fans: Math.max(0, Math.floor(state.fans || 0)),
    money: Math.floor(state.money || 0),
    popularity: Math.max(0, Math.floor(state.popularity || 0)),
    totalReleases: Math.max(0, Math.floor(state.totalReleases || 0)),
    totalConcerts: Math.max(0, Math.floor(state.totalConcerts || 0)),
    totalTours: Math.max(0, Math.floor(state.totalTours || 0)),
    legendaryMoments: Math.max(0, Math.floor(state.legendaryMoments || 0)),
    finalStage: Math.max(1, Math.min(5, Math.floor(state.stage || 1))),
    stageBonus,
    endingType,
    endingBonus,
    endingTitle: I18n.t(ending.titleRu || ending.title),
  };
}

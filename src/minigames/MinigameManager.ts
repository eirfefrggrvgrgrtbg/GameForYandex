/**
 * MinigameManager — difficulty configs, result utilities for minigames.
 * Difficulty scales every 10 skill levels (tier 0–5).
 */
import type { PlayerState } from '../core/PlayerState';
import { I18n } from '../i18n/I18n';

export interface MinigameConfig {
  targetSkill: keyof PlayerState['skills'];
  baseExp: number;     // Base XP, scaled by grade + tier
  skillLevel: number;  // 0–50, drives tier selection
  timingRoundsOverride?: number;
  requiredSuccessHitsForLevel?: number;
}

// ─── Difficulty system ─────────────────────────────────────────────────────
export interface DifficultyConfig {
  tier: number;            // 0–5
  label: string;           // shown as badge in-game
  accentHex: string;       // CSS color
  accentColor: number;     // 0xRRGGBB for Phaser

  // TapGame
  tapDuration: number;     // ms
  tapTarget: number;       // taps needed for S grade
  tapFakeZones: number;    // 0-2 penalty zones
  tapZoneMoving: boolean;  // zone drifts side-to-side

  // HoldZoneGame
  holdDuration: number;    // ms
  holdZoneFrac: number;    // zone height as fraction of track height
  holdZoneMoving: boolean; // green zone drifts
  holdFakeZone: boolean;   // red "trap" zone

  // TimingGame
  timingRounds: number;    // hits required
  barSpeed: number;        // oscillation multiplier
  timingZoneFrac: number;  // green zone width fraction
  timingFakeZones: boolean;// fake green zone near the real one

  // Shared
  comboEnabled: boolean;
  expMultiplier: number;    // 1.0–3.0
  qualityBonusMax: number;  // max quality % bonus on S
}

const TIER_CONFIGS: DifficultyConfig[] = [
  // Tier 0 — lvl 0-9 — Новичок
  {
    tier: 0, label: I18n.t('Новичок'), accentHex: '#88CCFF', accentColor: 0x88CCFF,
    tapDuration: 6000, tapTarget: 30, tapFakeZones: 0, tapZoneMoving: false,
    holdDuration: 8700, holdZoneFrac: 0.40, holdZoneMoving: false, holdFakeZone: false,
    timingRounds: 5, barSpeed: 1.05, timingZoneFrac: 0.25, timingFakeZones: false,
    comboEnabled: false, expMultiplier: 1.0, qualityBonusMax: 5,
  },
  // Tier 1 — lvl 10-19 — Любитель
  {
    tier: 1, label: I18n.t('Любитель'), accentHex: '#66FF99', accentColor: 0x66FF99,
    tapDuration: 5300, tapTarget: 39, tapFakeZones: 0, tapZoneMoving: false,
    holdDuration: 8000, holdZoneFrac: 0.36, holdZoneMoving: false, holdFakeZone: false,
    timingRounds: 6, barSpeed: 1.43, timingZoneFrac: 0.20, timingFakeZones: false,
    comboEnabled: true, expMultiplier: 1.3, qualityBonusMax: 8,
  },
  // Tier 2 — lvl 20-29 — Средний
  {
    tier: 2, label: I18n.t('Средний'), accentHex: '#FFDD44', accentColor: 0xFFDD44,
    tapDuration: 4700, tapTarget: 48, tapFakeZones: 1, tapZoneMoving: false,
    holdDuration: 7300, holdZoneFrac: 0.31, holdZoneMoving: false, holdFakeZone: false,
    timingRounds: 6, barSpeed: 1.88, timingZoneFrac: 0.16, timingFakeZones: false,
    comboEnabled: true, expMultiplier: 1.6, qualityBonusMax: 12,
  },
  // Tier 3 — lvl 30-39 — Профи
  {
    tier: 3, label: I18n.t('Профи'), accentHex: '#FF8844', accentColor: 0xFF8844,
    tapDuration: 4300, tapTarget: 57, tapFakeZones: 1, tapZoneMoving: false,
    holdDuration: 6700, holdZoneFrac: 0.24, holdZoneMoving: true, holdFakeZone: true,
    timingRounds: 8, barSpeed: 2.48, timingZoneFrac: 0.12, timingFakeZones: true,
    comboEnabled: true, expMultiplier: 2.0, qualityBonusMax: 16,
  },
  // Tier 4 — lvl 40-49 — Эксперт
  {
    tier: 4, label: I18n.t('Эксперт'), accentHex: '#FF4488', accentColor: 0xFF4488,
    tapDuration: 4000, tapTarget: 18, tapFakeZones: 2, tapZoneMoving: true,
    holdDuration: 6300, holdZoneFrac: 0.19, holdZoneMoving: true, holdFakeZone: true,
    timingRounds: 9, barSpeed: 3.23, timingZoneFrac: 0.08, timingFakeZones: true,
    comboEnabled: true, expMultiplier: 2.5, qualityBonusMax: 20,
  },
  // Tier 5 — lvl 50 — Легенда
  {
    tier: 5, label: I18n.t('Легенда'), accentHex: '#FFD700', accentColor: 0xFFD700,
    tapDuration: 3050, tapTarget: 9, tapFakeZones: 2, tapZoneMoving: true,
    holdDuration: 5000, holdZoneFrac: 0.13, holdZoneMoving: true, holdFakeZone: true,
    timingRounds: 13, barSpeed: 4.95, timingZoneFrac: 0.05, timingFakeZones: true,
    comboEnabled: true, expMultiplier: 3.0, qualityBonusMax: 25,
  },
];

/** Returns DifficultyConfig for a 0–50 skill level. Each 10 levels = new tier. */
export function getDifficultyConfig(skillLevel: number): DifficultyConfig {
  const tier = Math.min(5, Math.floor(Math.max(0, skillLevel) / 10));
  return TIER_CONFIGS[tier];
}

// ─── Result types ──────────────────────────────────────────────────────────
export interface MinigameResult {
  score: number;           // 0.0–1.0
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  expGained: number;
  qualityBonus: number;    // 0–25 — bonus % added to next track quality
  combo: number;           // max combo reached
  successHits?: number;
  totalRounds?: number;
  requiredHitsForLevel?: number;
  levelUpQualified?: boolean;
}

export function calcResult(
  score: number,
  baseExp: number,
  diff: DifficultyConfig,
  maxCombo = 0,
): MinigameResult {
  let grade: MinigameResult['grade'];
  let gradeMultiplier: number;

  if (score >= 0.9)       { grade = 'S'; gradeMultiplier = 2.0; }
  else if (score >= 0.75) { grade = 'A'; gradeMultiplier = 1.5; }
  else if (score >= 0.55) { grade = 'B'; gradeMultiplier = 1.0; }
  else if (score >= 0.35) { grade = 'C'; gradeMultiplier = 0.5; }
  else                    { grade = 'F'; gradeMultiplier = 0.1; }

  return {
    score,
    grade,
    expGained: Math.round(baseExp * gradeMultiplier * diff.expMultiplier),
    qualityBonus: Math.round(diff.qualityBonusMax * score),
    combo: maxCombo,
  };
}

export const GRADE_COLORS: Record<MinigameResult['grade'], string> = {
  S: '#FFD700',
  A: '#00FF88',
  B: '#88CCFF',
  C: '#FFAA00',
  F: '#FF4444',
};

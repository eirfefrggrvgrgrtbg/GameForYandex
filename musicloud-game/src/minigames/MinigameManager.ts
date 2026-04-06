/**
 * MinigameManager — shared utility for launching and receiving results from minigames.
 * 
 * Usage: MinigameManager.launch(scene, 'TapGame', { targetSkill: 'text', baseExp: 50 }, callback)
 */
import type { PlayerState } from '../core/PlayerState';

export interface MinigameConfig {
  targetSkill: keyof PlayerState['skills'];
  baseExp: number;      // Base XP reward, multiplied by score
  skillLevel?: number;  // Current level, used to scale difficulty
}

export type MinigameResult = {
  score: number;        // 0.0 to 1.0
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  expGained: number;
};

export function calcResult(score: number, baseExp: number): MinigameResult {
  let grade: MinigameResult['grade'];
  let multiplier: number;

  if (score >= 0.9) { grade = 'S'; multiplier = 2.0; }
  else if (score >= 0.75) { grade = 'A'; multiplier = 1.5; }
  else if (score >= 0.55) { grade = 'B'; multiplier = 1.0; }
  else if (score >= 0.35) { grade = 'C'; multiplier = 0.5; }
  else { grade = 'F'; multiplier = 0.1; }

  return {
    score,
    grade,
    expGained: Math.round(baseExp * multiplier),
  };
}

export const GRADE_COLORS: Record<MinigameResult['grade'], string> = {
  S: '#FFD700',
  A: '#00FF88',
  B: '#88CCFF',
  C: '#FFAA00',
  F: '#FF4444',
};

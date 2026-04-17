import { PlayerState } from '../core/PlayerState';
import { StageProgression } from './StageProgression';

export type EndingType = 
  | 'factory_failure'
  | 'died_nobody'
  | 'local_nobody'
  | 'city_star'
  | 'almost_legend'
  | 'top_artist'
  | 'thailand';

export interface EndingInfo {
  id: EndingType;
  title: string;
  titleRu: string;
  category: 'BAD' | 'NEUTRAL' | 'GOOD' | 'GREAT' | 'EXCELLENT' | 'IDEAL';
  summary: string;
  narrative: string[];
  color: string;
}

export const ENDING_DEFINITIONS: Record<EndingType, EndingInfo> = {
  factory_failure: {
    id: 'factory_failure',
    title: 'ending.factory_failure.title',
    titleRu: 'ending.factory_failure.title',
    category: 'BAD',
    summary: 'ending.factory_failure.summary',
    narrative: [
      'ending.factory_failure.narrative1',
      'ending.factory_failure.narrative2',
      'ending.factory_failure.narrative3',
      'ending.factory_failure.narrative4',
    ],
    color: '#441111'
  },
  died_nobody: {
    id: 'died_nobody',
    title: 'ending.died_nobody.title',
    titleRu: 'ending.died_nobody.title',
    category: 'BAD',
    summary: 'ending.died_nobody.summary',
    narrative: [
      'ending.died_nobody.narrative1',
      'ending.died_nobody.narrative2',
      'ending.died_nobody.narrative3',
      'ending.died_nobody.narrative4',
    ],
    color: '#331111'
  },
  local_nobody: {
    id: 'local_nobody',
    title: 'ending.local_nobody.title',
    titleRu: 'ending.local_nobody.title',
    category: 'NEUTRAL',
    summary: 'ending.local_nobody.summary',
    narrative: [
      'ending.local_nobody.narrative1',
      'ending.local_nobody.narrative2',
      'ending.local_nobody.narrative3',
      'ending.local_nobody.narrative4',
    ],
    color: '#444422'
  },
  city_star: {
    id: 'city_star',
    title: 'ending.city_star.title',
    titleRu: 'ending.city_star.title',
    category: 'GOOD',
    summary: 'ending.city_star.summary',
    narrative: [
      'ending.city_star.narrative1',
      'ending.city_star.narrative2',
      'ending.city_star.narrative3',
      'ending.city_star.narrative4',
    ],
    color: '#224422'
  },
  almost_legend: {
    id: 'almost_legend',
    title: 'ending.almost_legend.title',
    titleRu: 'ending.almost_legend.title',
    category: 'GREAT',
    summary: 'ending.almost_legend.summary',
    narrative: [
      'ending.almost_legend.narrative1',
      'ending.almost_legend.narrative2',
      'ending.almost_legend.narrative3',
      'ending.almost_legend.narrative4',
    ],
    color: '#222244'
  },
  top_artist: {
    id: 'top_artist',
    title: 'ending.top_artist.title',
    titleRu: 'ending.top_artist.title',
    category: 'EXCELLENT',
    summary: 'ending.top_artist.summary',
    narrative: [
      'ending.top_artist.narrative1',
      'ending.top_artist.narrative2',
      'ending.top_artist.narrative3',
      'ending.top_artist.narrative4',
    ],
    color: '#442244'
  },
  thailand: {
    id: 'thailand',
    title: 'ending.thailand.title',
    titleRu: 'ending.thailand.title',
    category: 'IDEAL',
    summary: 'ending.thailand.summary',
    narrative: [
      'ending.thailand.narrative1',
      'ending.thailand.narrative2',
      'ending.thailand.narrative3',
      'ending.thailand.narrative4',
      'ending.thailand.narrative5',
    ],
    color: '#114422'
  }
};

export class EndingResolver {
  static resolveEnding(state: PlayerState): EndingInfo {
    // Check for Thailand ending (IDEAL)
    if (this.checkThailandEnding(state)) {
      return ENDING_DEFINITIONS.thailand;
    }
    
    // Check for factory/school failure (BAD)
    if (this.checkFactoryFailure(state)) {
      return ENDING_DEFINITIONS.factory_failure;
    }
    
    // Check for died as nobody (BAD)
    if (this.checkDiedNobody(state)) {
      return ENDING_DEFINITIONS.died_nobody;
    }
    
    // Check stage-based endings
    const stage = StageProgression.getStageLevel(state.fans);
    
    if (stage >= 5) {
      return ENDING_DEFINITIONS.top_artist;
    }
    
    if (stage >= 4) {
      return ENDING_DEFINITIONS.almost_legend;
    }
    
    if (stage >= 3) {
      return ENDING_DEFINITIONS.city_star;
    }
    
    // Default: local nobody
    return ENDING_DEFINITIONS.local_nobody;
  }

  private static checkThailandEnding(state: PlayerState): boolean {
    // Must be stage 5, rich, and burned out
    // Also needs special "retire" flag that would be set by a choice
    const stageByFans = StageProgression.getStageLevel(state.fans);
    const hasStageFive = state.stage >= 5 || stageByFans >= 5;
    const hasRetireFlag = (state as any).retiredToThailand === true;

    return hasStageFive &&
           state.money >= 2000000 &&
           state.popularity >= 100 &&
           hasRetireFlag;
  }

  private static checkFactoryFailure(state: PlayerState): boolean {
    // Failed school exams and never progressed
    const stage = StageProgression.getStageLevel(state.fans);
    const failedExams = state.examAttemptsLeft <= 0;
    const stuckInSchool = state.stage === 1 && state.day > 200;

    return (failedExams && stage <= 1) || stuckInSchool;
  }

  private static checkDiedNobody(state: PlayerState): boolean {
    // Extreme burnout or broke and broken
    const extremeBurnout = state.burnout >= 100;
    const brokeAndBroken = state.money <= 0 && state.mood < 20 && state.stress > 80;
    
    return extremeBurnout || brokeAndBroken;
  }

  static shouldTriggerEnding(state: PlayerState): boolean {
    // Trigger ending if:
    // 1. Reached day limit (500 days)
    // 2. Burnout at 100
    // 3. Failed school multiple times
    // 4. Player chose to retire
    
    if (state.day >= 500) return true;
    if (state.burnout >= 100) return true;
    if (state.examAttemptsLeft <= 0 && state.stage === 1) return true;
    if ((state as any).retiredToThailand) return true;
    
    return false;
  }
}

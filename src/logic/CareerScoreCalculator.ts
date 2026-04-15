import { PlayerState } from '../core/PlayerState';

export interface ScoreBreakdown {
  stagePoints: number;
  fansPoints: number;
  moneyPoints: number;
  releasesPoints: number;
  concertsPoints: number;
  toursPoints: number;
  skillsPoints: number;
  lowStressBonus: number;
  schoolBonus: number;
  legendaryBonus: number;
  
  schoolPenalty: number;
  burnoutPenalty: number;
  earlyQuitPenalty: number;
  
  totalScore: number;
  rank: string;
}

export interface CareerStats {
  daysPlayed: number;
  finalStage: number;
  finalFans: number;
  finalMoney: number;
  totalReleases: number;
  totalConcerts: number;
  totalTours: number;
  averageSkillLevel: number;
  averageStress: number;
  finalBurnout: number;
  examsPassed: number;
  examsFailed: number;
  legendaryMoments: number;
}

export class CareerScoreCalculator {
  static calculateCareerStats(state: PlayerState): CareerStats {
    const skills = Object.values(state.skills);
    const avgSkill = skills.reduce((sum, s) => sum + s.level, 0) / skills.length;
    
    // These would ideally come from tracking in PlayerState
    // For now, we estimate based on what we have
    const totalReleases = 0; // Would need to track this
    const totalConcerts = 0; // Would need to track this
    const totalTours = 0; // Would need to track this
    const legendaryMoments = 0; // Would track special achievements
    
    return {
      daysPlayed: state.day,
      finalStage: state.stage,
      finalFans: state.fans,
      finalMoney: state.money,
      totalReleases,
      totalConcerts,
      totalTours,
      averageSkillLevel: avgSkill,
      averageStress: state.stress,
      finalBurnout: state.burnout,
      examsPassed: state.examsPassed,
      examsFailed: Math.max(0, 3 - state.examAttemptsLeft),
      legendaryMoments
    };
  }

  static calculateScore(_state: PlayerState, stats: CareerStats): ScoreBreakdown {
    // Stage reached (1000 points per stage)
    const stagePoints = stats.finalStage * 1000;
    
    // Fanbase (fans / 10, max 5000)
    const fansPoints = Math.min(5000, Math.floor(stats.finalFans / 10));
    
    // Money (money / 20, max 5000)
    const moneyPoints = Math.min(5000, Math.floor(stats.finalMoney / 20));
    
    // Releases (50 points each, max 2000)
    const releasesPoints = Math.min(2000, stats.totalReleases * 50);
    
    // Concerts (100 points each, max 3000)
    const concertsPoints = Math.min(3000, stats.totalConcerts * 100);
    
    // Tours (500 points each, max 2500)
    const toursPoints = Math.min(2500, stats.totalTours * 500);
    
    // Skills average (100 per level, max 700)
    const skillsPoints = Math.min(700, Math.floor(stats.averageSkillLevel * 100));
    
    // Low stress bonus (max 500)
    const lowStressBonus = Math.max(0, Math.floor((100 - stats.averageStress) * 5));
    
    // School success (200 per exam passed, max 600)
    const schoolBonus = Math.min(600, stats.examsPassed * 200);
    
    // Legendary moments (300 each)
    const legendaryBonus = stats.legendaryMoments * 300;
    
    // Penalties
    const schoolPenalty = stats.examsFailed * 200;
    const burnoutPenalty = Math.floor(stats.finalBurnout * 10);
    const earlyQuitPenalty = 0; // Would calculate if quit before day limit
    
    const totalScore = 
      stagePoints + fansPoints + moneyPoints + releasesPoints + 
      concertsPoints + toursPoints + skillsPoints + lowStressBonus + 
      schoolBonus + legendaryBonus - schoolPenalty - burnoutPenalty - earlyQuitPenalty;
    
    const rank = this.getRank(totalScore);
    
    return {
      stagePoints,
      fansPoints,
      moneyPoints,
      releasesPoints,
      concertsPoints,
      toursPoints,
      skillsPoints,
      lowStressBonus,
      schoolBonus,
      legendaryBonus,
      schoolPenalty,
      burnoutPenalty,
      earlyQuitPenalty,
      totalScore,
      rank
    };
  }

  static getRank(score: number): string {
    if (score < 1000) return 'F - Неудачник';
    if (score < 3000) return 'D - Начинающий';
    if (score < 6000) return 'C - Любитель';
    if (score < 10000) return 'B - Профессионал';
    if (score < 15000) return 'A - Звезда';
    if (score < 20000) return 'S - Легенда';
    return 'SS - Легенда рэпа';
  }

  static getScoreMessage(score: number): string {
    if (score < 1000) return 'Не твой путь, увы.';
    if (score < 3000) return 'Есть потенциал, но нужно работать.';
    if (score < 6000) return 'Неплохо! Продолжай в том же духе.';
    if (score < 10000) return 'Отличная карьера! Ты многого достиг.';
    if (score < 15000) return 'Потрясающе! Ты настоящая звезда!';
    if (score < 20000) return 'Легендарная карьера! Тебя запомнят навсегда!';
    return 'ИДЕАЛЬНО! Ты достиг абсолютной вершины!';
  }
}

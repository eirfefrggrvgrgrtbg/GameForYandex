export type TimePhase = 'Morning' | 'Day' | 'Evening';

export interface SkillData {
  level: number;
  exp: number;
}

export interface PlayerState {
  // Core
  money: number;
  energy: number;
  day: number;
  phase: TimePhase;
  
  // Mental
  mood: number;
  stress: number;
  burnout: number;
  
  // Career
  popularity: number;
  fans: number;
  stage: number;
  
  // School
  studyReadiness: number;
  examAttemptsLeft: number;
  examsPassed: number;
  
  // Skills
  skills: {
    text: SkillData;
    flow: SkillData;
    beatmaking: SkillData;
    mixing: SkillData;
    visual: SkillData;
    promotion: SkillData;
    performance: SkillData;
  };
}

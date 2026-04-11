import type { EquipmentId } from '../data/EquipmentConfig';

export type TimePhase = 'Morning' | 'Day' | 'Evening';

export interface SkillData {
  level: number;
  exp: number;
}

export interface PlayerState {
  // Core
  playerName: string;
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
  monetizationUnlocked: boolean;
  pendingAdminMessage: string | null;
  
  // School
  studyReadiness: number;
  examAttemptsLeft: number;
  examsPassed: number;
  controlFailsStage1: number;
  
  // Skills
  skills: {
    text: SkillData;
    flow: SkillData;
    beatmaking: SkillData;
    mixing: SkillData;
    visual: SkillData;
    promotion: SkillData;
    performance: SkillData;
    schoolStudy: SkillData;
  };

  // Event system
  pendingEventId: string | null;
  eventCooldowns: Record<string, number>; // eventId -> last day it fired
  eventHistory: string[]; // log of "Day X: [title] - [outcome]"

  // Career tracking for score calculation
  totalReleases: number;
  totalConcerts: number;
  totalTours: number;
  legendaryMoments: number;
  retiredToThailand: boolean;

  // Placeholder ad monetization hooks
  skillAdLastDay: number;
  gearAdsUsedInStage: number;
  gearAdsStage: number;

  // Premium shop permanent upgrades
  premiumUpgrades: {
    royaltyManager: boolean;
    autoHustle: boolean;
    musicloudPro: boolean;
    unlimitedCard: boolean;
  };
  premiumNotifications: string[];

  // Permanent studio equipment inventory
  ownedEquipment: EquipmentId[];

  // One-time selected feat for upcoming release
  selectedFeatId: string | null;

  // Pending quality bonus from minigames, consumed on next track release (0–25%)
  pendingTrackQualityBonus: number;

  // Day ending state to force-close side panels
  dayEndPending: boolean;
  dayEndReason: 'night' | 'energy' | null;

  // Weekly economy pressure
  livingCostDebt: number;
  creativeDebtLock: boolean;

  // Story progression flags for stage 2 -> 3 family crisis arc
  storyProgress: {
    stage2AccidentTriggered: boolean;
    stage2AccidentCutsceneSeen: boolean;
    stage2MedicalGoalActive: boolean;
    stage2MedicalFundsDelivered: boolean;
    stage3TransitionComplete: boolean;
    stage3UnlockedDay: number | null;
    stage3ConcertCutsceneSeen: boolean;
    concertsUnlocked: boolean;
  };

  // Dev/debug-only switches (used by hidden debug panel in development mode)
  devOverrides?: {
    rentDisabled: boolean;
    weeklyCostsDisabled: boolean;
    rentMultiplier: number;
    taskPanelEnabled: boolean;
    graduationCutsceneSeen: boolean;
    musicloudLetterSeen: boolean;
    stageTransitionPending: boolean;
    criticReviewShown: boolean;
    currentObjectiveState: string;
  };
}

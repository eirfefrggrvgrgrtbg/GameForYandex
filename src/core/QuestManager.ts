/**
 * QuestManager.ts — Tracks quest progress, completion, and reward distribution.
 * Persisted via SaveLoadService alongside player state.
 */
import { GameStateManager } from './GameStateManager';
import { TrackManager } from './TrackManager';
import {
  type QuestDef,
  type QuestReward,
  getQuestsForStage,
  getMaxVisibleQuests,
} from '../data/QuestsConfig';

export interface QuestProgress {
  questId: string;
  current: number;
  completed: boolean;
  rewardClaimed: boolean;
}

export interface QuestSaveData {
  progress: Record<string, QuestProgress>;
  counters: Record<string, number>;  // custom counters (jobs_done, lyrics_written, etc.)
}

export class QuestManager {
  private static instance: QuestManager;
  private progress: Record<string, QuestProgress> = {};
  private counters: Record<string, number> = {};
  private recentlyCompleted: string[] = []; // ids of quests completed since last UI check

  static getInstance(): QuestManager {
    if (!QuestManager.instance) {
      QuestManager.instance = new QuestManager();
    }
    return QuestManager.instance;
  }

  reset() {
    this.progress = {};
    this.counters = {};
    this.recentlyCompleted = [];
  }

  load(data?: QuestSaveData) {
    if (data) {
      this.progress = data.progress || {};
      this.counters = data.counters || {};
    }
    this.recentlyCompleted = [];
  }

  save(): QuestSaveData {
    return {
      progress: this.progress,
      counters: this.counters,
    };
  }

  /** Increment a custom counter (e.g. 'jobs_done', 'lyrics_written') */
  incrementCounter(key: string, amount: number = 1) {
    this.counters[key] = (this.counters[key] ?? 0) + amount;
  }

  getCounter(key: string): number {
    return this.counters[key] ?? 0;
  }

  /** Get current value for a quest's checkKey by reading from state/counters */
  getQuestValue(checkKey: string): number {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const tm = TrackManager.getInstance();

    switch (checkKey) {
      // Direct state reads
      case 'money': return state.money;
      case 'fans': return state.fans;
      case 'popularity': return state.popularity;
      case 'totalReleases': return state.totalReleases;
      case 'totalConcerts': return state.totalConcerts;
      case 'totalTours': return state.totalTours;
      case 'studyReadiness': return state.studyReadiness;
      case 'energy': return state.energy;
      case 'examsPassed': return state.examsPassed;

      // Skill levels
      case 'skill_text': return state.skills.text.level;
      case 'skill_beatmaking': return state.skills.beatmaking.level;
      case 'skill_flow': return state.skills.flow.level;
      case 'skill_mixing': return state.skills.mixing.level;
      case 'skill_visual': return state.skills.visual.level;
      case 'skill_promotion': return state.skills.promotion.level;
      case 'skill_performance': return state.skills.performance.level;

      // Computed
      case 'equipment_count': return state.ownedEquipment.length;
      case 'best_track_views': {
        const best = tm.getBestTrack();
        return best?.currentViews ?? 0;
      }

      // Custom counters
      default: return this.counters[checkKey] ?? 0;
    }
  }

  /**
   * Check all active quests for completion. Called after state changes.
   * Returns list of newly completed quest IDs.
   */
  checkQuests(): string[] {
    const gsm = GameStateManager.getInstance();
    const stage = gsm.getState().stage;
    const quests = getQuestsForStage(stage);
    const newlyCompleted: string[] = [];

    for (const quest of quests) {
      const prog = this.getOrCreateProgress(quest.id);
      if (prog.completed) continue;

      const currentValue = this.getQuestValue(quest.checkKey);
      prog.current = currentValue;

      if (currentValue >= quest.target) {
        prog.completed = true;
        newlyCompleted.push(quest.id);
        this.recentlyCompleted.push(quest.id);
      }
    }

    return newlyCompleted;
  }

  /** Claim reward for a completed quest */
  claimReward(questId: string): { quest: QuestDef; reward: QuestReward } | null {
    const prog = this.progress[questId];
    if (!prog || !prog.completed || prog.rewardClaimed) return null;

    const gsm = GameStateManager.getInstance();
    const stage = gsm.getState().stage;
    const quest = getQuestsForStage(stage).find(q => q.id === questId);
    if (!quest) return null;

    prog.rewardClaimed = true;

    // Apply reward
    const state = gsm.getState();
    if (quest.reward.money) state.money += quest.reward.money;
    if (quest.reward.popularity) state.popularity = Math.min(100, state.popularity + quest.reward.popularity);
    if (quest.reward.energy) state.energy = Math.min(100, state.energy + quest.reward.energy);
    if (quest.reward.mood) state.mood = Math.min(100, state.mood + quest.reward.mood);
    gsm.save();

    return { quest, reward: quest.reward };
  }

  /** Get active quests for display (up to maxVisible, prioritizing main > side, uncomplete first) */
  getActiveQuests(): { quest: QuestDef; progress: QuestProgress }[] {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const stage = state.stage;
    const allQuests = getQuestsForStage(stage);
    const maxVisible = getMaxVisibleQuests(stage);

    const items = allQuests.map(quest => ({
      quest,
      progress: this.getOrCreateProgress(quest.id),
    }));

    return items
      .filter(i => !i.progress.rewardClaimed)
      .filter(i => this.isQuestUnlocked(i.quest, state.day))
      .sort((a, b) => {
        const aClaimReady = a.progress.completed && !a.progress.rewardClaimed;
        const bClaimReady = b.progress.completed && !b.progress.rewardClaimed;
        if (aClaimReady !== bClaimReady) return aClaimReady ? -1 : 1;

        const aCurrentStage = a.quest.stage === stage;
        const bCurrentStage = b.quest.stage === stage;
        if (aCurrentStage !== bCurrentStage) return aCurrentStage ? -1 : 1;

        if (a.quest.type !== b.quest.type) return a.quest.type === 'main' ? -1 : 1;
        if (a.quest.stage !== b.quest.stage) return b.quest.stage - a.quest.stage;
        return a.quest.order - b.quest.order;
      })
      .slice(0, maxVisible);
  }

  private isQuestUnlocked(quest: QuestDef, currentDay: number): boolean {
    if (quest.availableFromDay !== undefined && currentDay < quest.availableFromDay) {
      return false;
    }
    if (!quest.requires || quest.requires.length === 0) {
      return true;
    }
    return quest.requires.every((questId) => this.progress[questId]?.completed);
  }

  /** Pop recently completed quest IDs (for toast notifications) */
  consumeRecentlyCompleted(): string[] {
    const ids = [...this.recentlyCompleted];
    this.recentlyCompleted = [];
    return ids;
  }

  /** Check if ALL quests for current stage are completed and claimed */
  isStageQuestsComplete(): boolean {
    const gsm = GameStateManager.getInstance();
    const stage = gsm.getState().stage;
    const stageQuests = getQuestsForStage(stage).filter(q => q.stage === stage);
    return stageQuests.every(q => {
      const prog = this.progress[q.id];
      return prog?.completed && prog?.rewardClaimed;
    });
  }

  private getOrCreateProgress(questId: string): QuestProgress {
    if (!this.progress[questId]) {
      this.progress[questId] = {
        questId,
        current: 0,
        completed: false,
        rewardClaimed: false,
      };
    }
    return this.progress[questId];
  }
}

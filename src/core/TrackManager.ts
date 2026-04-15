import { I18n } from '../i18n/I18n';
/**
 * TrackManager.ts — Manages all released tracks, best track, and stat accumulation.
 * Now includes post-release lifecycle: gradual metric accrual, delayed critics, deferred payouts.
 */
import Phaser from 'phaser';
import {
  getMoodBoostByCriticScore,
  getReleaseSummary,
  getVerdictByScore,
  CriticBreakdown,
  TrackComponents,
  TrackReleaseResult,
  QUALITY_WEIGHTS,
  VIRAL_CHANCE,
  FEATURE_QUALITY_BONUS,
  getPromoMultiplier,
  CLIP_BONUS,
  calcBaseViews,
  REVENUE_PER_VIEW,
  getGrade,
  getTrackStatus,
  getCriticDelay,
  POST_RELEASE_DAYS,
  POST_RELEASE_DAILY_SHARE,
  getPostReleaseStageMultiplier,
  pickCriticReaction,
} from '../data/TrackConfig';
import type { SetupSkillKey } from '../data/EquipmentConfig';
export type { TrackReleaseResult } from '../data/TrackConfig';

/**
 * Tier-based diminishing returns for skill→critic efficiency.
 * Each 10-level tier contributes less (70% → 50% → 35% → 25%).
 * Ensures high-level skills still matter but don't trivially max out scores.
 */
function skillEffForCritic(level: number): number {
  if (level <= 0) return 0;
  if (level <= 10) return level;
  let eff = 10;
  let remaining = level - 10;
  const tierMults = [0.7, 0.5, 0.35, 0.25];
  let tierIdx = 0;
  while (remaining > 0 && tierIdx < tierMults.length) {
    const inTier = Math.min(remaining, 10);
    eff += inTier * tierMults[tierIdx];
    remaining -= inTier;
    tierIdx++;
  }
  // Beyond tier 5+: 0.15 per level
  if (remaining > 0) eff += remaining * 0.15;
  return eff;
}

export interface DailyGainEntry {
  views: number;
  fans: number;
  pop: number;
  revenue: number;
}

export interface ReleasedTrack {
  id: string;
  name: string;
  day: number;
  components: TrackComponents;
  quality: number;
  reviewDueDay: number;
  currentViews: number;
  reviewedDay?: number;
  reviewPanelShown?: boolean;
  result?: TrackReleaseResult;
  lifetimeRevenue?: number;
  adBoosted?: boolean;
  hasShotClip?: boolean;

  // Post-release lifecycle (4 days)
  postReleaseDay: number;         // 0..4+, current day of lifecycle
  postReleaseComplete: boolean;   // lifecycle finished?
  expectedViews: number;          // expected total views
  expectedFanGain: number;        // expected total fan gain
  expectedPopGain: number;        // expected total popularity gain
  expectedRevenue: number;        // expected total revenue
  accruedViews: number;           // accrued views so far
  accruedFanGain: number;         // accrued fan gain so far
  accruedPopGain: number;         // accrued popularity gain so far
  accruedRevenue: number;         // accrued revenue (not yet paid)
  dailyGains: DailyGainEntry[];   // history of daily gains (for sparkline)
  pendingPayout: boolean;         // waiting for final payout?
  criticReaction?: string;        // critic reaction text
  adBoostedSummary?: boolean;     // has the post-release ad bonus been claimed?

  // Feat context for release economy and UI
  featArtistName?: string;
  featSynergyPercent?: number;
  featArtistCutPercent?: number;
  featPlayerRevenueShare?: number;
  featDealLabels?: string[];
}

export interface ReviewContext {
  day: number;
  stage: number;
  popularity: number;
  fans?: number;
  totalReleases?: number;
  stress?: number;
  burnout?: number;
  monetizationUnlocked: boolean;
  musicloudPro: boolean;
  skills: {
    text: number;
    beatmaking: number;
    flow: number;
    mixing: number;
    promotion: number;
  };
  setupBonuses: Record<SetupSkillKey, number>;
}

export interface ReviewTickResult {
  reviewedTrackIds: string[];
  totalRevenue: number;
  totalFanGain: number;
  totalPopularityGain: number;
  totalMoodBoost: number;
  completedTrackIds: string[];  // tracks that finished post-release cycle
}

export interface ReleasePerformanceContext {
  fans: number;
  totalReleases: number;
  stress: number;
  burnout: number;
}

export interface FeatReleaseContext {
  artistName: string;
  synergyPercent: number;
  artistCutPercent: number;
  playerRevenueShare: number;
  reachMultiplier: number;
  fanMultiplier: number;
  popularityMultiplier: number;
  dealLabels?: string[];
}

const TRACK_NAMES_A = ['Тёмный', 'Ночной', 'Уличный', 'Холодный', 'Горящий', 'Свежий', 'Сильный', 'Чёрный', 'Красный', 'Золотой'];
const TRACK_NAMES_B = ['поток', 'прайм', 'путь', 'дым', 'огонь', 'блок', 'дрейф', 'ребро', 'знак', 'смысл'];
const PASSIVE_REVENUE_PER_VIEW = 0.0009;

const CAREER_PHASE_VIEW_MULTIPLIER: Record<number, number> = {
  1: 1,
  2: 1.5,
  3: 2.6,
  4: 4.2,
  5: 6.2,
};

function getPhaseMultiplier(stage: number): number {
  const stageLevel = Math.max(1, Math.min(5, stage));
  return CAREER_PHASE_VIEW_MULTIPLIER[stageLevel] ?? CAREER_PHASE_VIEW_MULTIPLIER[5];
}

export class TrackManager {
  private static instance: TrackManager;
  private tracks: ReleasedTrack[] = [];
  private bestTrackId: string | null = null;
  private reviewNotifications: string[] = [];
  private payoutNotifications: string[] = [];

  static getInstance(): TrackManager {
    if (!TrackManager.instance) {
      TrackManager.instance = new TrackManager();
    }
    return TrackManager.instance;
  }

  reset() {
    this.tracks = [];
    this.bestTrackId = null;
    this.reviewNotifications = [];
    this.payoutNotifications = [];
  }

  load(data: { tracks: ReleasedTrack[]; bestId: string | null; reviewNotifications?: string[]; payoutNotifications?: string[] }) {
    this.tracks = (data.tracks || []).map((track) => {
      const hasResult = !!track.result;
      const reviewDueDay = track.reviewDueDay ?? (track.day + 1);
      const currentViews = track.currentViews ?? track.result?.views ?? 1;

      return {
        ...track,
        reviewDueDay,
        currentViews,
        lifetimeRevenue: track.lifetimeRevenue ?? track.result?.revenue ?? 0,
        adBoosted: track.adBoosted ?? false,
        adBoostedSummary: track.adBoostedSummary ?? false,
        reviewedDay: hasResult ? (track.reviewedDay ?? reviewDueDay) : track.reviewedDay,
        reviewPanelShown: track.reviewPanelShown ?? !!track.reviewedDay,
        // Backward compat: old tracks get completed post-release
        postReleaseDay: track.postReleaseDay ?? (hasResult ? POST_RELEASE_DAYS + 1 : 0),
        postReleaseComplete: track.postReleaseComplete ?? hasResult,
        expectedViews: track.expectedViews ?? track.result?.views ?? 0,
        expectedFanGain: track.expectedFanGain ?? track.result?.fanGain ?? 0,
        expectedPopGain: track.expectedPopGain ?? track.result?.popularityGain ?? 0,
        expectedRevenue: track.expectedRevenue ?? track.result?.revenue ?? 0,
        accruedViews: track.accruedViews ?? track.result?.views ?? 0,
        accruedFanGain: track.accruedFanGain ?? track.result?.fanGain ?? 0,
        accruedPopGain: track.accruedPopGain ?? track.result?.popularityGain ?? 0,
        accruedRevenue: track.accruedRevenue ?? track.result?.revenue ?? 0,
        dailyGains: track.dailyGains ?? [],
        pendingPayout: track.pendingPayout ?? false,
        criticReaction: track.criticReaction,
        featArtistName: track.featArtistName,
        featSynergyPercent: track.featSynergyPercent,
        featArtistCutPercent: track.featArtistCutPercent,
        featPlayerRevenueShare: track.featPlayerRevenueShare,
        featDealLabels: track.featDealLabels ?? [],
      };
    });

    this.bestTrackId = data.bestId || null;
    this.reviewNotifications = data.reviewNotifications || [];
    this.payoutNotifications = data.payoutNotifications || [];
    this.recomputeBestTrack();
  }

  save() {
    return {
      tracks: this.tracks,
      bestId: this.bestTrackId,
      reviewNotifications: this.reviewNotifications,
      payoutNotifications: this.payoutNotifications,
    };
  }

  getAllTracks(): ReleasedTrack[] {
    return this.tracks;
  }

  getBestTrack(): ReleasedTrack | null {
    if (!this.bestTrackId) return null;
    return this.tracks.find(t => t.id === this.bestTrackId) || null;
  }

  getTrackById(trackId: string): ReleasedTrack | undefined {
    return this.tracks.find(track => track.id === trackId);
  }

  /** Get tracks currently in post-release lifecycle (not yet complete) */
  getActivePostReleaseTracks(): ReleasedTrack[] {
    return this.tracks.filter(t => !t.postReleaseComplete);
  }

  /** Get tracks with pending payouts */
  getPendingPayoutTracks(): ReleasedTrack[] {
    return this.tracks.filter(t => t.pendingPayout);
  }

  applyReleaseAdBoost(trackId: string): { ok: boolean; message: string; addedViews: number } {
    const track = this.getTrackById(trackId);
    if (!track || !track.result) {
      return { ok: false, message: I18n.t('Трек ещё не прошёл ревью.'), addedViews: 0 };
    }
    if (track.adBoosted) {
      return { ok: false, message: I18n.t('Рекламный буст уже применён к этому треку.'), addedViews: 0 };
    }

    // Apply uniform x1.5 boost to ALL accrued metrics and remaining expected values
    const BOOST = 1.5;

    const prevViews = track.accruedViews;
    track.accruedViews  = Math.round(track.accruedViews * BOOST);
    track.accruedFanGain  = Math.round(track.accruedFanGain * BOOST);
    track.accruedPopGain  = Math.round(track.accruedPopGain * BOOST);
    track.accruedRevenue  = Math.round(track.accruedRevenue * BOOST);

    // Also scale expected totals so future daily ticks accrue at the boosted rate
    track.expectedViews   = Math.round(track.expectedViews * BOOST);
    track.expectedFanGain = Math.round(track.expectedFanGain * BOOST);
    track.expectedPopGain = Math.round(track.expectedPopGain * BOOST);
    track.expectedRevenue = Math.round(track.expectedRevenue * BOOST);

    track.adBoosted = true;
    track.currentViews = track.accruedViews;

    // Sync result fields for UI display
    track.result.views            = track.accruedViews;
    track.result.fanGain          = track.accruedFanGain;
    track.result.popularityGain   = track.accruedPopGain;
    track.result.revenue          = track.accruedRevenue;
    track.result.status = getTrackStatus(track.result.grade, track.result.views, track.result.criticScore);

    const addedViews = track.accruedViews - prevViews;
    return {
      ok: true,
      message: I18n.t(`Рекламный буст ×1.5: +${addedViews} просмотров, +50% фанатов, популярности и дохода.`),
      addedViews,
    };
  }

  applyMusicloudProToCurrentTracks(): { boostedTracks: number; totalAddedViews: number } {
    let boostedTracks = 0;
    let totalAddedViews = 0;

    this.tracks.forEach((track) => {
      const before = track.currentViews;
      if (before <= 0) {
        return;
      }

      const after = Math.max(before + 1, Math.round(before * 1.5));
      const added = after - before;
      if (added <= 0) {
        return;
      }

      track.currentViews = after;
      if (track.result) {
        track.result.views = after;
        track.result.revenue = Math.round((track.result.revenue ?? 0) * 1.95);
        track.result.status = getTrackStatus(track.result.grade, track.result.views, track.result.criticScore);
      }
      track.lifetimeRevenue = Math.round((track.lifetimeRevenue ?? 0) * 1.95);

      boostedTracks += 1;
      totalAddedViews += added;
    });

    return { boostedTracks, totalAddedViews };
  }

  applyConcertListenBoost(listens: number): { appliedViews: number; affectedTracks: string[] } {
    const total = Math.max(0, Math.round(listens));
    if (total <= 0 || this.tracks.length === 0) {
      return { appliedViews: 0, affectedTracks: [] };
    }

    const recent = this.tracks.slice(-3).reverse();
    const weights = [0.55, 0.3, 0.15];
    let remaining = total;
    let appliedViews = 0;
    const affectedTracks: string[] = [];

    recent.forEach((track, idx) => {
      if (remaining <= 0 || !track.result) {
        return;
      }

      const raw = idx === recent.length - 1
        ? remaining
        : Math.round(total * (weights[idx] ?? 0.1));
      const addViews = Math.min(remaining, Math.max(0, raw));
      if (addViews <= 0) {
        return;
      }

      remaining -= addViews;
      appliedViews += addViews;
      affectedTracks.push(track.name);

      track.currentViews += addViews;
      track.result.views += addViews;
      if (!track.postReleaseComplete) {
        track.accruedViews += addViews;
      }
      track.result.status = getTrackStatus(track.result.grade, track.result.views, track.result.criticScore);
    });

    return { appliedViews, affectedTracks };
  }

  getRoyaltyManagerPayout(): { amount: number; trackName: string | null } {
    const bestTrack = this.getBestTrack();
    if (!bestTrack) {
      return { amount: 0, trackName: null };
    }

    const totalRevenue = bestTrack.lifetimeRevenue ?? bestTrack.result?.revenue ?? 0;
    const amount = Math.max(0, Math.floor(totalRevenue * 0.2));
    return { amount, trackName: bestTrack.name };
  }

  consumeNextReviewNotification(): ReleasedTrack | null {
    while (this.reviewNotifications.length > 0) {
      const trackId = this.reviewNotifications.shift()!;
      const track = this.getTrackById(trackId);
      if (track && track.result && track.reviewedDay && !track.reviewPanelShown) {
        return track;
      }
    }

    const fallback = this.tracks.find((track) =>
      !!track.result && !!track.reviewedDay && !track.reviewPanelShown
    );
    if (fallback) {
      return fallback;
    }

    return null;
  }

  markReviewAsShown(trackId: string) {
    const track = this.getTrackById(trackId);
    if (!track) {
      return;
    }
    track.reviewPanelShown = true;
    this.reviewNotifications = this.reviewNotifications.filter((id) => id !== trackId);
  }

  consumeNextPayoutNotification(): ReleasedTrack | null {
    while (this.payoutNotifications.length > 0) {
      const trackId = this.payoutNotifications.shift()!;
      const track = this.getTrackById(trackId);
      if (track && track.pendingPayout) {
        return track;
      }
    }
    return null;
  }

  /** Consume the payout for a track: mark as paid, return amount */
  consumePayout(trackId: string): { amount: number; track: ReleasedTrack } | null {
    const track = this.getTrackById(trackId);
    if (!track || !track.pendingPayout) return null;

    const amount = track.accruedRevenue;
    track.pendingPayout = false;
    track.lifetimeRevenue = (track.lifetimeRevenue ?? 0) + amount;

    return { amount, track };
  }

  generateTrackName(): string {
    const a = TRACK_NAMES_A[Math.floor(Math.random() * TRACK_NAMES_A.length)];
    const b = TRACK_NAMES_B[Math.floor(Math.random() * TRACK_NAMES_B.length)];
    return `${a} ${b}`;
  }

  /**
   * Calculate quality from components and player's skill levels.
   */
  calculateQuality(
    components: TrackComponents,
    skills: { text: number; beatmaking: number; flow: number; mixing: number },
    setupBonuses: Partial<Record<SetupSkillKey, number>> = {}
  ): number {
    const textEffSkill = skills.text + (setupBonuses.text ?? 0);
    const beatEffSkill = skills.beatmaking + (setupBonuses.beatmaking ?? 0);
    const flowEffSkill = skills.flow + (setupBonuses.flow ?? 0);
    const mixEffSkill = skills.mixing + (setupBonuses.mixing ?? 0);

    const lyricsEff = Math.min(100, components.lyricsQuality + textEffSkill * 0.1);
    const beatEff = Math.min(100, components.beatQuality + beatEffSkill * 0.1);
    const recEff = Math.min(100, components.recordingQuality + flowEffSkill * 0.11);
    const mixEff = Math.min(100, components.mixingQuality + mixEffSkill * 0.1);

    let q = (
      lyricsEff * QUALITY_WEIGHTS.lyrics +
      beatEff * QUALITY_WEIGHTS.beat +
      recEff * QUALITY_WEIGHTS.recording +
      mixEff * QUALITY_WEIGHTS.mixing
    );

    if (components.hasFeature) q += FEATURE_QUALITY_BONUS;

    // Clamp with slight randomness (±8%)
    const noise = 0.92 + Math.random() * 0.16;
    return Math.min(100, Math.max(0, Math.round(q * noise)));
  }

  /**
   * Release to streaming (Phase A: The Drop).
   * Now pre-calculates expected metrics but only gives 10% immediately.
   * The rest accrues over the 4-day post-release lifecycle.
   */
  releaseTrack(
    name: string,
    day: number,
    components: TrackComponents,
    skillLevels: { text: number; beatmaking: number; flow: number; mixing: number; promotion: number },
    popularity: number,
    stage: number,
    musicloudPro: boolean = false,
    setupBonuses: Partial<Record<SetupSkillKey, number>> = {},
    releaseContext: Partial<ReleasePerformanceContext> = {},
    bonusQuality: number = 0,
    featContext?: FeatReleaseContext,
  ): { track: ReleasedTrack; dropViews: number; reviewDueDay: number } {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const baseQuality = this.calculateQuality(components, skillLevels, setupBonuses);
    const quality = Math.min(100, baseQuality + Math.max(0, bonusQuality));

    // Calculate critic delay based on career stage
    const criticDelay = getCriticDelay(stageLevel);
    const reviewDueDay = day + criticDelay;

    // Pre-compute expected final metrics via resolveReview
    const ctx: ReviewContext = {
      day,
      stage: stageLevel,
      popularity,
      fans: Math.max(0, releaseContext.fans ?? 0),
      totalReleases: Math.max(0, releaseContext.totalReleases ?? 0),
      stress: Phaser.Math.Clamp(releaseContext.stress ?? 0, 0, 100),
      burnout: Phaser.Math.Clamp(releaseContext.burnout ?? 0, 0, 100),
      monetizationUnlocked: stageLevel >= 2,
      musicloudPro,
      skills: skillLevels,
      setupBonuses: {
        text: setupBonuses.text ?? 0,
        beatmaking: setupBonuses.beatmaking ?? 0,
        flow: setupBonuses.flow ?? 0,
        mixing: setupBonuses.mixing ?? 0,
        promotion: setupBonuses.promotion ?? 0,
        visual: setupBonuses.visual ?? 0,
        performance: setupBonuses.performance ?? 0,
      },
    };

    // Create a temporary track to compute expected result
    const tempTrack: ReleasedTrack = {
      id: `track_${Date.now()}`,
      name,
      day,
      components,
      quality,
      reviewDueDay,
      currentViews: 0,
      postReleaseDay: 0,
      postReleaseComplete: false,
      reviewPanelShown: false,
      expectedViews: 0,
      expectedFanGain: 0,
      expectedPopGain: 0,
      expectedRevenue: 0,
      accruedViews: 0,
      accruedFanGain: 0,
      accruedPopGain: 0,
      accruedRevenue: 0,
      dailyGains: [],
      pendingPayout: false,
      lifetimeRevenue: 0,
      featArtistName: featContext?.artistName,
      featSynergyPercent: featContext?.synergyPercent,
      featArtistCutPercent: featContext?.artistCutPercent,
      featPlayerRevenueShare: featContext?.playerRevenueShare,
      featDealLabels: featContext?.dealLabels?.slice(0, 4) ?? [],
    };

    // Resolve expected final result
    const expectedResult = this.resolveReview(tempTrack, ctx);

    if (featContext) {
      const reachMultiplier = Phaser.Math.Clamp(featContext.reachMultiplier, 1, 1.5);
      const fanMultiplier = Phaser.Math.Clamp(featContext.fanMultiplier, 1, 1.6);
      const popularityMultiplier = Phaser.Math.Clamp(featContext.popularityMultiplier, 1, 1.4);
      const playerShare = Phaser.Math.Clamp(featContext.playerRevenueShare, 0.35, 0.95);

      expectedResult.views = Math.max(1, Math.round(expectedResult.views * reachMultiplier));
      expectedResult.fanGain = Math.max(0, Math.round(expectedResult.fanGain * fanMultiplier));
      expectedResult.popularityGain = Math.max(0, Math.round(expectedResult.popularityGain * popularityMultiplier));
      expectedResult.revenue = Math.max(0, Math.round(expectedResult.revenue * reachMultiplier * playerShare));

      const featInsight = `Фит: синергия ${featContext.synergyPercent}% | твоя доля ${Math.round(playerShare * 100)}%.`;
      expectedResult.insights = [featInsight, ...(expectedResult.insights ?? [])].slice(0, 4);
    }

    const criticReaction = pickCriticReaction(expectedResult.grade, stageLevel);

    // Calculate the initial 10% drop
    const initialShare = POST_RELEASE_DAILY_SHARE[0]; // 0.10
    const stageMult = getPostReleaseStageMultiplier(stageLevel);
    const initialViews = Math.max(1, Math.round(expectedResult.views * initialShare * stageMult));
    const initialFanGain = Math.max(0, Math.round(expectedResult.fanGain * initialShare * stageMult));
    const initialPopGain = Math.max(0, Math.round(expectedResult.popularityGain * initialShare * stageMult));
    const initialRevenue = Math.round(expectedResult.revenue * initialShare * stageMult);

    const track: ReleasedTrack = {
      ...tempTrack,
      currentViews: initialViews,
      expectedViews: expectedResult.views,
      expectedFanGain: expectedResult.fanGain,
      expectedPopGain: expectedResult.popularityGain,
      expectedRevenue: expectedResult.revenue,
      accruedViews: initialViews,
      accruedFanGain: initialFanGain,
      accruedPopGain: initialPopGain,
      accruedRevenue: initialRevenue,
      dailyGains: [{
        views: initialViews,
        fans: initialFanGain,
        pop: initialPopGain,
        revenue: initialRevenue,
      }],
      result: expectedResult,
      criticReaction,
    };

    this.tracks.push(track);

    return { track, dropViews: initialViews, reviewDueDay };
  }

  /**
   * Advance day: process post-release lifecycle for all active tracks.
   * Gradually accrues metrics, triggers critic reviews at reviewDueDay,
   * and marks tracks complete after 4 days.
   */
  advanceDay(ctx: ReviewContext): ReviewTickResult {
    const reviewedTrackIds: string[] = [];
    let totalRevenue = 0;
    let totalFanGain = 0;
    let totalPopularityGain = 0;
    let totalMoodBoost = 0;
    const completedTrackIds: string[] = [];

    this.tracks.forEach((track) => {
      // Review can be due after post-release cycle, especially on early stages.
      // Process it first so notifications are never skipped.
      if (!track.reviewedDay && track.result && ctx.day >= track.reviewDueDay) {
        track.reviewedDay = ctx.day;
        track.reviewPanelShown = false;
        reviewedTrackIds.push(track.id);
        if (!this.reviewNotifications.includes(track.id)) {
          this.reviewNotifications.push(track.id);
        }

        const criticScore = track.result.criticScore;
        const moodBoost = getMoodBoostByCriticScore(criticScore);
        totalMoodBoost += moodBoost;
      }

      // === Fully completed tracks: passive growth only ===
      if (track.postReleaseComplete && track.result) {
        track.currentViews = this.growReviewedTrackViews(track, ctx.stage, ctx.musicloudPro);
        track.result.views = track.currentViews;
        track.result.status = getTrackStatus(track.result.grade, track.result.views, track.result.criticScore);

        if (ctx.monetizationUnlocked) {
          const perView = ctx.musicloudPro ? PASSIVE_REVENUE_PER_VIEW * 1.3 : PASSIVE_REVENUE_PER_VIEW;
          const dailyRevenue = Math.round(track.currentViews * perView);
          totalRevenue += dailyRevenue;
          track.lifetimeRevenue = (track.lifetimeRevenue ?? 0) + dailyRevenue;
        }
        return;
      }

      // === Active post-release lifecycle ===
      track.postReleaseDay++;

      // Calculate daily share of expected metrics
      const dayIndex = Math.min(track.postReleaseDay, POST_RELEASE_DAILY_SHARE.length - 1);
      const baseShare = POST_RELEASE_DAILY_SHARE[dayIndex] ?? 0.10;
      const stageMult = getPostReleaseStageMultiplier(ctx.stage);
      
      // Add variability (±15%)
      const variance = 0.85 + Math.random() * 0.30;
      const adjustedShare = baseShare * stageMult * variance;

      const dayViews = Math.max(1, Math.round(track.expectedViews * adjustedShare));
      const dayFans = Math.max(0, Math.round(track.expectedFanGain * adjustedShare));
      const dayPop = Math.max(0, Math.round(track.expectedPopGain * adjustedShare));
      const dayRevenue = Math.round(track.expectedRevenue * adjustedShare);

      // Accrue metrics
      track.accruedViews += dayViews;
      track.accruedFanGain += dayFans;
      track.accruedPopGain += dayPop;
      track.accruedRevenue += dayRevenue;
      track.currentViews = track.accruedViews;

      // Update result views for display
      if (track.result) {
        track.result.views = track.accruedViews;
        track.result.fanGain = track.accruedFanGain;
        track.result.popularityGain = track.accruedPopGain;
        track.result.status = getTrackStatus(track.result.grade, track.accruedViews, track.result.criticScore);
      }

      // Record daily gains for sparkline
      track.dailyGains.push({
        views: dayViews,
        fans: dayFans,
        pop: dayPop,
        revenue: dayRevenue,
      });

      // Apply daily fan + pop gains to player (NOT revenue — that comes at payout)
      totalFanGain += dayFans;
      totalPopularityGain += dayPop;

      // Check if lifecycle complete (4 days done)
      if (track.postReleaseDay >= POST_RELEASE_DAYS) {
        track.postReleaseComplete = true;
        track.pendingPayout = ctx.monetizationUnlocked;
        completedTrackIds.push(track.id);
        this.payoutNotifications.push(track.id);

        // If monetization not unlocked (stage 1), just finalize without payout
        if (!ctx.monetizationUnlocked) {
          track.pendingPayout = false;
          track.accruedRevenue = 0;
        }
      }
    });

    this.recomputeBestTrack();

    return {
      reviewedTrackIds,
      totalRevenue,
      totalFanGain,
      totalPopularityGain,
      totalMoodBoost,
      completedTrackIds,
    };
  }


  private resolveReview(track: ReleasedTrack, ctx: ReviewContext): TrackReleaseResult {
    const quality = track.quality;
    const critics = this.calcCriticBreakdown(track.components, quality, ctx);
    const criticScore =
      critics.rhymesImagery +
      critics.structureRhythm +
      critics.styleImplementation +
      critics.individualityCharisma +
      critics.atmosphereVibe;

    const fans = Math.max(0, ctx.fans ?? 0);
    const totalReleases = Math.max(0, ctx.totalReleases ?? 0);
    const stress = Phaser.Math.Clamp(ctx.stress ?? 0, 0, 100);
    const burnout = Phaser.Math.Clamp(ctx.burnout ?? 0, 0, 100);

    const stagePenalty = ctx.stage <= 1 ? 7 : ctx.stage === 2 ? 3 : 0;
    const releasePracticeBonus = Math.min(4, Math.log2(totalReleases + 1) * 1.1);
    const conditionPenaltyScore = Math.min(5, Math.round((stress / 40) + (burnout / 45)));
    const criticQuality = Phaser.Math.Clamp(
      Math.round((criticScore / 50) * 100 - stagePenalty + releasePracticeBonus - conditionPenaltyScore),
      0,
      100,
    );
    const grade = getGrade(criticQuality);

    const viralChanceBase = VIRAL_CHANCE[grade] ?? 0;
    const momentumMultiplier = Phaser.Math.Clamp(1 + Math.log2(totalReleases + 1) * 0.06, 1, 1.35);
    const fanBaseMultiplier = Phaser.Math.Clamp(1 + Math.log10(fans + 1) * 0.22, 1, 2.2);
    const conditionPenaltyMultiplier = Phaser.Math.Clamp(1 - (stress / 260 + burnout / 320), 0.72, 1);
    const featureSynergyMultiplier = track.components.hasFeature ? 1.08 + Math.min(0.12, ctx.stage * 0.015) : 1;

    const viralChance = Phaser.Math.Clamp(
      viralChanceBase + criticScore * 0.0016 + (momentumMultiplier - 1) * 0.08,
      0,
      0.6,
    );
    const viralHit = Math.random() < viralChance;

    const baseViews = calcBaseViews(
      quality,
      ctx.popularity,
      ctx.stage,
      ctx.skills.promotion,
      viralHit,
    );
    const promoMult = getPromoMultiplier(track.components.promoScore);
    const criticMultiplier = Phaser.Math.Clamp(0.24 + criticScore / 27, 0.35, 2.2);
    const phaseMultiplier = getPhaseMultiplier(ctx.stage);
    const adBoostMultiplier = track.adBoosted ? 1.2 : 1;
    const viralMultiplier = viralHit
      ? 1.6 + Math.max(1, Math.min(5, ctx.stage)) * 0.18 + Math.random() * 0.4
      : 1;

    let views = Math.round(
      baseViews *
      criticMultiplier *
      phaseMultiplier *
      promoMult *
      adBoostMultiplier *
      viralMultiplier *
      momentumMultiplier *
      fanBaseMultiplier *
      featureSynergyMultiplier *
      conditionPenaltyMultiplier
    );
    if (track.components.hasClip) {
      views = Math.round(views * CLIP_BONUS);
    }
    if (ctx.musicloudPro) {
      views = Math.round(views * 1.5);
    }
    views = Math.max(track.currentViews + 1, views);

    const retentionRate = Phaser.Math.Clamp(
      0.008 +
        quality / 2500 +
        criticScore / 1400 +
        (ctx.stage - 1) * 0.0035 +
        ctx.skills.flow * 0.0007 +
        (momentumMultiplier - 1) * 0.08,
      0.006,
      0.14,
    );
    const fanGain = Math.round(views * retentionRate);
    const popularityGain = Math.max(
      0,
      Math.round(criticScore / 10 + (viralHit ? 3 : 0) + ctx.stage * 0.45 + (momentumMultiplier - 1) * 7),
    );
    const revenuePerView = ctx.musicloudPro ? REVENUE_PER_VIEW * 1.3 : REVENUE_PER_VIEW;
    const revenue = ctx.monetizationUnlocked ? Math.round(views * revenuePerView) : 0;
    const status = getTrackStatus(grade, views, criticScore);
    const moodBoost = getMoodBoostByCriticScore(criticScore);
    const summary = getReleaseSummary(criticScore, status);
    const verdict = getVerdictByScore(criticScore);

    const insights: string[] = [];
    if (quality >= 78) {
      insights.push('Сильная музыкальная база подтянула оценку критиков.');
    } else if (quality < 56) {
      insights.push('Качество трека ограничило реакцию критиков.');
    }

    if (track.components.promoScore >= 70) {
      insights.push('Промо сработало заметно выше среднего.');
    } else if (track.components.promoScore < 40) {
      insights.push('Слабое промо урезало стартовый охват.');
    }

    if (track.components.hasFeature) {
      insights.push('Фит добавил синергию и расширил охват релиза.');
    }

    if (fans < 250) {
      insights.push('База фанатов пока небольшая, поэтому разгон ограничен.');
    } else if (fans > 5000) {
      insights.push('Сформированная база фанатов ускорила разгон трека.');
    }

    if (totalReleases > 0) {
      insights.push(`Стабильные релизы дали бонус инерции +${Math.round((momentumMultiplier - 1) * 100)}%.`);
    }

    if (conditionPenaltyMultiplier < 0.97) {
      insights.push(`Стресс/выгорание снизили эффективность релиза на ${Math.round((1 - conditionPenaltyMultiplier) * 100)}%.`);
    }

    if (viralHit) {
      insights.push('Сработал вирусный буст и усилил охват.');
    }

    return {
      quality,
      criticScore,
      criticBreakdown: critics,
      viralHit,
      views,
      fanGain,
      moodBoost,
      popularityGain,
      revenue,
      grade,
      status,
      summary,
      verdict,
      insights: insights.slice(0, 4),
    };
  }

  private calcCriticBreakdown(components: TrackComponents, quality: number, ctx: ReviewContext): CriticBreakdown {
    const textEff = skillEffForCritic(ctx.skills.text) + (ctx.setupBonuses.text ?? 0);
    const beatEff = skillEffForCritic(ctx.skills.beatmaking) + (ctx.setupBonuses.beatmaking ?? 0);
    const flowEff = skillEffForCritic(ctx.skills.flow) + (ctx.setupBonuses.flow ?? 0);
    const mixEff = skillEffForCritic(ctx.skills.mixing) + (ctx.setupBonuses.mixing ?? 0);
    const stageEff = Math.max(1, ctx.stage);
    const gearEff =
      (ctx.setupBonuses.text ?? 0) +
      (ctx.setupBonuses.beatmaking ?? 0) +
      (ctx.setupBonuses.flow ?? 0) +
      (ctx.setupBonuses.mixing ?? 0) +
      (ctx.setupBonuses.promotion ?? 0) +
      (ctx.setupBonuses.visual ?? 0) +
      (ctx.setupBonuses.performance ?? 0);

    const qualityPressure = Phaser.Math.Clamp((quality - 30) / 70, 0, 1);
    const beatPressure = Phaser.Math.Clamp((components.beatQuality - 35) / 65, 0, 1);
    const setupPressure = Phaser.Math.Clamp(gearEff / 30, 0, 1);

    const rhymesImagery = this.calcHarshCategory(textEff, qualityPressure, beatPressure * 0.45, setupPressure * 0.35, 0.9);
    const structureRhythm = this.calcHarshCategory(flowEff, qualityPressure * 0.9, beatPressure, setupPressure * 0.25, 0.88);
    const styleImplementation = this.calcHarshCategory((beatEff + mixEff) / 2, qualityPressure, beatPressure * 0.85, setupPressure * 0.3, 0.84);
    const individualityCharisma = this.calcHarshCategory((textEff + flowEff + stageEff) / 3, qualityPressure * 0.75, beatPressure * 0.4, setupPressure * 0.2, 0.72);
    const atmosphereVibe = this.calcHarshCategory((beatEff + mixEff) / 2, qualityPressure * 0.65, beatPressure, setupPressure * 0.4, 0.82);

    return {
      rhymesImagery,
      structureRhythm,
      styleImplementation,
      individualityCharisma,
      atmosphereVibe,
    };
  }

  private calcHarshCategory(skillEffective: number, qualityPressure: number, beatPressure: number, setupPressure: number, flavorNoise: number): number {
    const skillPressure = Phaser.Math.Clamp((skillEffective - 1) / 55, 0, 1);
    const hardFloor = 1 + Math.random() * 1.2;
    const baseGrowth =
      skillPressure * 4.8 +
      qualityPressure * 2.2 +
      beatPressure * 1.6 +
      setupPressure * 1.4;

    const eliteGate = Math.min(skillPressure, qualityPressure, Math.min(1, beatPressure + setupPressure * 0.45));
    const eliteBonus = eliteGate * 2.5;
    const noise = (Math.random() - 0.5) * flavorNoise;

    return this.toCriticCell(hardFloor + baseGrowth + eliteBonus + noise);
  }

  private toCriticCell(value: number): number {
    return Phaser.Math.Clamp(Math.round(value), 1, 10);
  }

  private growReviewedTrackViews(track: ReleasedTrack, stage: number, musicloudPro: boolean): number {
    if (!track.result) {
      return track.currentViews;
    }

    const stageLevel = Math.max(1, Math.min(5, stage));
    const stageGrowth = [0, 0.004, 0.0065, 0.0125, 0.019, 0.029][stageLevel];
    const criticGrowth = Math.max(0, track.result.criticScore - 25) * 0.00045;
    const adGrowth = track.adBoosted ? 0.003 : 0;
    const noise = 0.995 + Math.random() * 0.02;
    const growthRate = 1 + stageGrowth + criticGrowth + adGrowth;
    const next = Math.round(track.currentViews * growthRate * noise);

    // Apply diminishing returns to prevent exponential explosion
    // Cap growth at 5% per day once views exceed 1M
    const viewCap = 1000000;
    if (track.currentViews > viewCap) {
      const maxDailyGrowth = Math.round(track.currentViews * 0.05);
      const actualGrowth = next - track.currentViews;
      if (actualGrowth > maxDailyGrowth) {
        const cappedNext = track.currentViews + maxDailyGrowth;
        if (!musicloudPro) {
          return Math.max(track.currentViews + 1, cappedNext);
        }
        const growth = Math.max(1, cappedNext - track.currentViews);
        return track.currentViews + Math.round(growth * 1.5);
      }
    }

    if (!musicloudPro) {
      return Math.max(track.currentViews + 1, next);
    }

    const growth = Math.max(1, next - track.currentViews);
    return track.currentViews + Math.round(growth * 1.5);
  }

  private recomputeBestTrack() {
    const reviewedTracks = this.tracks.filter(track => !!track.result);
    if (reviewedTracks.length === 0) {
      this.bestTrackId = null;
      return;
    }

    const best = reviewedTracks.reduce((acc, track) => {
      if (!acc) return track;
      if (track.quality > acc.quality) return track;
      if (track.quality === acc.quality && (track.result?.views ?? 0) > (acc.result?.views ?? 0)) return track;
      return acc;
    }, reviewedTracks[0]);

    this.bestTrackId = best.id;
  }

  /**
   * Shoot a clip for a track.
   * @param minigameBonus  - multiplier from ClipShootingGame (1.0–1.5)
   * @param baseRoyalty    - royalty amount already computed by ClipPanel (type-mult × track royalty)
   */
  shootClip(
    trackId: string,
    type: 'home' | 'decent' | 'pro',
    popularity: number,
    visualSkill: number,
    minigameBonus: number = 1.0,
    baseRoyalty: number = 0
  ): { success: boolean; viewsGained: number; fansGained: number; royaltyGained: number; message: string } {
    const track = this.tracks.find(t => t.id === trackId);
    if (!track) return { success: false, viewsGained: 0, fansGained: 0, royaltyGained: 0, message: I18n.t('Трек не найден.') };
    if (track.hasShotClip) return { success: false, viewsGained: 0, fansGained: 0, royaltyGained: 0, message: I18n.t('На этот трек уже снят клип.') };
    if (!track.result) return { success: false, viewsGained: 0, fansGained: 0, royaltyGained: 0, message: I18n.t('Сначала дождись оценки критиков.') };

    track.hasShotClip = true;

    // View multiplier (cosmetic — for track history display)
    let viewMultiplier = 1;
    let viralChance    = 0;

    if (type === 'home') {
      viewMultiplier = 1.2 + visualSkill * 0.05;
      viralChance    = 0.05;
    } else if (type === 'decent') {
      viewMultiplier = 1.5 + visualSkill * 0.1;
      viralChance    = 0.15;
    } else {
      viewMultiplier = 2.0 + visualSkill * 0.15;
      viralChance    = 0.30;
    }

    if (popularity > 50) viralChance += 0.05;

    const isViral = Math.random() < viralChance;
    if (isViral) viewMultiplier *= 1.5;

    const safebonus = Math.max(1.0, Math.min(2.0, minigameBonus));
    viewMultiplier *= safebonus;

    const baseViews  = track.result.views;
    const newViews   = Math.round(baseViews * viewMultiplier);
    const viewsGained = newViews - baseViews;

    const retentionRate = 0.05 + (track.quality / 100) * 0.1;
    const fansGained    = Math.round(viewsGained * retentionRate);

    track.result.views   = newViews;
    track.currentViews   = newViews;
    track.result.fanGain += fansGained;
    track.result.status  = getTrackStatus(track.result.grade, track.result.views, track.result.criticScore);

    // Royalty payout — caller passes the computed base, we apply minigameBonus
    const royaltyGained = Math.round(baseRoyalty * safebonus);
    track.lifetimeRevenue = (track.lifetimeRevenue ?? 0) + royaltyGained;

    let message = isViral
      ? `🔥 Клип ЗАЛЕТЕЛ в тренды! Просмотры взлетели!`
      : `Клип снят! Просмотры выросли на ${viewsGained}.`;

    return { success: true, viewsGained, fansGained, royaltyGained, message };
  }
}

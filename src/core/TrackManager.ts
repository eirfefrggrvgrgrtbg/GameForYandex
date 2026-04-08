/**
 * TrackManager.ts — Manages all released tracks, best track, and stat accumulation.
 */
import Phaser from 'phaser';
import {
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
  GRADE_SUMMARIES,
} from '../data/TrackConfig';
import type { SetupSkillKey } from '../data/EquipmentConfig';
export type { TrackReleaseResult } from '../data/TrackConfig';

export interface ReleasedTrack {
  id: string;
  name: string;
  day: number;
  components: TrackComponents;
  quality: number;
  reviewDueDay: number;
  currentViews: number;
  reviewedDay?: number;
  result?: TrackReleaseResult;
  lifetimeRevenue?: number;
  adBoosted?: boolean;
  hasShotClip?: boolean;
}

export interface ReviewContext {
  day: number;
  stage: number;
  popularity: number;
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
}

const TRACK_NAMES_A = ['Тёмный', 'Ночной', 'Уличный', 'Холодный', 'Горящий', 'Свежий', 'Сильный', 'Чёрный', 'Красный', 'Золотой'];
const TRACK_NAMES_B = ['поток', 'прайм', 'путь', 'дым', 'огонь', 'блок', 'дрейф', 'ребро', 'знак', 'смысл'];
const PASSIVE_REVENUE_PER_VIEW = 0.00009;

const CAREER_PHASE_VIEW_MULTIPLIER: Record<number, number> = {
  1: 1,
  2: 4.4,
  3: 40,
  4: 300,
  5: 2050,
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
  }

  load(data: { tracks: ReleasedTrack[]; bestId: string | null; reviewNotifications?: string[] }) {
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
        reviewedDay: hasResult ? (track.reviewedDay ?? reviewDueDay) : track.reviewedDay,
      };
    });

    this.bestTrackId = data.bestId || null;
    this.reviewNotifications = data.reviewNotifications || [];
    this.recomputeBestTrack();
  }

  save() {
    return {
      tracks: this.tracks,
      bestId: this.bestTrackId,
      reviewNotifications: this.reviewNotifications,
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

  applyReleaseAdBoost(trackId: string): { ok: boolean; message: string; addedViews: number } {
    const track = this.getTrackById(trackId);
    if (!track || !track.result) {
      return { ok: false, message: 'Трек ещё не прошёл ревью.', addedViews: 0 };
    }
    if (track.adBoosted) {
      return { ok: false, message: 'Рекламный буст уже применён к этому треку.', addedViews: 0 };
    }

    const previousViews = track.currentViews;
    const boostedViews = Math.max(previousViews + 1, Math.round(previousViews * 1.2));
    const addedViews = boostedViews - previousViews;

    track.adBoosted = true;
    track.currentViews = boostedViews;
    track.result.views = boostedViews;
    track.result.status = getTrackStatus(track.result.grade, track.result.views);

    return {
      ok: true,
      message: `Рекламный буст дал +${addedViews} просмотров и закрепил +20% для этого трека.`,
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
        track.result.status = getTrackStatus(track.result.grade, track.result.views);
      }

      boostedTracks += 1;
      totalAddedViews += added;
    });

    return { boostedTracks, totalAddedViews };
  }

  getRoyaltyManagerPayout(): { amount: number; trackName: string | null } {
    const bestTrack = this.getBestTrack();
    if (!bestTrack) {
      return { amount: 0, trackName: null };
    }

    const totalRevenue = bestTrack.lifetimeRevenue ?? bestTrack.result?.revenue ?? 0;
    const amount = Math.max(0, Math.floor(totalRevenue * 0.1));
    return { amount, trackName: bestTrack.name };
  }

  consumeNextReviewNotification(): ReleasedTrack | null {
    while (this.reviewNotifications.length > 0) {
      const trackId = this.reviewNotifications.shift()!;
      const track = this.getTrackById(trackId);
      if (track && track.result) {
        return track;
      }
    }
    return null;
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

    const lyricsEff = Math.min(100, components.lyricsQuality + textEffSkill * 0.5);
    const beatEff = Math.min(100, components.beatQuality + beatEffSkill * 0.5);
    const recEff = Math.min(100, components.recordingQuality + flowEffSkill * 0.55);
    const mixEff = Math.min(100, components.mixingQuality + mixEffSkill * 0.5);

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
   * The final result is delayed and resolved in advanceDay().
   */
  releaseTrack(
    name: string,
    day: number,
    components: TrackComponents,
    skillLevels: { text: number; beatmaking: number; flow: number; mixing: number; promotion: number },
    popularity: number,
    stage: number,
    musicloudPro: boolean = false,
    setupBonuses: Partial<Record<SetupSkillKey, number>> = {}
  ): { track: ReleasedTrack; dropViews: number; reviewDueDay: number } {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const quality = this.calculateQuality(components, skillLevels, setupBonuses);
    let dropViews = this.calcDropBaselineViews(quality, popularity, stageLevel);
    if (musicloudPro) {
      dropViews = Math.max(dropViews + 1, Math.round(dropViews * 1.5));
    }
    const reviewDueDay = day + Phaser.Math.Between(1, 2);

    const track: ReleasedTrack = {
      id: `track_${Date.now()}`,
      name,
      day,
      components,
      quality,
      reviewDueDay,
      currentViews: dropViews,
      lifetimeRevenue: 0,
    };

    this.tracks.push(track);

    return { track, dropViews, reviewDueDay };
  }

  finalizeTrackReviewNow(trackId: string, ctx: ReviewContext): ReleasedTrack | null {
    const track = this.getTrackById(trackId);
    if (!track) {
      return null;
    }

    if (!track.result) {
      const result = this.resolveReview(track, ctx);
      track.result = result;
      track.reviewedDay = ctx.day;
      track.reviewDueDay = ctx.day;
      track.currentViews = result.views;
    }

    // Immediate flow does not need delayed Hub notifications.
    this.reviewNotifications = this.reviewNotifications.filter((id) => id !== track.id);
    this.recomputeBestTrack();
    return track;
  }

  advanceDay(ctx: ReviewContext): ReviewTickResult {
    const reviewedTrackIds: string[] = [];
    let totalRevenue = 0;
    let totalFanGain = 0;
    let totalPopularityGain = 0;
    let totalMoodBoost = 0;

    this.tracks.forEach((track) => {
      if (track.result) {
        track.currentViews = this.growReviewedTrackViews(track, ctx.stage, ctx.musicloudPro);
        track.result.views = track.currentViews;
        track.result.status = getTrackStatus(track.result.grade, track.result.views);

        if (ctx.monetizationUnlocked) {
          const perView = ctx.musicloudPro ? PASSIVE_REVENUE_PER_VIEW * 1.3 : PASSIVE_REVENUE_PER_VIEW;
          const dailyRevenue = Math.round(track.currentViews * perView);
          totalRevenue += dailyRevenue;
          track.lifetimeRevenue = (track.lifetimeRevenue ?? 0) + dailyRevenue;
        }
        return;
      }

      if (ctx.day < track.reviewDueDay) {
        track.currentViews += this.calcDailyDripViews(track.quality, ctx.stage, ctx.musicloudPro);
        return;
      }

      const result = this.resolveReview(track, ctx);
      track.result = result;
      track.reviewedDay = ctx.day;
      track.currentViews = result.views;

      reviewedTrackIds.push(track.id);
      this.reviewNotifications.push(track.id);

      totalRevenue += result.revenue;
      track.lifetimeRevenue = (track.lifetimeRevenue ?? 0) + result.revenue;
      totalFanGain += result.fanGain;
      totalPopularityGain += result.popularityGain;
      totalMoodBoost += result.moodBoost;
    });

    this.recomputeBestTrack();

    return {
      reviewedTrackIds,
      totalRevenue,
      totalFanGain,
      totalPopularityGain,
      totalMoodBoost,
    };
  }

  private calcDropBaselineViews(quality: number, popularity: number, stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const stageWeight = [0, 1.0, 1.45, 4.5, 23.0, 102.0][stageLevel];
    const rough = 8 + quality * 0.25 + popularity * 0.18;
    const noisy = rough * (0.82 + Math.random() * 0.38);
    return Math.max(5, Math.round(noisy * stageWeight));
  }

  private calcDailyDripViews(quality: number, stage: number, musicloudPro: boolean): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const stageWeight = [0, 1.0, 1.35, 2.45, 6.8, 18.5][stageLevel];
    const rough = 2 + quality * 0.08;
    let views = Math.max(2, Math.round(rough * stageWeight * (0.85 + Math.random() * 0.5)));
    if (musicloudPro) {
      views = Math.max(1, Math.round(views * 1.5));
    }
    return views;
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

    const criticQuality = Math.round((criticScore / 50) * 100);
    const grade = getGrade(criticQuality);

    const viralChanceBase = VIRAL_CHANCE[grade] ?? 0;
    const viralChance = Phaser.Math.Clamp(viralChanceBase + criticScore * 0.003, 0, 0.95);
    const viralHit = Math.random() < viralChance;

    const baseViews = calcBaseViews(
      quality,
      ctx.popularity,
      ctx.stage,
      ctx.skills.promotion,
      viralHit,
    );
    const promoMult = getPromoMultiplier(track.components.promoScore);
    const criticMultiplier = Phaser.Math.Clamp(0.25 + criticScore / 22, 0.35, 2.6);
    const phaseMultiplier = getPhaseMultiplier(ctx.stage);
    const adBoostMultiplier = track.adBoosted ? 1.2 : 1;
    const viralMultiplier = viralHit
      ? 1.6 + Math.max(1, Math.min(5, ctx.stage)) * 0.18 + Math.random() * 0.4
      : 1;

    let views = Math.round(
      baseViews * criticMultiplier * phaseMultiplier * promoMult * adBoostMultiplier * viralMultiplier
    );
    if (track.components.hasClip) {
      views = Math.round(views * CLIP_BONUS);
    }
    if (ctx.musicloudPro) {
      views = Math.round(views * 1.5);
    }
    views = Math.max(track.currentViews + 1, views);

    const retentionRate = Phaser.Math.Clamp(
      0.012 + quality / 2200 + criticScore / 900 + (ctx.stage - 1) * 0.01 + ctx.skills.flow * 0.0015,
      0.01,
      0.24,
    );
    const fanGain = Math.round(views * retentionRate);
    const popularityGain = Math.max(0, Math.round(criticScore / 8 + (viralHit ? 4 : 0) + ctx.stage * 0.6));
    const revenuePerView = ctx.musicloudPro ? REVENUE_PER_VIEW * 1.3 : REVENUE_PER_VIEW;
    const revenue = ctx.monetizationUnlocked ? Math.round(views * revenuePerView) : 0;
    const status = getTrackStatus(grade, views);

    const moodBoost = criticScore >= 42 ? 16 : criticScore >= 35 ? 10 : criticScore >= 27 ? 5 : -4;

    const summaries = GRADE_SUMMARIES[grade];
    const summary = summaries[Math.floor(Math.random() * summaries.length)];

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
    };
  }

  private calcCriticBreakdown(components: TrackComponents, quality: number, ctx: ReviewContext): CriticBreakdown {
    const textEff = ctx.skills.text + (ctx.setupBonuses.text ?? 0);
    const beatEff = ctx.skills.beatmaking + (ctx.setupBonuses.beatmaking ?? 0);
    const flowEff = ctx.skills.flow + (ctx.setupBonuses.flow ?? 0);
    const mixEff = ctx.skills.mixing + (ctx.setupBonuses.mixing ?? 0);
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
    const skillPressure = Phaser.Math.Clamp((skillEffective - 1) / 11, 0, 1);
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
   * Shoot a clip for a track
   */
  shootClip(
    trackId: string,
    type: 'home' | 'decent' | 'pro',
    popularity: number,
    visualSkill: number
  ): { success: boolean; viewsGained: number; fansGained: number; message: string } {
    const track = this.tracks.find(t => t.id === trackId);
    if (!track) return { success: false, viewsGained: 0, fansGained: 0, message: 'Трек не найден.' };
    if (track.hasShotClip) return { success: false, viewsGained: 0, fansGained: 0, message: 'На этот трек уже снят клип.' };
    if (!track.result) return { success: false, viewsGained: 0, fansGained: 0, message: 'Сначала дождись оценки критиков.' };

    track.hasShotClip = true;

    // Calculate effect based on clip type and visual skill
    let viewMultiplier = 1;
    let viralChance = 0;
    
    if (type === 'home') {
      viewMultiplier = 1.2 + (visualSkill * 0.05);
      viralChance = 0.05;
    } else if (type === 'decent') {
      viewMultiplier = 1.5 + (visualSkill * 0.1);
      viralChance = 0.15;
    } else { // pro
      viewMultiplier = 2.0 + (visualSkill * 0.15);
      viralChance = 0.30;
    }

    if (popularity > 50) viralChance += 0.05;

    const isViral = Math.random() < viralChance;
    if (isViral) viewMultiplier *= 1.5;


    // Apply retroactively (simulate jump in views)
    const baseViews = track.result.views;
    const newViews = Math.round(baseViews * viewMultiplier);
    const viewsGained = newViews - baseViews;
    
    // Fans gained
    const retentionRate = 0.05 + (track.quality / 100) * 0.1;
    const fansGained = Math.round(viewsGained * retentionRate);

    // Update track history
    track.result.views = newViews;
    track.currentViews = newViews;
    track.result.fanGain += fansGained; // Or just add to totals later
    track.result.status = getTrackStatus(track.result.grade, track.result.views);

    let message = `Клип снят! Просмотры выросли на ${viewsGained}.`;
    if (isViral) message = `🔥 Клип ЗАЛЕТЕЛ в тренды! Огромный приток просмотров (+${viewsGained})!`;

    return {
      success: true,
      viewsGained,
      fansGained,
      message
    };
  }
}

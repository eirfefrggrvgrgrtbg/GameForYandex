/**
 * TrackManager.ts — Manages all released tracks, best track, and stat accumulation.
 */
import {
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
  GRADE_SUMMARIES,
} from '../data/TrackConfig';
export type { TrackReleaseResult } from '../data/TrackConfig';

export interface ReleasedTrack {
  id: string;
  name: string;
  day: number;
  components: TrackComponents;
  quality: number;
  result: TrackReleaseResult;
}

const TRACK_NAMES_A = ['Тёмный', 'Ночной', 'Уличный', 'Холодный', 'Горящий', 'Свежий', 'Сильный', 'Чёрный', 'Красный', 'Золотой'];
const TRACK_NAMES_B = ['поток', 'прайм', 'путь', 'дым', 'огонь', 'блок', 'дрейф', 'ребро', 'знак', 'смысл'];

export class TrackManager {
  private static instance: TrackManager;
  private tracks: ReleasedTrack[] = [];
  private bestTrackId: string | null = null;

  static getInstance(): TrackManager {
    if (!TrackManager.instance) {
      TrackManager.instance = new TrackManager();
    }
    return TrackManager.instance;
  }

  reset() {
    this.tracks = [];
    this.bestTrackId = null;
  }

  load(data: { tracks: ReleasedTrack[]; bestId: string | null }) {
    this.tracks = data.tracks || [];
    this.bestTrackId = data.bestId || null;
  }

  save() {
    return { tracks: this.tracks, bestId: this.bestTrackId };
  }

  getAllTracks(): ReleasedTrack[] {
    return this.tracks;
  }

  getBestTrack(): ReleasedTrack | null {
    if (!this.bestTrackId) return null;
    return this.tracks.find(t => t.id === this.bestTrackId) || null;
  }

  generateTrackName(): string {
    const a = TRACK_NAMES_A[Math.floor(Math.random() * TRACK_NAMES_A.length)];
    const b = TRACK_NAMES_B[Math.floor(Math.random() * TRACK_NAMES_B.length)];
    return `${a} ${b}`;
  }

  /**
   * Calculate quality from components and player's skill levels.
   */
  calculateQuality(components: TrackComponents, skills: { text: number; beatmaking: number; mixing: number }): number {
    const lyricsEff = Math.min(100, components.lyricsQuality + skills.text * 0.5);
    const beatEff = Math.min(100, components.beatQuality + skills.beatmaking * 0.5);
    const recEff = components.recordingQuality;
    const mixEff = Math.min(100, components.mixingQuality + skills.mixing * 0.5);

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
   * Simulate a release! Returns the full result and stores the track.
   */
  releaseTrack(
    name: string,
    day: number,
    components: TrackComponents,
    skillLevels: { text: number; beatmaking: number; mixing: number },
    popularity: number
  ): { track: ReleasedTrack; result: TrackReleaseResult } {
    const quality = this.calculateQuality(components, skillLevels);
    const grade = getGrade(quality);

    // Viral check
    const viralChance = VIRAL_CHANCE[grade] ?? 0;
    const viralHit = Math.random() < viralChance;

    // Views
    let views = calcBaseViews(quality, popularity, viralHit);
    const promoMult = getPromoMultiplier(components.promoScore);
    views = Math.round(views * promoMult);
    if (components.hasClip) views = Math.round(views * CLIP_BONUS);

    // Fan gain (5–15% of views become fans based on quality)
    const retentionRate = 0.04 + (quality / 100) * 0.12;
    const fanGain = Math.round(views * retentionRate);

    // Popularity
    const popularityGain = Math.round(quality * 0.15 + (viralHit ? 15 : 0) + components.promoScore * 0.1);

    // Revenue
    const revenue = Math.round(views * REVENUE_PER_VIEW);

    // Mood boost — excitement of release
    const moodBoost = grade === 'S' ? 20 : grade === 'A' ? 12 : grade === 'B' ? 6 : grade === 'C' ? 2 : -5;

    // Summary text
    const summaries = GRADE_SUMMARIES[grade];
    const summary = summaries[Math.floor(Math.random() * summaries.length)];

    const result: TrackReleaseResult = {
      quality, viralHit, views, fanGain, moodBoost, popularityGain, revenue, grade, summary
    };

    const track: ReleasedTrack = {
      id: `track_${Date.now()}`,
      name,
      day,
      components,
      quality,
      result,
    };

    this.tracks.push(track);

    if (!this.bestTrackId || quality > (this.getBestTrack()?.quality ?? 0)) {
      this.bestTrackId = track.id;
    }

    return { track, result };
  }
}

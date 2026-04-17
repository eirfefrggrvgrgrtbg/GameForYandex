import { YandexAds } from './YandexAds';
import { I18n } from '../i18n/I18n';

export type CareerLeaderboardName = 'career_score' | 'career_time';

export interface LeaderboardEntry {
  rank: number | null;
  score: number;
  formattedScore: string;
  playerName: string;
  uniqueId: string;
  isPlayer: boolean;
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  playerEntry: LeaderboardEntry | null;
  status: 'ok' | 'unavailable' | 'unauthorized' | 'error';
  message: string;
}

export interface SubmissionResult {
  authorized: boolean;
  submittedScore: boolean;
  submittedTime: boolean;
  message: string;
}

type YandexPlayerInfo = {
  player: any | null;
  authorized: boolean;
};

export class YandexLeaderboards {
  private static submittedResultBoards = new Set<string>();

  static async submitCareerResults(
    resultId: string,
    careerScore: number,
    careerTimeMs: number,
  ): Promise<SubmissionResult> {
    const ysdk = this.getSdk();
    if (!ysdk?.leaderboards) {
      return {
        authorized: false,
        submittedScore: false,
        submittedTime: false,
        message: I18n.t('Лидерборды недоступны в этой среде.'),
      };
    }

    const playerInfo = await this.getPlayerInfo();
    if (!playerInfo.authorized) {
      return {
        authorized: false,
        submittedScore: false,
        submittedTime: false,
        message: I18n.t('Войдите в аккаунт Яндекса, чтобы сохранить результат.'),
      };
    }

    const scoreKey = `${resultId}:career_score`;
    const timeKey = `${resultId}:career_time`;
    let submittedScore = false;
    let submittedTime = false;
    const canSetScore = await this.isAvailable('leaderboards.setScore');

    if (!this.submittedResultBoards.has(scoreKey) && canSetScore) {
      try {
        await ysdk.leaderboards.setScore('career_score', Math.max(0, Math.floor(careerScore)));
        this.submittedResultBoards.add(scoreKey);
        submittedScore = true;
      } catch (error) {
        console.warn('[YandexLeaderboards] career_score submit failed', error);
      }
    }

    if (!this.submittedResultBoards.has(timeKey) && canSetScore) {
      await this.delay(1100);
      try {
        await ysdk.leaderboards.setScore('career_time', Math.max(0, Math.floor(careerTimeMs)));
        this.submittedResultBoards.add(timeKey);
        submittedTime = true;
      } catch (error) {
        console.warn('[YandexLeaderboards] career_time submit failed', error);
      }
    }

    return {
      authorized: true,
      submittedScore,
      submittedTime,
      message: submittedScore || submittedTime
        ? I18n.t('Результат отправлен в таблицы лидеров.')
        : I18n.t('Результат уже отправлялся для этого финала.'),
    };
  }

  static async loadLeaderboard(
    leaderboardName: CareerLeaderboardName,
    limit: number,
  ): Promise<LeaderboardResult> {
    const ysdk = this.getSdk();
    if (!ysdk?.leaderboards || !(await this.isAvailable('leaderboards.getEntries'))) {
      return {
        entries: [],
        playerEntry: null,
        status: 'unavailable',
        message: I18n.t('Таблица лидеров недоступна.'),
      };
    }

    const playerInfo = await this.getPlayerInfo();
    let playerEntry: LeaderboardEntry | null = null;

    try {
      const options: {
        quantityTop: number;
        includeUser?: boolean;
        quantityAround?: number;
      } = {
        quantityTop: Math.max(1, Math.floor(limit)),
      };

      if (playerInfo.authorized) {
        options.includeUser = true;
        options.quantityAround = 3;
      }

      const result = await ysdk.leaderboards.getEntries(leaderboardName, options);

      const entries = this.mapEntries(result?.entries || []);

      if (playerInfo.authorized && await this.isAvailable('leaderboards.getPlayerEntry')) {
        playerEntry = await this.loadPlayerEntry(leaderboardName);
        if (playerEntry) {
          const currentPlayerEntry = playerEntry;
          entries.forEach((entry) => {
            entry.isPlayer = this.isSameEntry(entry, currentPlayerEntry);
          });
        }
      }

      return {
        entries,
        playerEntry,
        status: playerInfo.authorized ? 'ok' : 'unauthorized',
        message: playerInfo.authorized
          ? I18n.t('Таблица лидеров обновлена.')
          : I18n.t('Войдите в аккаунт Яндекса, чтобы сохранить свой результат.'),
      };
    } catch (error: any) {
      console.warn(`[YandexLeaderboards] ${leaderboardName} load failed`, error);
      const isMissingLeaderboard = error?.status === 404 || error?.code === 404;
      return {
        entries: [],
        playerEntry: null,
        status: 'error',
        message: isMissingLeaderboard
          ? I18n.t('Эта таблица лидеров еще не создана в консоли Яндекс Игр.')
          : I18n.t('Не удалось загрузить таблицу лидеров. Попробуйте позже.'),
      };
    }
  }

  static async openAuthDialog(): Promise<boolean> {
    const ysdk = this.getSdk();
    try {
      const player = await ysdk?.getPlayer?.({ scopes: false });
      if (player?.authorize) {
        await player.authorize();
        return true;
      }

      if (ysdk?.auth?.openAuthDialog) {
        await ysdk.auth.openAuthDialog();
        return true;
      }
    } catch (error) {
      console.warn('[YandexLeaderboards] auth dialog failed', error);
    }

    return false;
  }

  private static getSdk(): any {
    return YandexAds.ysdkInstance;
  }

  private static async isAvailable(methodName: string): Promise<boolean> {
    const ysdk = this.getSdk();
    if (!ysdk) return false;
    if (typeof ysdk.isAvailableMethod !== 'function') return true;

    try {
      return Boolean(await ysdk.isAvailableMethod(methodName));
    } catch (error) {
      console.warn(`[YandexLeaderboards] isAvailableMethod(${methodName}) failed`, error);
      return false;
    }
  }

  private static async getPlayerInfo(): Promise<YandexPlayerInfo> {
    const ysdk = this.getSdk();
    if (!ysdk?.getPlayer) {
      return { player: null, authorized: false };
    }

    try {
      const player = await ysdk.getPlayer({ scopes: false });
      const mode = typeof player?.getMode === 'function' ? player.getMode() : '';
      const authorizedByMethod = typeof player?.isAuthorized === 'function'
        ? Boolean(player.isAuthorized())
        : true;

      return {
        player,
        authorized: mode !== 'lite' && authorizedByMethod,
      };
    } catch (error) {
      console.warn('[YandexLeaderboards] getPlayer failed', error);
      return { player: null, authorized: false };
    }
  }

  private static async loadPlayerEntry(
    leaderboardName: CareerLeaderboardName,
  ): Promise<LeaderboardEntry | null> {
    const ysdk = this.getSdk();
    try {
      const entry = await ysdk.leaderboards.getPlayerEntry(leaderboardName);
      return this.mapEntry(entry, true);
    } catch (error: any) {
      const isNoEntry = error?.status === 404 || error?.code === 404;
      if (!isNoEntry) {
        console.warn(`[YandexLeaderboards] ${leaderboardName} player entry failed`, error);
      }
      return null;
    }
  }

  private static mapEntries(entries: any[]): LeaderboardEntry[] {
    return entries.map((entry) => this.mapEntry(entry, false));
  }

  private static mapEntry(entry: any, isPlayer: boolean): LeaderboardEntry {
    const player = entry?.player || {};
    const rank = Number.isFinite(entry?.rank) ? Number(entry.rank) : null;
    const rawScore = Number(entry?.score ?? 0);
    const name =
      player.publicName ||
      player.name ||
      player.uniqueID ||
      I18n.t('Игрок');

    return {
      rank,
      score: Number.isFinite(rawScore) ? rawScore : 0,
      formattedScore: String(entry?.formattedScore || ''),
      playerName: String(name),
      uniqueId: String(player.uniqueID || ''),
      isPlayer,
    };
  }

  private static isSameEntry(a: LeaderboardEntry, b: LeaderboardEntry): boolean {
    if (a.uniqueId && b.uniqueId) {
      return a.uniqueId === b.uniqueId;
    }
    if (a.rank !== null && b.rank !== null) {
      return a.rank === b.rank;
    }
    return false;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  }
}

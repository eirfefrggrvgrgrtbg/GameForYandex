import Phaser from 'phaser';
import { game as globalGame } from '../main';

let ysdk: any = null;

export class YandexAds {
  private static skillUpgradeCount = 0;
  private static pausedScenes: Phaser.Scene[] = [];
  private static wasMuted = false;

  static async initAds() {
    const isStandaloneLocal =
      typeof window !== 'undefined' &&
      window.self === window.top &&
      ['localhost', '127.0.0.1'].includes(window.location.hostname);

    if (isStandaloneLocal) {
      console.warn('[YandexAds] Local standalone mode: Yandex SDK calls are disabled.');
      return;
    }

    if (typeof (window as any).YaGames !== 'undefined') {
      try {
        ysdk = await (window as any).YaGames.init();
        console.log('[YandexAds] YA Games SDK initialized');
      } catch (e) {
        console.error('[YandexAds] Failed to init Yandex SDK', e);
      }
    } else {
      console.warn('[YandexAds] YaGames is undefined.');
    }
  }

  static showInterstitial(onClosed: () => void) {
    if (!ysdk || !globalGame) {
      onClosed();
      return;
    }

    ysdk.adv.showFullscreenAdv({
      callbacks: {
        onOpen: () => {
          console.log('[YandexAds] Interstitial Open');
          this.pauseGameForAd(globalGame);
        },
        onClose: (wasShown: boolean) => {
          console.log('[YandexAds] Interstitial Closed, wasShown:', wasShown);
          this.resumeGameAfterAd(globalGame);
          onClosed();
        },
        onError: (error: any) => {
          console.error('[YandexAds] Interstitial Error:', error);
          this.resumeGameAfterAd(globalGame);
          onClosed();
        }
      }
    });
  }

  static checkSkillUpgradeAd(onClosed: () => void) {
    this.skillUpgradeCount++;
    console.log(`[YandexAds] Skill Upgrade ${this.skillUpgradeCount}. Checking ad...`);
    
    // Every second upgrade
    if (this.skillUpgradeCount % 2 === 0) {
      this.showInterstitial(onClosed);
    } else {
      onClosed();
    }
  }

  static showRewarded(onRewarded: () => void, onClosed: () => void, onError?: (error: any) => void) {
    if (!ysdk || !globalGame) {
      const error = new Error('Yandex Games SDK is not available for rewarded video.');
      console.warn('[YandexAds] Rewarded unavailable:', error.message);
      onError?.(error);
      onClosed();
      return;
    }

    let rewarded = false;

    ysdk.adv.showRewardedVideo({
      callbacks: {
        onOpen: () => {
          console.log('[YandexAds] Rewarded Open');
          this.pauseGameForAd(globalGame);
        },
        onRewarded: () => {
          console.log('[YandexAds] Rewarded Granted');
          if (!rewarded) {
            rewarded = true;
            onRewarded();
          }
        },
        onClose: () => {
          console.log('[YandexAds] Rewarded Closed, rewarded:', rewarded);
          this.resumeGameAfterAd(globalGame);
          onClosed();
        },
        onError: (e: any) => {
          console.error('[YandexAds] Rewarded Error:', e);
          this.resumeGameAfterAd(globalGame);
          onError?.(e);
          onClosed();
        }
      }
    });
  }

  private static pauseGameForAd(game: Phaser.Game) {
    this.pausedScenes = [];
    this.wasMuted = game.sound.mute;
    game.sound.mute = true;

    // Iterate all active scenes and pause them
    game.scene.scenes.forEach(scene => {
      if (scene.scene.isActive()) {
        scene.scene.pause();
        this.pausedScenes.push(scene);
      }
    });
  }

  private static resumeGameAfterAd(game: Phaser.Game) {
    game.sound.mute = this.wasMuted;
    
    // Resume only scenes we paused
    this.pausedScenes.forEach(scene => {
      scene.scene.resume();
    });
    this.pausedScenes = [];
  }

  public static notifyGameReady() {
    if (ysdk && ysdk.features && ysdk.features.LoadingAPI && ysdk.features.LoadingAPI.ready) {
      try {
        ysdk.features.LoadingAPI.ready();
        console.log('[YandexAds] LoadingAPI.ready() successfully called');
      } catch (e) {
        console.error('[YandexAds] Error calling LoadingAPI.ready()', e);
      }
    }
  }

  public static get ysdkInstance() {
    return ysdk;
  }
}

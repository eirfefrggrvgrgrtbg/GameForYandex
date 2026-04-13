import { YandexAds } from './YandexAds';

export class SaveLoadService {
  private static memoryCache: { [key: string]: any } = {};
  public static useYandex = false;
  private static ysdkPlayer: any = null;

  static async initYandex() {
    const ysdk = YandexAds.ysdkInstance;
    if (ysdk) {
      try {
        console.log('[SaveLoadService] Requesting player object...');
        this.ysdkPlayer = await ysdk.getPlayer({ scopes: false });
        console.log('[SaveLoadService] Player object received. Loading data...');
        const data = await this.ysdkPlayer.getData();
        this.memoryCache = data || {};
        this.useYandex = true;
        console.log('[SaveLoadService] Data loaded from Yandex Cloud.');
      } catch (e) {
        console.error('[SaveLoadService] Failed to init Yandex Player or load data:', e);
      }
    } else {
      console.log('[SaveLoadService] Yandex SDK not available for saves.');
    }
  }

  /**
   * Save data to local storage and sync to cloud if available.
   */
  static save(key: string, data: any): void {
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(`musicloud_${key}`, serialized);
    } catch (e) {
      console.warn('Failed to save data locally:', e);
    }

    if (this.useYandex && this.ysdkPlayer) {
      this.memoryCache[`musicloud_${key}`] = data;
      this.ysdkPlayer.setData(this.memoryCache).catch((err: any) => {
        console.warn('Failed to sync data to Yandex Cloud:', err);
      });
    }
  }

  /**
   * Load data synchronously from local storage or cloud memory cache.
   */
  static load(key: string): any {
    if (this.useYandex && this.memoryCache[`musicloud_${key}`] !== undefined) {
      return this.memoryCache[`musicloud_${key}`];
    }
    
    // Fallback to local storage
    try {
      const serialized = typeof localStorage !== 'undefined' ? localStorage.getItem(`musicloud_${key}`) : null;
      if (serialized) {
        return JSON.parse(serialized);
      }
    } catch (e) {
      console.warn('Failed to load data:', e);
    }
    return null;
  }
}

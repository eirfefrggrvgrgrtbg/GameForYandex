export class SaveLoadService {
  /**
   * Save data to local storage. 
   * This abstraction makes it easy to switch to Yandex Games SDK Player Object later.
   */
  static save(key: string, data: any): void {
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(`musicloud_${key}`, serialized);
    } catch (e) {
      console.warn('Failed to save data:', e);
    }
  }

  /**
   * Load data from local storage.
   */
  static load(key: string): any {
    try {
      const serialized = localStorage.getItem(`musicloud_${key}`);
      if (serialized) {
        return JSON.parse(serialized);
      }
    } catch (e) {
      console.warn('Failed to load data:', e);
    }
    return null;
  }
}

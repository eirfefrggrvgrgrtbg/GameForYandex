import Phaser from 'phaser';
import { GameConfig } from './game';
import { GameStateManager } from './core/GameStateManager';
import { YandexAds } from './core/YandexAds';
import { SaveLoadService } from './core/SaveLoadService';
import { YandexPayments } from './core/YandexPayments';
import { I18n } from './i18n/I18n';
import { installPhaserI18n } from './i18n/PhaserI18nBridge';

// Initialize the game
export let game: Phaser.Game;

window.addEventListener('load', async () => {
  I18n.init();
  installPhaserI18n();

  // Init Ads before the game starts (non-blocking for game logic though)
  await YandexAds.initAds();
  I18n.syncPlatformLocale(YandexAds.ysdkInstance?.environment?.i18n?.lang);
  
  // Init Cloud Saves
  await SaveLoadService.initYandex();
  
  // Initialize state singleton
  GameStateManager.getInstance().init();

  // Init real Yandex Games payments and restore already owned non-consumable premium items.
  await YandexPayments.init();
  await YandexPayments.restorePurchases();
  
  // Start Phaser game
  game = new Phaser.Game(GameConfig);
});

document.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('selectstart', (event) => {
  const target = event.target as HTMLElement | null;
  if (target?.tagName !== 'INPUT' && target?.tagName !== 'TEXTAREA') {
    event.preventDefault();
  }
});
document.addEventListener('touchmove', (event) => {
  const target = event.target as HTMLElement | null;
  if (target?.tagName !== 'INPUT' && target?.tagName !== 'TEXTAREA') {
    event.preventDefault();
  }
}, { passive: false });

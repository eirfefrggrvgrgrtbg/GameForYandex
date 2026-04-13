import Phaser from 'phaser';
import { GameConfig } from './game';
import { GameStateManager } from './core/GameStateManager';
import { YandexAds } from './core/YandexAds';
import { SaveLoadService } from './core/SaveLoadService';

// Initialize the game
export let game: Phaser.Game;

window.addEventListener('load', async () => {
  // Init Ads before the game starts (non-blocking for game logic though)
  await YandexAds.initAds();
  
  // Init Cloud Saves
  await SaveLoadService.initYandex();
  
  // Initialize state singleton
  GameStateManager.getInstance().init();
  
  // Start Phaser game
  game = new Phaser.Game(GameConfig);
});

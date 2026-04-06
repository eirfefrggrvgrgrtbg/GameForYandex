import Phaser from 'phaser';
import { GameConfig } from './game';
import { GameStateManager } from './core/GameStateManager';

// Initialize the game
window.addEventListener('load', () => {
  // Initialize state singleton
  GameStateManager.getInstance().init();
  
  // Start Phaser game
  new Phaser.Game(GameConfig);
});

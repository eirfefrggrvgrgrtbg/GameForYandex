import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';

export default class EndOfDayPanel extends Phaser.Scene {
  constructor() {
    super('EndOfDayPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    const state = GameStateManager.getInstance().getState();

    this.add.text(width / 2, height * 0.15, 'ИТОГИ ДНЯ', {
      font: '28px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    let info = `День ${state.day} завершен.\n\n`;
    info += `Сон восстанавливает энергию.\nОчки стресса и настроения падают.\nГотовность к учебе: -20\n\n`;

    // Routine School Test Logic (Every 14 days, before Day 150)
    let testFailed = false;
    if (state.stage === 1 && state.day % 14 === 0 && state.day < 150) {
      if (state.studyReadiness >= 50) {
        info += `ШКОЛА: Ты сдал регулярный тест!\nСтресс: -20, Настроение: +10\n`;
        // We will apply this via isolated state modification
      } else {
        info += `ШКОЛА: Ты ПРОВАЛИЛ тест!\nРодители в ярости.\nСтресс: +30, Настроение: -40\nВаша подготовка сброшена.\n`;
        testFailed = true;
      }
    }

    this.add.text(width / 2, height * 0.45, info, {
      font: '16px monospace', color: '#ccc', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    const nextBtn = this.add.text(width / 2, height * 0.8, 'СЛЕДУЮЩИЙ ДЕНЬ', {
      font: '20px Arial', color: '#0f0', backgroundColor: '#333', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    nextBtn.on('pointerdown', () => {
      // Apply the test results to the state before advancing
      if (state.stage === 1 && state.day % 14 === 0 && state.day < 150) {
        const mgr = GameStateManager.getInstance();
        if (testFailed) {
            mgr.applyActionEffects(0, { stress: +30, mood: -40, studyReadiness: -100 });
        } else {
            mgr.applyActionEffects(0, { stress: -20, mood: +10 });
        }
      }

      // Check if tomorrow is day 150+ and we are still stage 1
      if (state.stage === 1 && state.day + 1 >= 150) {
        // We do not advance day here normally, we transition to final exam
        GameStateManager.getInstance().advanceDay();
        this.scene.stop();
        this.scene.launch('SchoolExamPanel');
      } else {
        GameStateManager.getInstance().advanceDay();
        this.scene.stop();
        this.scene.resume('HubScene');
      }
    });
  }
}

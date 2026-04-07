import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { CutsceneManager } from '../narrative/CutsceneManager';

export default class SchoolExamPanel extends Phaser.Scene {
  constructor() {
    super('SchoolExamPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x880000, 0.95).setOrigin(0);

    const state = GameStateManager.getInstance().getState();

    if (state.studyReadiness <= 0) {
      this.playSchoolFailCutscene();
      return;
    }

    this.add.text(width / 2, height * 0.15, 'ВЫПУСКНЫЕ ЭКЗАМЕНЫ!', {
      font: '28px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    let info = `Это решающий момент.\nУ вас осталось ${state.examAttemptsLeft} попыток сдать экзамен.\n\nТекущая готовность: ${state.studyReadiness}%\nНеобходимо: 70%\n`;

    this.add.text(width / 2, height * 0.45, info, {
      font: '18px Arial', color: '#fff', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    const attemptBtn = this.add.text(width / 2, height * 0.7, 'СДАТЬ ЭКЗАМЕН', {
      font: '20px Arial', color: '#fff', backgroundColor: '#0055ff', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    attemptBtn.on('pointerdown', () => {
      const mgr = GameStateManager.getInstance();
      if (state.studyReadiness >= 70) {
        // Success
        mgr.applyActionEffects(0, { examsPassed: +1 }); // manually manipulate state
        if (state.examsPassed + 1 >= 2) { // Passed 2 exams
          mgr.setStage(2); // graduation + monetization unlock checks
          this.scene.stop();
          this.scene.launch('GraduationPanel');
        } else {
          // prep for next exam next day
          state.examAttemptsLeft = 3;
          state.studyReadiness = 0; // reset readiness for the next exam
          mgr.save();
          this.scene.stop();
          this.scene.launch('HubScene');
        }
      } else {
        // Fail
        state.examAttemptsLeft -= 1;
        mgr.save();
        if (state.examAttemptsLeft <= 0 || state.studyReadiness <= 0) {
          this.playSchoolFailCutscene();
        } else {
          // Need to study more today
          alert('Провал! Осталось попыток: ' + state.examAttemptsLeft);
          this.scene.stop();
          this.scene.launch('HubScene'); // give them the day to study
        }
      }
    });

    if (state.examAttemptsLeft <= 0) {
      // backup trigger
      this.playSchoolFailCutscene();
    }
  }

  private playSchoolFailCutscene() {
    const mgr = GameStateManager.getInstance();
    const state = mgr.getState();
    state.examAttemptsLeft = 0;
    mgr.save();

    this.scene.stop('HubScene');
    CutsceneManager.playOverlay(this, CutsceneManager.schoolFailEnding('BadEndingPanel'));
    this.scene.stop();
  }
}

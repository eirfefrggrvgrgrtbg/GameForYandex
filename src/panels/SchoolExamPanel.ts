import { I18n } from '../i18n/I18n';
import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { STAGE1_FINAL_EXAM_DAY } from '../data/SchoolTimeline';

export default class SchoolExamPanel extends Phaser.Scene {
  constructor() {
    super('SchoolExamPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x880000, 0.95).setOrigin(0);

    const state = GameStateManager.getInstance().getState();

    if (state.examsPassed > 0) {
      this.scene.stop();
      this.scene.resume('HubScene');
      return;
    }

    if (state.examAttemptsLeft <= 0) {
      this.playSchoolFailCutscene();
      return;
    }

    this.add.text(width / 2, height * 0.15, I18n.t('schoolExam.title'), {
      font: '28px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    const info = I18n.t('schoolExam.info', {
      day: Math.max(state.day, STAGE1_FINAL_EXAM_DAY),
      attempts: state.examAttemptsLeft,
      readiness: state.studyReadiness,
    });

    this.add.text(width / 2, height * 0.45, info, {
      font: '18px Arial', color: '#fff', align: 'center', wordWrap: { width: width * 0.8 }
    }).setOrigin(0.5);

    const attemptBtn = this.add.text(width / 2, height * 0.7, I18n.t('schoolExam.attemptButton'), {
      font: '20px Arial', color: '#fff', backgroundColor: '#0055ff', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    attemptBtn.on('pointerdown', () => {
      const mgr = GameStateManager.getInstance();
      const liveState = mgr.getState();
      if (liveState.studyReadiness >= 70) {
        // Success
        liveState.examsPassed += 1;
        liveState.examAttemptsLeft = 3;
        mgr.save();  // DO NOT setStage(2) here! Let GraduationPanel or Fan Checks handle it.
        this.scene.stop();
        this.scene.launch('GraduationPanel');
      } else {
        // Fail
        liveState.examAttemptsLeft -= 1;
        mgr.save();
        if (liveState.examAttemptsLeft <= 0) {
          this.playSchoolFailCutscene();
        } else {
          // Need to study more today
          this.scene.stop();
          this.scene.launch('HubScene', { toast: { title: I18n.t('schoolExam.failTitle'), message: I18n.t('schoolExam.attemptsLeft', { attempts: liveState.examAttemptsLeft }) } }); // give them the day to study
        }
      }
    });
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

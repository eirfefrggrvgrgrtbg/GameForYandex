import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import {
  isStage1ControlDay,
  shouldTriggerStage1FinalExam,
  STAGE1_FINAL_EXAM_DAY,
} from '../data/SchoolTimeline';

export default class EndOfDayPanel extends Phaser.Scene {
  constructor() {
    super('EndOfDayPanel');
  }

  create() {
    this.forceCloseOtherScreens();

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    const state = GameStateManager.getInstance().getState();

    this.add.text(width / 2, height * 0.15, 'ИТОГИ ДНЯ', {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.058), 20, 28)}px Arial`, color: '#ffffff'
    }).setOrigin(0.5);

    let info = `День ${state.day} завершен.\n\n`;
    if (state.dayEndReason === 'energy') {
      info += 'Энергия на нуле. День завершился, все активности остановлены до утра.\n\n';
    }
    info += 'Сон восстанавливает энергию.\nОчки стресса и настроения падают.\n';
    const schoolFinished = state.examsPassed > 0;
    if (state.stage === 1) {
      if (schoolFinished) {
        info += 'Школа: окончена. Цель: 250 фанатов для письма Musicloud.\n';
      } else {
        info += 'Готовность к учебе: -20\n';
      }
    }
    info += '\n';

    // Stage 1 school controls on days 10/20/30/40.
    const isControlDay = state.stage === 1 && !schoolFinished && isStage1ControlDay(state.day);
    if (isControlDay) {
      // Show preview but don't apply yet
      if (state.studyReadiness >= 50) {
        info += `ШКОЛА: Контрольная сдана!\nСтресс: -20, Настроение: +10\n`;
      } else {
        const failCount = state.controlFailsStage1 + 1;
        info += `ШКОЛА: Контрольная не сдана.\nРодители сильно недовольны.\nСтресс: +30, Настроение: -40\nВаша подготовка сброшена.\n`;
        if (failCount >= 2) {
          info += '⚠ Родители предупреждают: нужно срочно подтянуть учебу.\n';
        }
        if (failCount >= 3) {
          info += '❗ Часть накоплений ушла на дополнительные занятия из-за проблем с учебой.\n';
        }
      }
    }

    if (state.stage === 1 && !schoolFinished && shouldTriggerStage1FinalExam(state.day + 1)) {
      info += `\nИтоговый экзамен открывается на ${STAGE1_FINAL_EXAM_DAY}-й день.`;
    }

    // Show active post-release tracks
    const activeTracks = TrackManager.getInstance().getActivePostReleaseTracks();
    if (activeTracks.length > 0) {
      info += '\n📈 Активные треки:\n';
      activeTracks.forEach(t => {
        const dayNum = t.postReleaseDay + 1;
        info += `  • "${t.name}" — день ${dayNum}/4\n`;
      });
    }

    const completedTracks = TrackManager.getInstance().getPendingPayoutTracks();
    if (completedTracks.length > 0) {
      info += '\n💰 Ожидают выплаты:\n';
      completedTracks.forEach(t => {
        info += `  • "${t.name}" — $${t.accruedRevenue}\n`;
      });
    }

    const btnY = height - Math.max(60, Math.round(height * 0.09));

    // Split info into scrollable area above button
    const textAreaTop = height * 0.22;
    const textAreaH = btnY - textAreaTop - 16;
    const textW = Math.min(width * 0.88, 420);

    const textObj = this.add.text(width / 2, textAreaTop, info, {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.034), 12, 15)}px monospace`,
      color: '#ccc', align: 'center', wordWrap: { width: textW }
    }).setOrigin(0.5, 0);

    // If text overflows area, enable drag scroll
    if (textObj.height > textAreaH) {
      const maskRect = this.make.graphics();
      maskRect.fillStyle(0xffffff);
      maskRect.fillRect(0, textAreaTop, width, textAreaH);
      textObj.setMask(maskRect.createGeometryMask());

      let dragStart = 0;
      let textStartY = textAreaTop;
      const minY = textAreaTop - Math.max(0, textObj.height - textAreaH);

      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
        dragStart = p.y;
        textStartY = textObj.y;
      });
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (!p.isDown) return;
        const ny = Phaser.Math.Clamp(textStartY + (p.y - dragStart), minY, textAreaTop);
        textObj.setY(ny);
      });
    }

    const nextBtn = this.add.text(width / 2, btnY, 'СЛЕДУЮЩИЙ ДЕНЬ', {
      font: `${Phaser.Math.Clamp(Math.round(width * 0.046), 16, 20)}px Arial`,
      color: '#0f0', backgroundColor: '#333', padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    nextBtn.on('pointerdown', () => {
      const mgr = GameStateManager.getInstance();
      const liveState = mgr.getState();

      // Apply the test results to the state before advancing
      // Re-check at the moment of click to ensure accuracy
      if (isControlDay) {
        const testFailed = liveState.studyReadiness < 50; // Check NOW, not at create()

        if (testFailed) {
          liveState.controlFailsStage1 += 1;
          liveState.stress = Math.min(100, liveState.stress + 30);
          liveState.mood = Math.max(0, liveState.mood - 40);
          liveState.studyReadiness = 0;

          if (liveState.controlFailsStage1 >= 3) {
            liveState.money = 0;
          }
        } else {
          liveState.stress = Math.max(0, liveState.stress - 20);
          liveState.mood = Math.min(100, liveState.mood + 10);
        }
        mgr.save();
      }

      // If day 50 is reached while still in stage 1, go to final exam.
      if (liveState.stage === 1 && liveState.examsPassed === 0 && shouldTriggerStage1FinalExam(liveState.day + 1)) {
        mgr.advanceDay();
        this.scene.stop();
        this.scene.launch('SchoolExamPanel');
      } else {
        mgr.advanceDay();
        this.scene.stop();
        this.scene.resume('HubScene');
      }
    });
  }

  private forceCloseOtherScreens() {
    const sceneKeys = [
      'SchoolPanel',
      'StudioPanel',
      'WorkPanel',
      'PromotionPanel',
      'ConcertPanel',
      'ClipPanel',
      'TourPanel',
      'SummaryPanel',
      'EndingsPanel',
      'SettingsPanel',
      'SchoolExamPanel',
      'BadEndingPanel',
      'GraduationPanel',
      'SkillsPanel',
      'TrackBuilderPanel',
      'TrackReleasePanel',
      'TrackReviewPanel',
      'TrackHistoryPanel',
      'EventModal',
      'EventHistoryPanel',
      'StageUnlockModal',
      'RetirementChoiceModal',
      'CareerSummaryPanel',
      'PremiumShopPanel',
      'EquipmentShopPanel',
      'FeatPanel',
      'TrackSummaryPanel',
      'TapGame',
      'TimingGame',
      'HoldZoneGame',
      'SequenceGame',
    ];

    sceneKeys.forEach((key) => {
      if (this.scene.isActive(key) || this.scene.isPaused(key)) {
        this.scene.stop(key);
      }
    });
  }
}

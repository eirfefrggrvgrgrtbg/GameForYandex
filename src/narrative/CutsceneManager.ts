import Phaser from 'phaser';
import { I18n, TranslationParams } from '../i18n/I18n';

export interface CutscenePayload {
  title: string;
  lines: string[];
  nextScene?: string;
  resumeScene?: string;
  completeButtonText?: string;
  onCompleteAction?: 'family_crisis_payment' | 'unlock_concerts';
}

export class CutsceneManager {
  static playFromMenu(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.start('StoryOverlayScene', payload);
  }

  static playOverlay(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.launch('StoryOverlayScene', payload);
  }

  static intro(nextScene: string = 'HubScene', playerName: string = I18n.t('player.defaultName')): CutscenePayload {
    const safeName = playerName.trim() || I18n.t('player.defaultName');
    return {
      title: this.text('cutscene.intro.title'),
      lines: [this.text('cutscene.intro.line1', { playerName: safeName })],
      nextScene,
    };
  }

  static stageTransition(stageLevel: number, stageName: string, resumeScene: string = 'HubScene'): CutscenePayload {
    let title = this.text('cutscene.stage.default.title', { stageLevel, stageName: stageName.toUpperCase() });
    let lines: string[] = [];

    switch (stageLevel) {
      case 2:
        title = this.text('cutscene.stage2.title');
        lines = this.lines('cutscene.stage2', 4);
        break;
      case 3:
        title = this.text('cutscene.stage3.title');
        lines = this.lines('cutscene.stage3', 4);
        break;
      case 4:
        title = this.text('cutscene.stage4.title');
        lines = this.lines('cutscene.stage4', 4);
        break;
      case 5:
        title = this.text('cutscene.stage5.title');
        lines = this.lines('cutscene.stage5', 4);
        break;
      default:
        lines = [this.text('cutscene.stage.default.line1')];
    }

    return {
      title,
      lines,
      resumeScene,
    };
  }

  static schoolFailEnding(nextScene: string = 'MainMenuScene'): CutscenePayload {
    return {
      title: this.text('cutscene.schoolFail.title'),
      lines: [this.text('cutscene.schoolFail.line1')],
      nextScene,
    };
  }

  static perfectEnding(nextScene: string = 'EndingScene'): CutscenePayload {
    return {
      title: this.text('cutscene.perfect.title'),
      lines: [this.text('cutscene.perfect.line1')],
      nextScene,
    };
  }

  static finalRetirementCutscene(nextScene: string = 'EndingScene'): CutscenePayload {
    return {
      title: this.text('cutscene.finalRetirement.title'),
      lines: this.lines('cutscene.finalRetirement', 8),
      nextScene,
    };
  }

  static familyAccidentIntro(playerName: string, resumeScene: string = 'HubScene'): CutscenePayload {
    const safeName = playerName.trim() || I18n.t('player.defaultName');
    return {
      title: this.text('cutscene.familyAccident.title'),
      lines: [
        this.text('cutscene.familyAccident.line1'),
        this.text('cutscene.familyAccident.line2', { playerName: safeName }),
        this.text('cutscene.familyAccident.line3', { playerName: safeName }),
        this.text('cutscene.familyAccident.line4'),
        this.text('cutscene.familyAccident.line5'),
        this.text('cutscene.familyAccident.line6', { playerName: safeName }),
      ],
      resumeScene,
    };
  }

  static familyMoneyTransfer(resumeScene: string = 'HubScene'): CutscenePayload {
    return {
      title: this.text('cutscene.familyMoneyTransfer.title'),
      lines: this.lines('cutscene.familyMoneyTransfer', 4),
      onCompleteAction: 'family_crisis_payment',
      resumeScene,
    };
  }

  static concertUnlockMonologue(resumeScene: string = 'HubScene'): CutscenePayload {
    return {
      title: this.text('cutscene.concertUnlock.title'),
      lines: this.lines('cutscene.concertUnlock', 4),
      completeButtonText: this.text('cutscene.concertUnlock.button'),
      onCompleteAction: 'unlock_concerts',
      resumeScene,
    };
  }

  private static text(key: string, params?: TranslationParams): string {
    return I18n.t(key, params);
  }

  private static lines(prefix: string, count: number): string[] {
    return Array.from({ length: count }, (_, index) => this.text(`${prefix}.line${index + 1}`));
  }
}

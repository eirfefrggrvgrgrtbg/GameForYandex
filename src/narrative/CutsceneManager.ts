import Phaser from 'phaser';

export interface CutscenePayload {
  title: string;
  lines: string[];
  nextScene?: string;
  resumeScene?: string;
}

export class CutsceneManager {
  static readonly INTRO_LINE =
    'Меня зовут [Имя]. Мне 18 лет, я учусь в 11 классе. Учителя говорят, я трачу жизнь, но они не слышат музыку. Пришло время дропнуть первый трек.';

  static readonly PHASE_2_LINE =
    'Школа позади. Домашек больше нет. Musicloud предложил монетизацию. Теперь я локальный артист, но город уже ждёт.';

  static readonly BAD_ENDING_LINE =
    'Родители забрали мой компьютер. Я завалил экзамены. Завтра первая смена на заводе. Конец игры.';

  static readonly PERFECT_ENDING_LINE =
    'Я стал номером один. Счёт в банке полный, но внутри выгорание. Купил билет в один конец до Таиланда. Я победил.';

  static playFromMenu(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.start('StoryOverlayScene', payload);
  }

  static playOverlay(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.launch('StoryOverlayScene', payload);
  }

  static intro(nextScene: string = 'HubScene', playerName: string = 'Игрок'): CutscenePayload {
    const safeName = playerName.trim() || 'Игрок';
    const introLine = this.INTRO_LINE.replace('[Имя]', safeName);
    return {
      title: 'ПРОЛОГ',
      lines: [introLine],
      nextScene,
    };
  }

  static phase2Transition(resumeScene: string = 'HubScene'): CutscenePayload {
    return {
      title: 'MUSICLOUD',
      lines: [this.PHASE_2_LINE],
      resumeScene,
    };
  }

  static schoolFailEnding(nextScene: string = 'MainMenuScene'): CutscenePayload {
    return {
      title: 'КОНЕЦ ИГРЫ',
      lines: [this.BAD_ENDING_LINE],
      nextScene,
    };
  }

  static perfectEnding(nextScene: string = 'EndingScene'): CutscenePayload {
    return {
      title: 'ИДЕАЛЬНАЯ КОНЦОВКА',
      lines: [this.PERFECT_ENDING_LINE],
      nextScene,
    };
  }
}

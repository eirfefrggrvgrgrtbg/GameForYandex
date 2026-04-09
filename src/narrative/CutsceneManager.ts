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

  static stageTransition(stageLevel: number, stageName: string, resumeScene: string = 'HubScene'): CutscenePayload {
    let title = `ФАЗА ${stageLevel}: ${stageName.toUpperCase()}`;
    let lines: string[] = [];

    switch (stageLevel) {
      case 2:
        title = 'САМОСТОЯТЕЛЬНАЯ ЖИЗНЬ';
        lines = [
          'Школа позади. Теперь ты выживаешь сам: пора платить за аренду квартиры.',
          'Включилась монетизация треков, но копеек с прослушиваний едва хватает на еду.',
          'Давление растет. Нужно работать на полставки или строчить треки каждый день.',
          'ЦЕЛЬ: Собрать домашнюю студию и не стать бездомным.'
        ];
        break;
      case 3:
        title = 'ЗВЕЗДА ГОРОДА';
        lines = [
          'В городе тебя узнают. Твои биты играют из проезжающих машин.',
          'Но локальный хайп не кормит. Чтобы расти, нужны клипы и серьезный пиар.',
          'Ценники на про-продакшен космические. Каждый релиз теперь — денежный риск.',
          'ЦЕЛЬ: Собрать первый клуб и прорваться на национальный уровень.'
        ];
        break;
      case 4:
        title = 'НАЦИОНАЛЬНЫЙ УРОВЕНЬ';
        lines = [
          'Твои треки в чартах страны. Ты собираешь огромные залы и даешь интервью.',
          'Но издержки взлетели: команда, логистика и менеджмент опустошают счета быстрее, чем ты зарабатываешь.',
          'Один провальный релиз — и ты вернешься в андерграунд.',
          'ЦЕЛЬ: Возглавить главные чарты и выжать из туров максимум денег.'
        ];
        break;
      case 5:
        title = 'ВЕРШИНА МИРА';
        lines = [
          'Ты абсолютный ТОП-1. Мировые туры, платина на стенах и статус миллиардера.',
          'Но жизнь премиум-класса сжигает капитал миллионами. Выгорание дышит в затылок.',
          'Игра пройдена, но чтобы остаться легендой навсегда, одного титула мало.',
          'ЦЕЛЬ: Сколотить огромное состояние, купить дом мечты и уйти на пенсию непобежденным.'
        ];
        break;
      default:
        lines = ['Новый этап карьеры начался!'];
    }

    return {
      title,
      lines,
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

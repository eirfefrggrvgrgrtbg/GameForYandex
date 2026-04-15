import Phaser from 'phaser';
import { I18n } from '../i18n/I18n';

export interface CutscenePayload {
  title: string;
  lines: string[];
  nextScene?: string;
  resumeScene?: string;
  completeButtonText?: string;
  onCompleteAction?: 'family_crisis_payment' | 'unlock_concerts';
}

export class CutsceneManager {
  static readonly INTRO_LINE =
    'Меня зовут [Имя]. Мне 18 лет, я учусь в 11 классе. Учителя говорят, что мне нужен план, но они не слышат музыку. Пришло время выпустить первый трек.';

  static readonly BAD_ENDING_LINE =
    'Родители забрали мой компьютер. Я завалил экзамены. Завтра первая смена на заводе. Конец игры.';

  static readonly PERFECT_ENDING_LINE =
    'Я стал номером один. График расписан на месяцы, но внутри выгорание. Я беру паузу у океана и выбираю спокойный темп.';

  static playFromMenu(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.start('StoryOverlayScene', payload);
  }

  static playOverlay(scene: Phaser.Scene, payload: CutscenePayload) {
    scene.scene.launch('StoryOverlayScene', payload);
  }

  static intro(nextScene: string = 'HubScene', playerName: string = I18n.t('Игрок')): CutscenePayload {
    const safeName = playerName.trim() || I18n.t('Игрок');
    const introLine = this.INTRO_LINE.replace('[Имя]', safeName);
    return {
      title: I18n.t('ПРОЛОГ'),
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
          'Давление растет. Нужно работать на полставки или писать треки каждый день.',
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
      title: I18n.t('КОНЕЦ ИГРЫ'),
      lines: [this.BAD_ENDING_LINE],
      nextScene,
    };
  }

  static perfectEnding(nextScene: string = 'EndingScene'): CutscenePayload {
    return {
      title: I18n.t('ИДЕАЛЬНАЯ КОНЦОВКА'),
      lines: [this.PERFECT_ENDING_LINE],
      nextScene,
    };
  }

  static finalRetirementCutscene(nextScene: string = 'EndingScene'): CutscenePayload {
    return {
      title: I18n.t('БИЛЕТ В ОДИН КОНЕЦ'),
      lines: [
        'Аэропорт. Чемодан в руке. Твоё имя на всех плакатах вокруг — и ни одного знакомого лица рядом.',
        'Ты дошёл до конца. Этап 5. Два миллиона. Сто процентов популярности. Всё, что ты хотел — у тебя есть.',
        'Но в кармане пусто. Не в смысле денег. В смысле — некому написать «я улетаю».',
        'Родители? Ты отдал им пять тысяч когда-то давно. Они живы. Этого хватило.',
        'Друзья? Знакомые лица в толпе на концертах. Имена ты уже не помнишь.',
        'Ты стоишь у выхода на посадку и думаешь: а что у меня на самом деле есть?',
        'Музыка. Только она никогда не уходила. Может, этого и достаточно.',
        'Ты надеваешь наушники, делаешь шаг вперёд — и улыбаешься первый раз за долгое время.'
      ],
      nextScene,
    };
  }

  static familyAccidentIntro(playerName: string, resumeScene: string = 'HubScene'): CutscenePayload {
    const safeName = playerName.trim() || I18n.t('Игрок');
    return {
      title: I18n.t('НЕИЗВЕСТНЫЙ НОМЕР'),
      lines: [
        'Доктор: Здравствуйте. Это приемное отделение. Вашим родителям срочно нужна медицинская помощь.',
        `${safeName}: Что?.. Нет... Я ничего не знал. Как это вообще произошло?`,
        `${safeName}: Они живы? Скажите честно, что с ними?!`,
        'Доктор: Они живы. Состояние тяжелое, но мы можем стабилизировать их лечение.',
        'Доктор: Нужно срочно внести $5000. Время сейчас решает все.',
        `${safeName}: Я найду деньги. Любой ценой, но я их найду.`
      ],
      resumeScene,
    };
  }

  static familyMoneyTransfer(resumeScene: string = 'HubScene'): CutscenePayload {
    return {
      title: I18n.t('ПРИЕМНОЕ ОТДЕЛЕНИЕ'),
      lines: [
        'Ты: Доктор, я собрал деньги. Все $5000 у меня на руках.',
        'Доктор: Хорошо. Мы принимаем оплату и сразу запускаем нужные процедуры.',
        'Доктор: Вы успели вовремя. Шансы стали заметно лучше.',
        'Ты: Спасибо... Теперь мне нельзя останавливаться.'
      ],
      onCompleteAction: 'family_crisis_payment',
      resumeScene,
    };
  }

  static concertUnlockMonologue(resumeScene: string = 'HubScene'): CutscenePayload {
    return {
      title: I18n.t('ДВА ДНЯ СПУСТЯ'),
      lines: [
        'Как же надоело быть бедным... Я вытащил семью, но так жить дальше нельзя.',
        'Музыка уже двигает меня вперед, но треков в комнате больше недостаточно.',
        'Пора играть вживую, брать сцену и зарабатывать по-крупному.',
        'Хватит ждать. Время открывать концерты.'
      ],
      completeButtonText: 'Разблокировать концерты',
      onCompleteAction: 'unlock_concerts',
      resumeScene,
    };
  }
}

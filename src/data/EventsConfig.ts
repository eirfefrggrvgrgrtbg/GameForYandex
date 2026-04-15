import { I18n } from '../i18n/I18n';
import { PlayerState } from '../core/PlayerState';
import { GameStateManager } from '../core/GameStateManager';
import { StageProgression } from '../logic/StageProgression';

export interface EventChoice {
  text: string;
  condition?: (state: PlayerState) => boolean;
  effect: (state: PlayerState, mgr: GameStateManager) => { message: string; dismiss?: boolean };
}

export interface GameEvent {
  id: string;
  category: string;
  title: string;
  description: string | ((state: PlayerState) => string);
  probabilityWeight: number;
  cooldownDays?: number; // Days until it can happen again. Default: 20
  condition?: (state: PlayerState) => boolean;
  choices: EventChoice[];
}

export const EventsConfig: GameEvent[] = [
  // ==================== SCHOOL EVENTS ====================
  {
    id: 'school_bullies',
    category: 'school',
    title: I18n.t('Школьные разборки'),
    description: 'Старшеклассники снова докопались до тебя из-за того, что ты "рэпер". Требуют отдать деньги на обед.',
    probabilityWeight: 80,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: I18n.t('Отдать деньги ($10)'),
        condition: (s: any) => s.money >= 10,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -10, stress: 10, mood: -10 });
          return { message: I18n.t('Ты отдал деньги. Унизительно, но зато без синяков.') };
        }
      },
      {
        text: I18n.t('Послать их подальше'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(10, { mood: 15, stress: -5 });
            return { message: I18n.t('Ты ответил так дерзко, что они отстали. Уважение! (+Настроение)') };
          } else {
            _mgr.applyActionEffects(20, { mood: -20, energy: -30, stress: 20 });
            return { message: I18n.t('Завязалась драка. Тебе наваляли. (-Энергия, -Настроение)') };
          }
        }
      }
    ]
  },
  {
    id: 'school_inspiration',
    category: 'school',
    title: I18n.t('Скучный урок'),
    description: I18n.t('На уроке математики невероятно скучно. Внезапно в голову приходит гениальная строчка для трека.'),
    probabilityWeight: 100,
    condition: (s: any) => s.stage === 1 && s.mood > 30,
    choices: [
      {
        text: I18n.t('Записать текст в тетрадь'),
        effect: (_s: any, _mgr: any) => {
          _mgr.addSkillExp('text', 20);
          _mgr.applyActionEffects(0, { studyReadiness: -10, mood: 10 });
          return { message: I18n.t('Ты забил на урок, зато придумал крутые панчи. (+Опыт текста, -Учеба)') };
        }
      },
      {
        text: I18n.t('Слушать учителя'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 15, stress: 5 });
          return { message: I18n.t('Ты подавил вдохновение и попытался понять логарифмы. (+Учеба)') };
        }
      }
    ]
  },
  {
    id: 'school_teacher_praise',
    category: 'school',
    title: I18n.t('Похвала учителя'),
    description: 'Учитель литературы отметил твои эссе. "У тебя отличный стиль письма", - сказала она перед всем классом.',
    probabilityWeight: 70,
    condition: (s: any) => s.stage === 1 && s.studyReadiness > 60,
    choices: [
      {
        text: I18n.t('Спасибо!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          _mgr.addSkillExp('text', 15);
          return { message: I18n.t('Приятно! Это вдохновило тебя больше работать над текстами.') };
        }
      }
    ]
  },
  {
    id: 'school_rap_battle_challenge',
    category: 'school',
    title: I18n.t('Батл на переменке'),
    description: I18n.t('Одноклассник вызывает тебя на импровизированный рэп-батл прямо в коридоре. Собралась толпа!'),
    probabilityWeight: 50,
    cooldownDays: 25,
    condition: (s: any) => s.stage === 1 && s.skills.flow.level >= 2,
    choices: [
      {
        text: I18n.t('Принять вызов!'),
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.flow.level >= 3 || Math.random() > 0.4) {
            _mgr.applyActionEffects(20, { mood: 30, popularity: 3 });
            _mgr.addFans(30);
            _mgr.addSkillExp('flow', 25);
            return { message: I18n.t('Ты разорвал! Весь класс записывает твой Instagram. (+30 Фанатов)') };
          } else {
            _mgr.applyActionEffects(20, { mood: -25, stress: 20 });
            return { message: I18n.t('Ты споткнулся на панче. Всем было неловко...') };
          }
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          return { message: I18n.t('Ты отказался. Некоторые думают, что ты испугался.') };
        }
      }
    ]
  },
  {
    id: 'school_homework_deadline',
    category: 'school',
    title: I18n.t('Срочное домашнее задание'),
    description: I18n.t('Завтра сдавать огромное эссе, а ты вообще не начинал! Писать всю ночь или забить?'),
    probabilityWeight: 90,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: I18n.t('Писать всю ночь (-60 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { studyReadiness: 25, mood: -15, burnout: 10 });
          return { message: I18n.t('Ты доделал, но утром чувствуешь себя зомби.') };
        }
      },
      {
        text: I18n.t('Забить и выспаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: -30, stress: 25, mood: 10 });
          return { message: I18n.t('Спал хорошо, но учитель недоволен. (-Учеба, +Стресс)') };
        }
      }
    ]
  },
  {
    id: 'school_music_class',
    category: 'school',
    title: I18n.t('Урок музыки'),
    description: I18n.t('На уроке музыки проходят основы теории. Может, это поможет твоим битам?'),
    probabilityWeight: 60,
    condition: (s: any) => s.stage === 1 && s.mood > 40,
    choices: [
      {
        text: I18n.t('Внимательно слушать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(10, { studyReadiness: 10 });
          _mgr.addSkillExp('beatmaking', 20);
          return { message: I18n.t('Ты узнал про аккордовые прогрессии. Полезно! (+Опыт битмейкинга)') };
        }
      }
    ]
  },
  {
    id: 'school_group_project',
    category: 'school',
    title: I18n.t('Групповой проект'),
    description: I18n.t('Твоя группа делает презентацию. Одноклассники слышали про твой рэп и просят вставить твой трек в видео.'),
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage === 1 && s.fans > 50,
    choices: [
      {
        text: I18n.t('Согласиться (дать трек)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 10, mood: 15, popularity: 1 });
          _mgr.addFans(15);
          return { message: I18n.t('Проект оценили на отлично! Твоя музыка всем понравилась. (+Фанаты)') };
        }
      },
      {
        text: I18n.t('Отказать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: I18n.t('Ты не захотел делиться. Группа немного расстроилась.') };
        }
      }
    ]
  },
  {
    id: 'school_talent_show',
    category: 'school',
    title: I18n.t('Школьный концерт'),
    description: I18n.t('Объявлен школьный талант-шоу. Тебя приглашают выступить перед классом. Это шанс заявить о себе!'),
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 1 && s.skills.performance.level >= 2,
    choices: [
      {
        text: I18n.t('Выступить! (-40 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: 30, popularity: 5, stress: -15 });
          const fans = 20 + Math.floor(Math.random() * 30);
          _mgr.addFans(fans);
          _mgr.addSkillExp('performance', 40);
          return { message: I18n.t(`Школьный актовый зал ревел от восторга! Одноклассники записали на телефон. (+${fans} новых фанатов из школы)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: I18n.t('Ты отказался. Может, зря упустил возможность...') };
        }
      }
    ]
  },
  {
    id: 'school_caught_with_phone',
    category: 'school',
    title: I18n.t('Поймали с телефоном'),
    description: I18n.t('Учитель заметил, что ты листаешь соцсети на уроке. Он хочет забрать телефон до конца дня.'),
    probabilityWeight: 80,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: I18n.t('Отдать телефон'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 10 });
          return { message: I18n.t('Ты весь день ходил без телефона. Скучно до жути.') };
        }
      },
      {
        text: I18n.t('Спрятать и притвориться'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.6) {
            _mgr.applyActionEffects(0, { mood: 10 });
            return { message: I18n.t('Прокатило! Учитель отвлекся.') };
          } else {
            _mgr.applyActionEffects(0, { studyReadiness: -20, stress: 25, mood: -20 });
            return { message: I18n.t('Попался! Учитель вызвал родителей. Будет серьезный разговор.') };
          }
        }
      }
    ]
  },
  {
    id: 'school_friend_support',
    category: 'school',
    title: I18n.t('Друг-фанат'),
    description: I18n.t('Твой школьный друг делится твоим треком с кучей людей в своем чате. Настоящий бро!'),
    probabilityWeight: 70,
    condition: (s: any) => s.stage === 1 && s.fans > 30,
    choices: [
      {
        text: I18n.t('Спасибо, бро!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 15 + Math.floor(Math.random() * 25);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          return { message: I18n.t(`Дружеская поддержка дорогого стоит! (+${fans} Фанатов через школьный телеграм)`) };
        }
      }
    ]
  },

  // ==================== DAILY LIFE EVENTS ====================
  {
    id: 'daily_oversleep',
    category: 'daily',
    title: I18n.t('Проспал!'),
    description: I18n.t('Будильник не сработал. Ты проснулся невероятно поздно и уже потерял кучу времени.'),
    probabilityWeight: 60,
    choices: [
      {
        text: I18n.t('Блин...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { stress: 15 });
          return { message: I18n.t('День начался тяжело... (-Энергия, +Стресс)') };
        }
      }
    ]
  },
  {
    id: 'daily_good_sleep',
    category: 'daily',
    title: I18n.t('Идеальный сон'),
    description: I18n.t('Сегодня ты проснулся до будильника, полон сил и энергии. Мир прекрасен!'),
    probabilityWeight: 80,
    condition: (s: any) => s.stress < 50,
    choices: [
      {
        text: I18n.t('За работу!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(-30, { mood: 20, stress: -10 });
          return { message: I18n.t('Чувствуешь себя непобедимым. (+Энергия, +Настроение)') };
        }
      }
    ]
  },
  {
    id: 'daily_sickness',
    category: 'daily',
    title: I18n.t('Простуда'),
    description: I18n.t('Горло болит, нос заложен. Кажется, ты заболел.'),
    probabilityWeight: 40,
    cooldownDays: 30,
    choices: [
      {
        text: I18n.t('Купить лекарства ($20)'),
        condition: (s: any) => s.money >= 20,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { money: -20, mood: -10, burnout: 5 });
          return { message: I18n.t('Ты выпил таблетки, но все равно чувствуешь слабость.') };
        }
      },
      {
        text: I18n.t('И так сойдет'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -30, stress: 20, burnout: 15 });
          return { message: I18n.t('Ты весь день чувствовал себя ужасно... (-Многая Энергия, +Выгорание)') };
        }
      }
    ]
  },
  {
    id: 'daily_lucky_find',
    category: 'daily',
    title: I18n.t('Счастливая находка'),
    description: I18n.t('Ты нашел 50 долларов в старой куртке! Совсем забыл про эти деньги.'),
    probabilityWeight: 30,
    cooldownDays: 40,
    choices: [
      {
        text: I18n.t('Отлично!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 50, mood: 15 });
          return { message: I18n.t('Неожиданный бонус! (+$50)') };
        }
      }
    ]
  },
  {
    id: 'daily_bad_weather',
    category: 'daily',
    title: I18n.t('Мерзкая погода'),
    description: I18n.t('Весь день льет дождь. Настроение на нуле, хочется завернуться в одеяло.'),
    probabilityWeight: 70,
    choices: [
      {
        text: I18n.t('Уныло...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          return { message: I18n.t('Погода влияет на настроение больше, чем хотелось бы.') };
        }
      }
    ]
  },
  {
    id: 'daily_motivational_video',
    category: 'daily',
    title: I18n.t('Мотивационное видео'),
    description: I18n.t('Ты случайно наткнулся на видео про успех молодых артистов. Вдохновляет!'),
    probabilityWeight: 60,
    condition: (s: any) => s.mood < 60,
    choices: [
      {
        text: I18n.t('Я тоже так смогу!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 25, stress: -15, burnout: -10 });
          return { message: I18n.t('Ты снова поверил в себя! (+Настроение, -Стресс, -Выгорание)') };
        }
      }
    ]
  },
  {
    id: 'daily_internet_down',
    category: 'daily',
    title: I18n.t('Интернет отключился'),
    description: I18n.t('У провайдера проблемы. Интернета нет весь день. Загружать биты невозможно!'),
    probabilityWeight: 40,
    cooldownDays: 50,
    choices: [
      {
        text: I18n.t('Придется ждать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 20 });
          return { message: I18n.t('Целый день потерян. Невероятно бесит!') };
        }
      }
    ]
  },
  {
    id: 'daily_family_dinner',
    category: 'daily',
    title: I18n.t('Семейный ужин'),
    description: I18n.t('Родители организовали семейный ужин. Атмосфера теплая, все разговаривают.'),
    probabilityWeight: 50,
    choices: [
      {
        text: I18n.t('Приятно провести время'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(15, { mood: 20, stress: -15 });
          return { message: I18n.t('Отличный вечер с семьей! Почувствовал поддержку.') };
        }
      }
    ]
  },
  {
    id: 'daily_cat_video',
    category: 'daily',
    title: I18n.t('Видео с котиками'),
    description: I18n.t('Ты застрял на час, смотря ролики с животными. Время потрачено, но мило!'),
    probabilityWeight: 70,
    choices: [
      {
        text: I18n.t('Милота!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 15, stress: -10 });
          return { message: I18n.t('Потратил время, но настроение улучшилось!') };
        }
      }
    ]
  },
  {
    id: 'daily_power_outage',
    category: 'daily',
    title: I18n.t('Отключили свет'),
    description: I18n.t('Плановое отключение электричества на несколько часов. Работать не получится.'),
    probabilityWeight: 30,
    cooldownDays: 45,
    choices: [
      {
        text: I18n.t('Ничего не поделаешь'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 15 });
          return { message: I18n.t('День потерян. Приходится ждать.') };
        }
      }
    ]
  },
  {
    id: 'daily_coffee_spill',
    category: 'daily',
    title: I18n.t('Пролил кофе'),
    description: I18n.t('Ты случайно пролил кофе на клавиатуру! Теперь несколько клавиш залипают...'),
    probabilityWeight: 40,
    cooldownDays: 60,
    choices: [
      {
        text: I18n.t('Почистить ($15)'),
        condition: (s: any) => s.money >= 15,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -15, stress: 10 });
          return { message: I18n.t('Потратил время и деньги на чистку. Раздражает.') };
        }
      },
      {
        text: I18n.t('Работать так'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 15 });
          return { message: I18n.t('Залипающие клавиши бесят каждый день.') };
        }
      }
    ]
  },

  // ==================== WORK EVENTS ====================
  {
    id: 'work_bonus',
    category: 'work',
    title: I18n.t('Премия на работе'),
    description: I18n.t('Босс доволен твоей работой и выдал бонус!'),
    probabilityWeight: 50,
    cooldownDays: 20,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Отлично!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 100, mood: 20, stress: -10 });
          return { message: I18n.t('Неожиданный бонус $100! День задался!') };
        }
      }
    ]
  },
  {
    id: 'work_overtime',
    category: 'work',
    title: I18n.t('Сверхурочные'),
    description: I18n.t('Босс просит задержаться и доделать проект. Обещает двойную оплату за смену.'),
    probabilityWeight: 70,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Остаться (-50 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 120, mood: -10, burnout: 10 });
          return { message: I18n.t('Заработал $120, но полностью вымотался.') };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: 5 });
          return { message: I18n.t('Босс недоволен, но ты сохранил свободное время.') };
        }
      }
    ]
  },
  {
    id: 'work_conflict',
    category: 'work',
    title: I18n.t('Конфликт с коллегой'),
    description: I18n.t('Коллега обвиняет тебя в том, что ты не выполнил свою часть. Напряженная ситуация.'),
    probabilityWeight: 60,
    cooldownDays: 25,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Разрулить спокойно'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(15, { stress: 20, mood: -10 });
          return { message: I18n.t('Ты потратил нервы, но все уладил.') };
        }
      },
      {
        text: I18n.t('Послать его'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.6) {
            _mgr.applyActionEffects(0, { stress: -10, mood: 10 });
            return { message: I18n.t('Коллега отстал. Ты прав, и все это знают.') };
          } else {
            _mgr.applyActionEffects(0, { stress: 30, mood: -25, money: -50 });
            return { message: I18n.t('Конфликт обострился. Босс штрафанул тебя на $50.') };
          }
        }
      }
    ]
  },
  {
    id: 'work_lazy_day',
    category: 'work',
    title: I18n.t('Спокойный день'),
    description: I18n.t('Сегодня на работе полная тишина. Босса нет, клиентов мало. Можно расслабиться.'),
    probabilityWeight: 60,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Отдохнуть и почиллить'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15, stress: -15, burnout: -5 });
          return { message: I18n.t('Легкий день! Ты немного восстановил силы.') };
        }
      }
    ]
  },
  {
    id: 'work_equipment_break',
    category: 'work',
    title: I18n.t('Поломка оборудования'),
    description: I18n.t('На работе сломалось важное оборудование. Рабочий день сорван.'),
    probabilityWeight: 40,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Что ж, домой'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -30, mood: -10 });
          return { message: I18n.t('Тебя отправили домой без оплаты. Обидно.') };
        }
      }
    ]
  },
  {
    id: 'work_promotion_offer',
    category: 'work',
    title: I18n.t('Предложение повышения'),
    description: I18n.t('Тебе предлагают более ответственную должность с повышением зарплаты, но придется тратить больше времени.'),
    probabilityWeight: 15,
    cooldownDays: 70,
    condition: (s: any) => s.stage >= 2 && s.day > 50,
    choices: [
      {
        text: I18n.t('Принять повышение'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 200, stress: 20, burnout: 15 });
          return { message: I18n.t('Теперь ты зарабатываешь больше, но работа забирает все силы.') };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5, stress: -10 });
          return { message: I18n.t('Ты остался на прежней позиции. Меньше стресса, больше времени на музыку.') };
        }
      }
    ]
  },
  {
    id: 'work_fired',
    category: 'work',
    title: I18n.t('Увольнение!'),
    description: I18n.t('Компания сокращает сотрудников. Тебя уволили!'),
    probabilityWeight: 10,
    cooldownDays: 999,
    condition: (s: any) => s.stage >= 2 && s.day > 80,
    choices: [
      {
        text: I18n.t('Шок...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 50, burnout: 20 });
          return { message: I18n.t('Это серьезный удар. Придется срочно искать новую работу или сосредоточиться на музыке.') };
        }
      }
    ]
  },
  {
    id: 'work_coworker_fan',
    category: 'work',
    title: I18n.t('Коллега-фанат'),
    description: I18n.t('Коллега по работе узнал, что ты рэпер, и оказался твоим фанатом!'),
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.stage >= 2 && s.fans > 300,
    choices: [
      {
        text: I18n.t('Приятно!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          _mgr.addFans(20);
          return { message: I18n.t('Он рассказал всем на работе. Теперь тебя узнают! (+20 Фанатов)') };
        }
      }
    ]
  },

  // ==================== MUSIC PRODUCTION EVENTS ====================
  {
    id: 'music_hdd_crash',
    category: 'music',
    title: I18n.t('Сбой жесткого диска!'),
    description: I18n.t('Ты открываешь секвенсор, и проект внезапно вылетает. Кажется, повреждены последние сэмплы...'),
    probabilityWeight: 30,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Пытаться восстановить'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(40, { stress: 20 });
            return { message: I18n.t('Ты потратил уйму сил, но восстановил проект. (-Энергия, +Стресс)') };
          } else {
            _mgr.applyActionEffects(20, { mood: -30, stress: 40, burnout: 10 });
            _mgr.addSkillExp('beatmaking', -10); // Penalty
            return { message: I18n.t('Ничего не вышло. Проект потерян. Настроение на нуле.') };
          }
        }
      },
      {
        text: I18n.t('Купить новую флешку ($40)'),
        condition: (s: any) => s.money >= 40,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -40, stress: 10 });
          return { message: I18n.t('Ты плюнул, купил резервный носитель на будущее и начал заново.') };
        }
      }
    ]
  },
  {
    id: 'music_flow_state',
    category: 'music',
    title: I18n.t('Состояние потока'),
    description: I18n.t('Бит качает, строчки сами ложатся на бумагу. Ты поймал невероятный вайб!'),
    probabilityWeight: 60,
    condition: (s: any) => s.mood > 70 && s.stress < 40,
    choices: [
      {
        text: I18n.t('Фристайлить!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20 });
          _mgr.addSkillExp('flow', 35);
          _mgr.addSkillExp('text', 35);
          return { message: I18n.t('Отлично! Большой приток опыта читки и текста.') };
        }
      }
    ]
  },
  {
    id: 'music_beat_idea',
    category: 'music',
    title: I18n.t('Гениальная идея'),
    description: I18n.t('Во сне тебе приснилась безумная мелодия. Ты проснулся и срочно записал ее!'),
    probabilityWeight: 40,
    condition: (s: any) => s.skills.beatmaking.level >= 2,
    choices: [
      {
        text: I18n.t('Записать немедленно!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(25, { mood: 20 });
          _mgr.addSkillExp('beatmaking', 30);
          return { message: I18n.t('Отличная мелодия! Это может стать хитом! (+Опыт битмейкинга)') };
        }
      }
    ]
  },
  {
    id: 'music_writers_block',
    category: 'music',
    title: I18n.t('Творческий кризис'),
    description: I18n.t('Ты сидишь перед компьютером уже час, но в голове пусто. Ни одной строчки, ни одной идеи...'),
    probabilityWeight: 80,
    condition: (s: any) => s.burnout > 60 || s.stress > 70,
    choices: [
      {
        text: I18n.t('Продолжать пытаться (-40 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: -20, stress: 20, burnout: 15 });
          return { message: I18n.t('Ничего не вышло. Ты только больше измотался.') };
        }
      },
      {
        text: I18n.t('Сделать перерыв'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -15 });
          return { message: I18n.t('Иногда отдых важнее продуктивности. Завтра будет лучше.') };
        }
      }
    ]
  },
  {
    id: 'music_collab_offer',
    category: 'music',
    title: I18n.t('Предложение коллаба'),
    description: I18n.t('Малоизвестный продюсер предлагает сделать совместный трек. Звучит интересно!'),
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 200 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Согласиться (-60 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { mood: 25, popularity: 3 });
          _mgr.addSkillExp('beatmaking', 25);
          _mgr.addSkillExp('mixing', 25);
          const fans = 80 + Math.floor(Math.random() * 60);
          _mgr.addFans(fans);
          return { message: I18n.t(`Коллаб вышел огонь! Обменялись аудиториями. (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: I18n.t('Ты отказался. Может, потерял возможность?') };
        }
      }
    ]
  },
  {
    id: 'music_equipment_upgrade',
    category: 'music',
    title: I18n.t('Новое оборудование'),
    description: I18n.t('В магазине скидка на профессиональные наушники. Может, стоит вложиться?'),
    probabilityWeight: 30,
    cooldownDays: 50,
    condition: (s: any) => s.money > 150,
    choices: [
      {
        text: I18n.t('Купить ($150)'),
        condition: (s: any) => s.money >= 150,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -150, mood: 30 });
          _mgr.addSkillExp('mixing', 40);
          return { message: I18n.t('Отличные наушники! Теперь слышишь каждый нюанс. (+Опыт сведения)') };
        }
      },
      {
        text: I18n.t('Пока не нужно'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: I18n.t('Решил сэкономить. Может, позже.') };
        }
      }
    ]
  },
  {
    id: 'music_sample_pack',
    category: 'music',
    title: I18n.t('Бесплатные сэмплы'),
    description: I18n.t('Известный продюсер выложил крутой паки сэмплов бесплатно!'),
    probabilityWeight: 60,
    choices: [
      {
        text: I18n.t('Скачать!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15 });
          _mgr.addSkillExp('beatmaking', 20);
          return { message: I18n.t('Отличные сэмплы! Вдохновение на новые биты!') };
        }
      }
    ]
  },
  {
    id: 'music_vocal_sore',
    category: 'music',
    title: I18n.t('Болит горло'),
    description: I18n.t('После долгой сессии записи голос охрип. Врач советует не напрягать связки неделю.'),
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: I18n.t('Отдохнуть от записи'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 20 });
          return { message: I18n.t('Приходится делать перерыв. Обидно терять время...') };
        }
      }
    ]
  },
  {
    id: 'music_beat_stolen',
    category: 'music',
    title: I18n.t('Бит украли!'),
    description: I18n.t('Кто-то выложил твой бит под своим именем! Это плагиат!'),
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 500,
    choices: [
      {
        text: I18n.t('Публично обвинить вора'),
        effect: (_s: any, _mgr: any) => {
          if (_s.fans > 1000) {
            _mgr.applyActionEffects(0, { mood: 10, popularity: 2, stress: 10 });
            return { message: I18n.t('Фанаты поддержали тебя и завалили вора репортами. Справедливость!') };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, stress: 30 });
            return { message: I18n.t('Вор отрицает все. Не хватает доказательств и влияния...') };
          }
        }
      },
      {
        text: I18n.t('Забить'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -30, stress: 25 });
          return { message: I18n.t('Ты смирился. Но это жутко обидно и несправедливо.') };
        }
      }
    ]
  },
  {
    id: 'music_vintage_sample',
    category: 'music',
    title: I18n.t('Винтажный сэмпл'),
    description: I18n.t('Ты нашел старую виниловую пластинку. Звучит атмосферно! Можно сэмплировать?'),
    probabilityWeight: 30,
    cooldownDays: 40,
    choices: [
      {
        text: I18n.t('Сэмплировать!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 25 });
          _mgr.addSkillExp('beatmaking', 30);
          return { message: I18n.t('Получился очень оригинальный бит! (+Опыт битмейкинга)') };
        }
      }
    ]
  },

  // ==================== RELEASE/PLATFORM EVENTS ====================
  {
    id: 'release_viral_hit',
    category: 'release',
    title: I18n.t('Вирусный хит!'),
    description: I18n.t('Твой трек внезапно взорвался в стриминге! Алгоритмы подхватили его!'),
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Вау!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 1000 + Math.floor(Math.random() * 2000);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 50, popularity: 10, money: 300 });
          return { message: I18n.t(`Невероятный успех! Миллионы прослушиваний! (+${fans} Фанатов, +$300)`) };
        }
      }
    ]
  },
  {
    id: 'release_spotify_playlist',
    category: 'release',
    title: I18n.t('Попал в плейлист!'),
    description: I18n.t('Твой трек добавили в популярный плейлист на стриминге. Это хороший буст!'),
    probabilityWeight: 40,
    cooldownDays: 45,
    condition: (s: any) => s.fans > 500 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Отлично!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 200 + Math.floor(Math.random() * 300);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 30, popularity: 5, money: 100 });
          return { message: I18n.t(`Плейлист дал хороший прирост! (+${fans} Фанатов, +$100)`) };
        }
      }
    ]
  },
  {
    id: 'release_copyright_claim',
    category: 'release',
    title: I18n.t('Претензия по копирайту'),
    description: I18n.t('Кто-то заявил, что ты использовал его сэмпл без разрешения. Трек сняли с платформы!'),
    probabilityWeight: 20,
    cooldownDays: 70,
    condition: (s: any) => s.stage >= 2 && s.fans > 300,
    choices: [
      {
        text: I18n.t('Оспорить ($100)'),
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { money: -100, stress: 20 });
            return { message: I18n.t('Ты доказал свою правоту, но потратил деньги и нервы.') };
          } else {
            _mgr.applyActionEffects(0, { money: -100, mood: -30, stress: 30, popularity: -3 });
            _mgr.addFans(-100);
            return { message: I18n.t('Проиграл. Трек удалили, репутация подмочена.') };
          }
        }
      },
      {
        text: I18n.t('Принять и удалить'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -25, stress: 20 });
          _mgr.addFans(-50);
          return { message: I18n.t('Ты смирился и удалил трек. Обидно.') };
        }
      }
    ]
  },
  {
    id: 'release_platform_ban',
    category: 'release',
    title: I18n.t('Бан на платформе!'),
    description: I18n.t('Администрация платформы забанила твой аккаунт за нарушение правил. Твоя музыка исчезла!'),
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.stage >= 3 && s.fans > 800,
    choices: [
      {
        text: I18n.t('Сложный день...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 50, popularity: -10 });
          _mgr.addFans(-500);
          return { message: I18n.t('Огромный удар по карьере! Теряешь аудиторию и популярность.') };
        }
      }
    ]
  },
  {
    id: 'release_bad_reviews',
    category: 'release',
    title: I18n.t('Плохие отзывы'),
    description: 'Твой новый релиз получил волну негативных отзывов. Критики называют его "слабым".',
    probabilityWeight: 50,
    condition: (s: any) => s.fans > 400,
    choices: [
      {
        text: I18n.t('Принять критику'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 25, burnout: 10 });
          return { message: I18n.t('Больно, но может быть, они правы. Нужно работать лучше.') };
        }
      }
    ]
  },
  {
    id: 'release_remix_offer',
    category: 'release',
    title: I18n.t('Предложение ремикса'),
    description: I18n.t('Известный диджей хочет сделать ремикс на твой трек!'),
    probabilityWeight: 25,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 800 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Согласиться!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 300 + Math.floor(Math.random() * 400);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 30, popularity: 5, money: 150 });
          return { message: I18n.t(`Ремикс вышел огонь! (+${fans} Фанатов, +$150)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: I18n.t('Ты отказался. Надеешься, что это правильное решение.') };
        }
      }
    ]
  },
  {
    id: 'release_album_milestone',
    category: 'release',
    title: I18n.t('Рубеж прослушиваний'),
    description: I18n.t('Твой альбом преодолел 1 миллион прослушиваний! Платформа выплачивает бонус.'),
    probabilityWeight: 10,
    cooldownDays: 100,
    condition: (s: any) => s.fans > 3000 && s.stage >= 4,
    choices: [
      {
        text: I18n.t('Невероятно!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 40, money: 500, popularity: 8 });
          return { message: I18n.t('Миллион прослушиваний! Это успех! (+$500, +Популярность)') };
        }
      }
    ]
  },
  {
    id: 'release_feature_request',
    category: 'release',
    title: I18n.t('Запрос на фит'),
    description: I18n.t('Начинающий артист просит тебя сделать фит на его треке. Обещает заплатить.'),
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.fans > 600 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Согласиться (-50 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 80, mood: 15, popularity: 2 });
          _mgr.addSkillExp('flow', 20);
          return { message: I18n.t('Записал фит. Заработал $80 и опыт.') };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: I18n.t('Ты отказался. Сейчас не до этого.') };
        }
      }
    ]
  },

  // ==================== MEDIA EVENTS ====================
  {
    id: 'media_twitter_beef',
    category: 'media',
    title: I18n.t('Биф в соцсетях'),
    description: 'Какой-то местный ноунейм рэпер назвал твои треки "пластиком" в комментариях. Подписчики ждут реакции.',
    probabilityWeight: 50,
    cooldownDays: 25,
    condition: (s: any) => s.fans > 500 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Ответить жестким панчем'),
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.text.level > 3 || Math.random() > 0.4) {
            const fans = Math.floor(_s.fans * 0.05);
            _mgr.addFans(fans);
            _mgr.applyActionEffects(0, { mood: 15, popularity: 2 });
            return { message: I18n.t(`Развалил по фактам! Люди оценили панч. (+${fans} фанатов)`) };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, popularity: -2, stress: 15 });
            return { message: I18n.t('Твой ответ оказался кринжовым. Над тобой смеются в комментах.') };
          }
        }
      },
      {
        text: I18n.t('Проигнорировать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { stress: -5 });
          return { message: I18n.t('Ты выше этого. Хейтеры злятся, что их не замечают.') };
        }
      }
    ]
  },
  {
    id: 'media_meme',
    category: 'media',
    title: I18n.t('Случайный мем'),
    description: I18n.t('Кто-то сделал мем со звуком из твоего старого трека. Видео собирает лайки в ТикТоке!'),
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => StageProgression.getStageLevel(s.fans) >= 2,
    choices: [
      {
        text: I18n.t('По кайфу!'),
        effect: (_s: any, _mgr: any) => {
          const gainedFans = 300 + Math.floor(Math.random() * 500);
          _mgr.addFans(gainedFans);
          _mgr.applyActionEffects(0, { popularity: 5, mood: 20 });
          return { message: I18n.t(`Бесплатное промо! Вирусность принесла ${gainedFans} новых фанатов!`) };
        }
      }
    ]
  },
  {
    id: 'media_interview_request',
    category: 'media',
    title: I18n.t('Запрос на интервью'),
    description: I18n.t('Местный блогер хочет взять у тебя интервью для своего канала.'),
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 400 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Дать интервью (-30 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 20, popularity: 3 });
          const fans = 100 + Math.floor(Math.random() * 150);
          _mgr.addFans(fans);
          return { message: I18n.t(`Интервью привлекло внимание! (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: I18n.t('Блогер обиделся. Может, потерял возможность?') };
        }
      }
    ]
  },
  {
    id: 'media_radio_play',
    category: 'media',
    title: I18n.t('Крутят на радио!'),
    description: I18n.t('Твой трек начали крутить на местной радиостанции! Это большой прорыв!'),
    probabilityWeight: 15,
    cooldownDays: 70,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Невероятно!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 400 + Math.floor(Math.random() * 600);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 40, popularity: 8, money: 200 });
          return { message: I18n.t(`Радио принесло огромный охват! (+${fans} Фанатов, +$200)`) };
        }
      }
    ]
  },
  {
    id: 'media_haters_attack',
    category: 'media',
    title: I18n.t('Атака хейтеров'),
    description: I18n.t('Группа хейтеров координированно атакует твои страницы негативом и фейковыми аккаунтами.'),
    probabilityWeight: 30,
    cooldownDays: 40,
    condition: (s: any) => s.fans > 700 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Игнорировать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 25 });
          _mgr.addFans(-30);
          return { message: I18n.t('Ты проигнорировал, но это все равно неприятно. (-30 Фанатов)') };
        }
      }
    ]
  },

  // ==================== CLIP EVENTS ====================
  {
    id: 'clip_viral',
    category: 'clip',
    title: I18n.t('Клип стал вирусным!'),
    description: I18n.t('Твой клип собрал миллионы просмотров за ночь! Алгоритмы Ютуба тебя полюбили!'),
    probabilityWeight: 10,
    cooldownDays: 90,
    condition: (s: any) => s.stage >= 3 && s.fans > 1200,
    choices: [
      {
        text: I18n.t('Вау!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 2000 + Math.floor(Math.random() * 3000);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 50, popularity: 15, money: 500 });
          return { message: I18n.t(`Невероятный успех! (+${fans} Фанатов, +$500 от монетизации)`) };
        }
      }
    ]
  },
  {
    id: 'clip_low_budget_charm',
    category: 'clip',
    title: I18n.t('Андерграундное признание'),
    description: 'Твой низкобюджетный клип признали "честным и настоящим". Андерграунд тебя любит!',
    probabilityWeight: 40,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2 && s.fans > 300 && s.fans < 2000,
    choices: [
      {
        text: I18n.t('Приятно!'),
        effect: (_s: any, _mgr: any) => {
          const fans = 150 + Math.floor(Math.random() * 200);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 25, popularity: 3 });
          return { message: I18n.t(`Аутентичность ценится! (+${fans} Фанатов)`) };
        }
      }
    ]
  },
  {
    id: 'clip_copyright_music',
    category: 'clip',
    title: I18n.t('Проблема с музыкой в клипе'),
    description: I18n.t('Видеоплатформа сняла твой клип с публикации из-за использования чужого бита. Нужно переснимать!'),
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.stage >= 2 && s.fans > 400,
    choices: [
      {
        text: I18n.t('Оспорить'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 30 });
          return { message: I18n.t('Процесс оспаривания занял кучу времени и нервов.') };
        }
      }
    ]
  },
  {
    id: 'clip_director_offer',
    category: 'clip',
    title: I18n.t('Предложение режиссера'),
    description: I18n.t('Талантливый режиссер хочет снять для тебя клип бесплатно, для своего портфолио!'),
    probabilityWeight: 20,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 800 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Согласиться!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: 30, popularity: 5 });
          const fans = 300 + Math.floor(Math.random() * 400);
          _mgr.addFans(fans);
          return { message: I18n.t(`Клип получился шикарным! (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: I18n.t('Отказался. Надеешься, не пожалеешь.') };
        }
      }
    ]
  },

  // ==================== CONCERT EVENTS ====================
  {
    id: 'concert_sold_out',
    category: 'concert',
    title: I18n.t('Аншлаг!'),
    description: I18n.t('Твой концерт полностью распродан! Все билеты раскуплены за несколько дней!'),
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 2000 && s.stage >= 4,
    choices: [
      {
        text: I18n.t('Невероятно!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, popularity: 10, money: 800 });
          return { message: I18n.t('Аншлаг! Ты на вершине! (+$800, +Популярность)') };
        }
      }
    ]
  },
  {
    id: 'concert_technical_failure',
    category: 'concert',
    title: I18n.t('Технический сбой'),
    description: I18n.t('На концерте отключился звук. Пришлось импровизировать с акапелло!'),
    probabilityWeight: 30,
    cooldownDays: 50,
    condition: (s: any) => s.stage >= 3 && s.fans > 500,
    choices: [
      {
        text: I18n.t('Продолжить шоу'),
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.performance.level >= 4) {
            _mgr.applyActionEffects(50, { mood: 30, popularity: 5 });
            _mgr.addFans(100);
            return { message: I18n.t('Ты справился! Публика оценила твой профессионализм!') };
          } else {
            _mgr.applyActionEffects(50, { mood: -30, stress: 40 });
            _mgr.addFans(-50);
            return { message: I18n.t('Было неловко. Часть публики ушла разочарованной.') };
          }
        }
      }
    ]
  },
  {
    id: 'concert_fight_crowd',
    category: 'concert',
    title: I18n.t('Драка в толпе'),
    description: I18n.t('На твоем концерте завязалась драка. Охрана пытается разнять, но шоу остановилось.'),
    probabilityWeight: 25,
    cooldownDays: 70,
    condition: (s: any) => s.fans > 1000 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Успокоить толпу'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: -15, stress: 25 });
          return { message: I18n.t('Ты остановил драку словами. Концерт продолжился, но вайб был сбит.') };
        }
      }
    ]
  },
  {
    id: 'concert_after_party',
    category: 'concert',
    title: I18n.t('Афтепати'),
    description: I18n.t('После концерта тебя зовут на афтепати с другими артистами. Будут важные люди!'),
    probabilityWeight: 40,
    cooldownDays: 30,
    condition: (s: any) => s.stage >= 3 && s.fans > 700,
    choices: [
      {
        text: I18n.t('Пойти (-40 Энергии, -$50)'),
        condition: (s: any) => s.money >= 50,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { money: -50, mood: 30, stress: -20, burnout: -15 });
          _mgr.addFans(80);
          return { message: I18n.t('Отличный вечер! Нашел новые связи и расслабился.') };
        }
      },
      {
        text: I18n.t('Отдохнуть дома'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -10 });
          return { message: I18n.t('Ты отдохнул. Может, упустил возможности, но сохранил силы.') };
        }
      }
    ]
  },
  {
    id: 'concert_fan_gift',
    category: 'concert',
    title: I18n.t('Подарок от фаната'),
    description: I18n.t('Фанат подарил тебе дорогое оборудование для записи! Он верит в тебя!'),
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 4,
    choices: [
      {
        text: I18n.t('Спасибо!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 40 });
          _mgr.addSkillExp('mixing', 50);
          return { message: I18n.t('Невероятно трогательный момент! Новое оборудование поднимет качество треков!') };
        }
      }
    ]
  },

  // ==================== TOUR EVENTS ====================
  {
    id: 'tour_bus_breakdown',
    category: 'tour',
    title: I18n.t('Поломка автобуса'),
    description: I18n.t('Турбоус сломался посреди трассы. Следующий концерт под угрозой срыва!'),
    probabilityWeight: 40,
    cooldownDays: 50,
    condition: (s: any) => s.stage >= 4 && s.fans > 1500,
    choices: [
      {
        text: I18n.t('Оплатить ремонт ($200)'),
        condition: (s: any) => s.money >= 200,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -200, stress: 20 });
          return { message: I18n.t('Ремонт обошелся дорого, но концерт состоялся.') };
        }
      },
      {
        text: I18n.t('Отменить концерт'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 30, popularity: -5 });
          _mgr.addFans(-200);
          return { message: I18n.t('Пришлось отменить. Фанаты расстроены, деньги потеряны.') };
        }
      }
    ]
  },
  {
    id: 'tour_city_love',
    category: 'tour',
    title: I18n.t('Любовь города'),
    description: I18n.t('В этом городе ты неожиданно популярен! Фанаты встречают тебя у отеля!'),
    probabilityWeight: 50,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 4,
    choices: [
      {
        text: I18n.t('Пообщаться с фанатами'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 30, popularity: 3 });
          const fans = 200 + Math.floor(Math.random() * 300);
          _mgr.addFans(fans);
          return { message: I18n.t(`Отличная энергия! Местные полюбили тебя! (+${fans} Фанатов)`) };
        }
      }
    ]
  },
  {
    id: 'tour_exhaustion',
    category: 'tour',
    title: I18n.t('Истощение от тура'),
    description: I18n.t('Концерты каждый день, разные города, мало сна. Ты на грани выгорания.'),
    probabilityWeight: 70,
    condition: (s: any) => s.stage >= 4 && s.burnout > 50,
    choices: [
      {
        text: I18n.t('Продолжать тур'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -30, stress: 30, burnout: 20 });
          return { message: I18n.t('Ты продолжаешь, но чувствуешь, что скоро сломаешься...') };
        }
      },
      {
        text: I18n.t('Взять перерыв (потерять $300)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -300, mood: 20, stress: -30, burnout: -25 });
          return { message: I18n.t('Отменил несколько концертов. Потерял деньги, но восстановил здоровье.') };
        }
      }
    ]
  },
  {
    id: 'tour_new_city_collab',
    category: 'tour',
    title: I18n.t('Коллаб в новом городе'),
    description: I18n.t('Местный артист предлагает сделать совместный трек. Это может расширить аудиторию!'),
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage >= 4 && s.fans > 1000,
    choices: [
      {
        text: I18n.t('Согласиться (-60 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { mood: 20, popularity: 4 });
          const fans = 300 + Math.floor(Math.random() * 500);
          _mgr.addFans(fans);
          return { message: I18n.t(`Коллаб с местным артистом привлек его аудиторию! (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: I18n.t('Слишком устал для коллабов. Сохранил силы.') };
        }
      }
    ]
  },

  // ==================== MORE SOCIAL/RELATIONSHIP EVENTS ====================
  {
    id: 'social_old_friend',
    category: 'social',
    title: I18n.t('Старый друг'),
    description: I18n.t('Друг детства написал тебе. Вы не общались годами. Он гордится твоим успехом!'),
    probabilityWeight: 30,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 500,
    choices: [
      {
        text: I18n.t('Встретиться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 30, stress: -20 });
          return { message: I18n.t('Приятная встреча. Хорошо вспомнить, откуда начинал.') };
        }
      }
    ]
  },
  {
    id: 'social_family_proud',
    category: 'social',
    title: I18n.t('Гордость семьи'),
    description: I18n.t('Родители наконец признали, что гордятся твоими достижениями в музыке!'),
    probabilityWeight: 20,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Спасибо!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, stress: -30, burnout: -20 });
          return { message: I18n.t('Это значит больше, чем все лайки в мире. (+Настроение, -Стресс, -Выгорание)') };
        }
      }
    ]
  },
  {
    id: 'social_relationship_breakup',
    category: 'social',
    title: I18n.t('Разрыв отношений'),
    description: I18n.t('Твоя вторая половинка не выдержала твоего график и постоянной занятости. Расстались.'),
    probabilityWeight: 20,
    cooldownDays: 100,
    condition: (s: any) => s.stage >= 3 && s.burnout > 60,
    choices: [
      {
        text: I18n.t('Тяжело...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 40, burnout: 15 });
          return { message: I18n.t('Музыка требует жертв. Но это больно...') };
        }
      }
    ]
  },
  {
    id: 'social_new_friendship',
    category: 'social',
    title: I18n.t('Новая дружба'),
    description: I18n.t('Ты подружился с другим артистом на вечеринке. У вас схожие взгляды и вайб!'),
    probabilityWeight: 40,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 400 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Круто!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 25, stress: -15 });
          return { message: I18n.t('Приятно найти единомышленника в этой индустрии!') };
        }
      }
    ]
  },
  {
    id: 'social_fan_meetup',
    category: 'social',
    title: I18n.t('Встреча с фанатом'),
    description: I18n.t('Фанат случайно узнал тебя на улице и попросил сфоткаться. Он светится от счастья!'),
    probabilityWeight: 60,
    cooldownDays: 15,
    condition: (s: any) => s.fans > 300 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Сфоткаться!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(10, { mood: 20, popularity: 1 });
          return { message: I18n.t('Приятно! Это напоминает, зачем ты всё это делаешь.') };
        }
      }
    ]
  },
  {
    id: 'social_jealousy',
    category: 'social',
    title: I18n.t('Зависть друзей'),
    description: I18n.t('Старые друзья начали завидовать твоему успеху. Атмосфера стала напряженной.'),
    probabilityWeight: 35,
    cooldownDays: 45,
    condition: (s: any) => s.fans > 1000 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Попытаться сохранить дружбу'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: -10, stress: 20 });
          return { message: I18n.t('Ты пытаешься, но чувствуешь, что отдаляешься...') };
        }
      }
    ]
  },
  {
    id: 'social_mentor_advice',
    category: 'social',
    title: I18n.t('Совет старшего'),
    description: I18n.t('Опытный артист дал тебе ценные советы о том, как выжить в индустрии.'),
    probabilityWeight: 25,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 600 && s.stage >= 2,
    choices: [
      {
        text: I18n.t('Послушать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -20, burnout: -15 });
          _mgr.addSkillExp('promotion', 30);
          return { message: I18n.t('Мудрые слова. Это поможет избежать ошибок! (+Опыт промо)') };
        }
      }
    ]
  },

  // ==================== MORE BURNOUT EVENTS ====================
  {
    id: 'burnout_panic_attack',
    category: 'burnout',
    title: I18n.t('Паническая атака'),
    description: I18n.t('Сердце бешено колотится. Тебе кажется, что у тебя ничего не выйдет, что жизнь проносится мимо...'),
    probabilityWeight: 90,
    cooldownDays: 10,
    condition: (s: any) => s.burnout > 70 || s.stress > 80,
    choices: [
      {
        text: I18n.t('Дышать... просто дышать...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -40, stress: 10 });
          return { message: I18n.t('Приступ прошел, но ты полностью истощен. Работать невозможно.') };
        }
      },
      {
        text: I18n.t('К психотерапевту ($100)'),
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -100, burnout: -25, stress: -40 });
          return { message: I18n.t('Специалист помог тебе успокоиться и расставить приоритеты.') };
        }
      }
    ]
  },
  {
    id: 'burnout_depression',
    category: 'burnout',
    title: I18n.t('Депрессия'),
    description: I18n.t('После долгого перегруза сложно начать день. Даже музыка временно кажется далекой...'),
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.burnout > 75 && s.mood < 30,
    choices: [
      {
        text: I18n.t('Пережить это'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -30, burnout: 10 });
          return { message: I18n.t('Тяжелый день. Надеешься, что завтра будет легче...') };
        }
      }
    ]
  },
  {
    id: 'burnout_insomnia',
    category: 'burnout',
    title: I18n.t('Бессонница'),
    description: I18n.t('Ты не можешь заснуть уже третью ночь подряд. Мысли крутятся в голове...'),
    probabilityWeight: 70,
    cooldownDays: 15,
    condition: (s: any) => s.stress > 70 || s.burnout > 65,
    choices: [
      {
        text: I18n.t('Принять снотворное ($15)'),
        condition: (s: any) => s.money >= 15,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -15, stress: -15, mood: -5 });
          return { message: I18n.t('Ты заснул, но сон был тяжелым и не восстанавливающим.') };
        }
      },
      {
        text: I18n.t('Не спать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: -25, stress: 20, burnout: 15 });
          return { message: I18n.t('Ты провел ночь без сна. Утром чувствуешь себя зомби.') };
        }
      }
    ]
  },
  {
    id: 'burnout_lack_motivation',
    category: 'burnout',
    title: I18n.t('Потеря мотивации'),
    description: I18n.t('Зачем ты вообще этим занимаешься? Кажется, все бессмысленно...'),
    probabilityWeight: 60,
    cooldownDays: 25,
    condition: (s: any) => s.burnout > 60 && s.mood < 40,
    choices: [
      {
        text: I18n.t('Вспомнить свою мечту'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { mood: 20, stress: -15, burnout: -10 });
            return { message: I18n.t('Ты вспомнил, почему начинал. Вспыхнула искра!') };
          } else {
            _mgr.applyActionEffects(0, { mood: -15, burnout: 10 });
            return { message: I18n.t('Даже воспоминания не помогают. Все кажется далеким...') };
          }
        }
      }
    ]
  },
  {
    id: 'burnout_physical_exhaustion',
    category: 'burnout',
    title: I18n.t('Физическое истощение'),
    description: I18n.t('Тело отказывается слушаться. Каждое движение дается с трудом.'),
    probabilityWeight: 50,
    cooldownDays: 20,
    condition: (s: any) => s.burnout > 80,
    choices: [
      {
        text: I18n.t('Взять больничный'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -20, burnout: -30, money: -50 });
          return { message: I18n.t('Ты взял перерыв. Потерял деньги, но восстановился.') };
        }
      }
    ]
  },

  // ==================== MORE RARE EVENTS ====================
  {
    id: 'rare_legendary_feat',
    category: 'rare_pos',
    title: I18n.t('Взгляд Легенды'),
    description: I18n.t('Известный продюсер услышал твой трек и предлагает скинуть куплет для его альбома!'),
    probabilityWeight: 3, 
    cooldownDays: 999,
    condition: (s: any) => StageProgression.getStageLevel(s.fans) >= 3,
    choices: [
      {
        text: I18n.t('Конечно! (Потратить 80 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          if (_s.energy < 80) return { message: I18n.t('Не хватило энергии записать достойный парт...'), dismiss: false };
          _mgr.applyActionEffects(80, { mood: 50, popularity: 20 });
          _mgr.addFans(5000);
          return { message: I18n.t('Ты выдал лучший парт в своей жизни! Это исторический момент! (+5000 Фанатов)') };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20 });
          return { message: I18n.t('Ты отказался. Все в шоке. Может зря...') };
        }
      }
    ]
  },
  {
    id: 'rare_label_contract',
    category: 'rare_pos',
    title: I18n.t('Контракт с лейблом!'),
    description: I18n.t('Крупный лейбл предлагает контракт! Это может изменить твою карьеру!'),
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 3000 && s.stage >= 4,
    choices: [
      {
        text: I18n.t('Подписать контракт'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 60, popularity: 20, money: 2000 });
          _mgr.addFans(8000);
          return { message: I18n.t('Ты теперь часть большой семьи! Карьера взлетела! (+8000 Фанатов, +$2000)') };
        }
      },
      {
        text: I18n.t('Остаться независимым'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20 });
          return { message: I18n.t('Ты выбрал свободу. Независимость дорогого стоит.') };
        }
      }
    ]
  },
  {
    id: 'rare_award_nomination',
    category: 'rare_pos',
    title: I18n.t('Номинация на премию!'),
    description: I18n.t('Твой трек номинирован на престижную музыкальную премию! Это огромная честь!'),
    probabilityWeight: 8,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 5000 && s.stage >= 4,
    choices: [
      {
        text: I18n.t('Невероятно!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, popularity: 15, money: 300 });
          const fans = 2000 + Math.floor(Math.random() * 3000);
          _mgr.addFans(fans);
          return { message: I18n.t(`Даже номинация - это успех! Медиа освещение принесло огромный буст! (+${fans} Фанатов)`) };
        }
      }
    ]
  },
  {
    id: 'rare_scammer',
    category: 'rare_neg',
    title: I18n.t('Фейковый промоутер'),
    description: I18n.t('Человек пообещал устроить тебе тур по стране, взял предоплату и исчез.'),
    probabilityWeight: 5,
    cooldownDays: 100,
    condition: (s: any) => s.money > 1000 && StageProgression.getStageLevel(s.fans) >= 2,
    choices: [
      {
        text: I18n.t('Блин...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -500, mood: -50, stress: 40 });
          return { message: I18n.t('Тебя кинули на бабки ($500). Обидно до жути.') };
        }
      }
    ]
  },
  {
    id: 'rare_health_crisis',
    category: 'rare_neg',
    title: I18n.t('Проблемы со здоровьем'),
    description: I18n.t('Врачи диагностировали серьезную проблему. Нужно срочное лечение!'),
    probabilityWeight: 3,
    cooldownDays: 999,
    condition: (s: any) => s.burnout > 85 || (s.stage >= 3 && s.day > 100),
    choices: [
      {
        text: I18n.t('Пройти лечение ($800)'),
        condition: (s: any) => s.money >= 800,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -800, mood: -30, stress: -40, burnout: -50 });
          return { message: I18n.t('Дорого, но здоровье важнее. Ты на пути к восстановлению.') };
        }
      },
      {
        text: I18n.t('Терпеть'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 50, burnout: 30 });
          return { message: I18n.t('Это было ошибкой. Состояние ухудшается...') };
        }
      }
    ]
  },
  {
    id: 'rare_betrayal',
    category: 'rare_neg',
    title: I18n.t('Предательство близкого'),
    description: I18n.t('Человек, которому ты доверял, слил твои неизданные треки конкурентам!'),
    probabilityWeight: 4,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 2000 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Шок...'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -60, stress: 50, popularity: -5 });
          _mgr.addFans(-300);
          return { message: I18n.t('Предательство ранит больнее, чем любая критика. (-300 Фанатов)') };
        }
      }
    ]
  },
  {
    id: 'rare_hacker_attack',
    category: 'rare_neg',
    title: I18n.t('Взлом аккаунтов'),
    description: I18n.t('Хакеры взломали все твои аккаунты в соцсетях! Публикуют странные посты от твоего имени!'),
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: I18n.t('Восстановить контроль'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 50, popularity: -8 });
          _mgr.addFans(-500);
          return { message: I18n.t('Удалось вернуть аккаунты, но репутация серьезно пострадала. (-500 Фанатов)') };
        }
      }
    ]
  },

  // ==================== SOCIAL/RELATIONSHIP - Final entries ====================
  {
    id: 'social_friend_party',
    category: 'social',
    title: I18n.t('Тусовка'),
    description: I18n.t('Друзья зовут на крутую вечеринку. Будет много людей, может даже будущие коннекты.'),
    probabilityWeight: 40,
    cooldownDays: 15,
    choices: [
      {
        text: I18n.t('Идти тусоваться (-50 Энергии, -$30)'),
        condition: (s: any) => s.money >= 30,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: -30, mood: 30, stress: -30, burnout: -10 });
          return { message: I18n.t('Отлично отдохнул! Нашел пару полезных знакомств.') };
        }
      },
      {
        text: I18n.t('Остаться дома и писать музыку'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          _mgr.addSkillExp('beatmaking', 10);
          _mgr.addSkillExp('text', 10);
          return { message: I18n.t('Друзья обиделись, но ты хорошо поработал.') };
        }
      }
    ]
  },

  // ==================== УНИКАЛЬНЫЕ СОБЫТИЯ ДЛЯ КАЖДОГО ЭТАПА ====================

  // === ЭТАП 1: Школа и андерграунд ===
  {
    id: 'stage1_parents_ultimatum',
    category: 'school',
    title: I18n.t('Ультиматум родителей'),
    description: I18n.t('Мама поставила ультиматум: либо ты сдаёшь экзамены на 4-5, либо она запрещает тебе пользоваться компьютером для музыки.'),
    probabilityWeight: 40,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 1 && s.examsPassed === 0 && s.studyReadiness < 50 && s.day > 20,
    choices: [
      {
        text: I18n.t('Договориться: буду учиться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 20, stress: -15, mood: 10 });
          return { message: I18n.t('Ты пообещал учиться. Мама довольна. Нужно соответствовать. (+Учёба, -Стресс)') };
        }
      },
      {
        text: I18n.t('Отстоять себя'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { mood: 15, stress: 20 });
            return { message: I18n.t('Ты объяснил свою позицию. Родители смягчились, но напряжение осталось.') };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, stress: 30, money: -30 });
            return { message: I18n.t('Конфликт вышел жёстким. Мама неделю не разговаривала. (-Деньги на еду)') };
          }
        }
      }
    ]
  },
  {
    id: 'stage1_first_beat_sale',
    category: 'music',
    title: I18n.t('Первая продажа бита'),
    description: I18n.t('Незнакомец в интернете готов купить твой бит за skromnyye деньги. Всего $20, но это первые деньги с музыки!'),
    probabilityWeight: 50,
    cooldownDays: 40,
    condition: (s: any) => s.stage === 1 && s.skills.beatmaking.level >= 2,
    choices: [
      {
        text: I18n.t('Продать за $20'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 20, mood: 30 });
          return { message: I18n.t('Первые деньги с музыки! Это доказывает, что ты можешь зарабатывать на этом! (+$20)') };
        }
      },
      {
        text: I18n.t('Торговаться за $40'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.4) {
            _mgr.applyActionEffects(0, { money: 40, mood: 35 });
            return { message: I18n.t('Согласился на $40! Первая продажа по хорошей цене! (+$40)') };
          } else {
            _mgr.applyActionEffects(0, { mood: -5 });
            return { message: I18n.t('Покупатель ушёл. Не согласился на $40. Может, прогнул...') };
          }
        }
      }
    ]
  },
  {
    id: 'stage1_underground_cypher',
    category: 'school',
    title: I18n.t('Дворовый сайфер'),
    description: I18n.t('Ребята собрались во дворе на сайфер. Пара местных MC, бит из телефона. Тебя зовут прочитать.'),
    probabilityWeight: 35,
    cooldownDays: 30,
    condition: (s: any) => s.stage === 1 && s.skills.flow.level >= 1,
    choices: [
      {
        text: I18n.t('Зачитать!'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 20 });
          _mgr.addSkillExp('flow', 30);
          _mgr.addSkillExp('performance', 20);
          const fans = 5 + Math.floor(Math.random() * 15);
          _mgr.addFans(fans);
          return { message: I18n.t(`Дворовые зауважали! Несколько человек попросили ссылку на треки. (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Понаблюдать'),
        effect: (_s: any, _mgr: any) => {
          _mgr.addSkillExp('flow', 10);
          return { message: I18n.t('Ты наблюдал и учился. Лучше понял, как надо читать.') };
        }
      }
    ]
  },

  // === ЭТАП 2: Первая квартира, локальная сцена ===
  {
    id: 'stage2_rent_crisis',
    category: 'daily',
    title: I18n.t('Хозяин торопит с арендой'),
    description: I18n.t('Хозяин квартиры звонит в третий раз за неделю. Аренда просрочена, он угрожает выселением.'),
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.stage === 2 && s.money < 150 && s.livingCostDebt > 0,
    choices: [
      {
        text: I18n.t('Отдать всё ($100)'),
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -100, stress: 20, mood: -10 });
          return { message: I18n.t('Заплатил. Едва сводишь концы с концами. (-$100, +Стресс)') };
        }
      },
      {
        text: I18n.t('Попросить отсрочку'),
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { stress: 15 });
            return { message: I18n.t('Хозяин дал ещё неделю. Нужно срочно заработать.') };
          } else {
            _mgr.applyActionEffects(0, { stress: 40, mood: -25 });
            return { message: I18n.t('Хозяин сильно недоволен и требует срочно решить вопрос. Паника!') };
          }
        }
      }
    ]
  },
  {
    id: 'stage2_local_club_invite',
    category: 'music',
    title: I18n.t('Приглашение в клуб'),
    description: I18n.t('Владелец местного клуба слышал о тебе и предлагает выступить на разогреве. Небольшой зал, 50-100 человек.'),
    probabilityWeight: 30,
    cooldownDays: 45,
    condition: (s: any) => s.stage === 2 && s.fans >= 200 && s.fans < 2000,
    choices: [
      {
        text: I18n.t('Выступить! (-50 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 80, mood: 30, popularity: 4 });
          const fans = 40 + Math.floor(Math.random() * 60);
          _mgr.addFans(fans);
          _mgr.addSkillExp('performance', 50);
          return { message: I18n.t(`Небольшой зал, но огненное выступление! Все попросили имя. (+${fans} Фанатов, +$80)`) };
        }
      },
      {
        text: I18n.t('Отказаться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: I18n.t('Ты упустил шанс. Клуб позвал другого исполнителя.') };
        }
      }
    ]
  },

  // === ЭТАП 3: Городская звезда ===
  {
    id: 'stage3_tv_show_invite',
    category: 'media',
    title: I18n.t('Приглашение на ТВ-шоу'),
    description: 'Продюсер регионального ТВ хочет снять о тебе сюжет в рубрике "Молодые таланты". Это выход на массовую аудиторию!',
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 3 && s.fans >= 2000,
    choices: [
      {
        text: I18n.t('Согласиться'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 30, popularity: 8 });
          const fans = 500 + Math.floor(Math.random() * 700);
          _mgr.addFans(fans);
          return { message: I18n.t(`Сюжет вышел на региональном ТВ! Тебя увидели тысячи людей. (+${fans} Фанатов)`) };
        }
      },
      {
        text: I18n.t('Привести стилиста ($80)'),
        condition: (s: any) => s.money >= 80,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { money: -80, mood: 35, popularity: 12 });
          const fans = 900 + Math.floor(Math.random() * 600);
          _mgr.addFans(fans);
          return { message: I18n.t(`Образ был идеальным! Тебя запомнили. (+${fans} Фанатов, +Популярность)`) };
        }
      }
    ]
  },
  {
    id: 'stage3_producer_deal',
    category: 'music',
    title: I18n.t('Предложение от продюсера'),
    description: I18n.t('Известный в городе продюсер предлагает взять тебя под крыло. Он обещает доступ к топовой студии и контактам.'),
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.stage === 3 && s.fans >= 3000,
    choices: [
      {
        text: I18n.t('Подписать соглашение (30% от дохода)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 30, popularity: 10 });
          _mgr.addFans(1000);
          _mgr.addSkillExp('promotion', 60);
          return { message: I18n.t('Продюсер открыл двери. Карьера резко пошла вверх! (+1000 Фанатов)') };
        }
      },
      {
        text: I18n.t('Остаться независимым'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15, stress: 10 });
          _mgr.addSkillExp('promotion', 20);
          return { message: I18n.t('Ты отказался. Независимость ценна, но путь будет тяжелее.') };
        }
      }
    ]
  },

  // === ЭТАП 4: Почти легенда ===
  {
    id: 'stage4_bad_contract_problem',
    category: 'rare_neg',
    title: I18n.t('Претензия от лейбла'),
    description: I18n.t('Лейбл заявляет, что ты нарушил условия контракта. Юристы требуют $1500 или права на 5 твоих треков.'),
    probabilityWeight: 15,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 4 && s.fans >= 10000,
    choices: [
      {
        text: I18n.t('Заплатить ($1500)'),
        condition: (s: any) => s.money >= 1500,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -1500, stress: 30, mood: -20 });
          return { message: I18n.t('Дорогой урок. Надо внимательнее читать контракты. (-$1500)') };
        }
      },
      {
        text: I18n.t('Нанять адвоката ($400)'),
        condition: (s: any) => s.money >= 400,
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.45) {
            _mgr.applyActionEffects(0, { money: -400, mood: 15, stress: 20 });
            return { message: I18n.t('Адвокат выиграл! Ты освободился от претензий. (-$400)') };
          } else {
            _mgr.applyActionEffects(0, { money: -400, mood: -30, popularity: -5, stress: 40 });
            return { message: I18n.t('Суд проигран. Репутация подмочена, деньги потрачены. (-$400, -Популярность)') };
          }
        }
      }
    ]
  },
  {
    id: 'stage4_national_feature_request',
    category: 'music',
    title: I18n.t('Запрос от топ-артиста'),
    description: I18n.t('Известный на федеральном уровне артист видел твои концерты и предлагает совместный трек для своего альбома.'),
    probabilityWeight: 10,
    cooldownDays: 100,
    condition: (s: any) => s.stage === 4 && s.fans >= 15000,
    choices: [
      {
        text: I18n.t('Записать фит (-70 Энергии)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(70, { mood: 50, popularity: 15, money: 500 });
          const fans = 3000 + Math.floor(Math.random() * 5000);
          _mgr.addFans(fans);
          return { message: I18n.t(`Трек попал в чарты! Аудитория топ-артиста стала твоей. (+${fans} Фанатов, +$500)`) };
        }
      },
      {
        text: I18n.t('Отказаться (условия не устраивают)'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 10 });
          return { message: I18n.t('Ты отказался. Индустрия удивлена. Может, пожалеешь...') };
        }
      }
    ]
  },

  // === ЭТАП 5: Легенда ===
  {
    id: 'stage5_hall_of_fame',
    category: 'rare_pos',
    title: I18n.t('Зал Славы'),
    description: I18n.t('Тебя вносят в Зал Музыкальной Slavы страны. Это историческое признание. Вся индустрия celebrирует!'),
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 5 && s.fans >= 70000,
    choices: [
      {
        text: I18n.t('Принять награду'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 80, popularity: 25, money: 3000 });
          _mgr.addFans(15000);
          return { message: I18n.t('ЛЕГЕНДА. Твоё имя теперь в истории музыки навсегда. (+15000 Фанатов, +$3000)') };
        }
      }
    ]
  },
  {
    id: 'stage5_mentoring_artist',
    category: 'social',
    title: I18n.t('Наставничество'),
    description: I18n.t('Молодой артист просит тебя стать его ментором. Ты видишь в нём себя 10 лет назад.'),
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 5,
    choices: [
      {
        text: I18n.t('Взять под крыло'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 40, popularity: 5, burnout: -15 });
          return { message: I18n.t('Наставничество даёт смысл. Ты передаёшь знания и чувствуешь себя нужным.') };
        }
      },
      {
        text: I18n.t('Отказаться — нет времени'),
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { stress: -5 });
          return { message: I18n.t('Ты слишком занят. Может, позже.') };
        }
      }
    ]
  }
];

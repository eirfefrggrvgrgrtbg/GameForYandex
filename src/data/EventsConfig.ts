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
    title: 'Школьные разборки',
    description: 'Старшеклассники снова докопались до тебя из-за того, что ты "рэпер". Требуют отдать деньги на обед.',
    probabilityWeight: 80,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: 'Отдать деньги ($10)',
        condition: (s: any) => s.money >= 10,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -10, stress: 10, mood: -10 });
          return { message: 'Ты отдал деньги. Унизительно, но зато без синяков.' };
        }
      },
      {
        text: 'Послать их подальше',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(10, { mood: 15, stress: -5 });
            return { message: 'Ты ответил так дерзко, что они отстали. Уважение! (+Настроение)' };
          } else {
            _mgr.applyActionEffects(20, { mood: -20, energy: -30, stress: 20 });
            return { message: 'Завязалась драка. Тебе наваляли. (-Энергия, -Настроение)' };
          }
        }
      }
    ]
  },
  {
    id: 'school_inspiration',
    category: 'school',
    title: 'Скучный урок',
    description: 'На уроке математики невероятно скучно. Внезапно в голову приходит гениальная строчка для трека.',
    probabilityWeight: 100,
    condition: (s: any) => s.stage === 1 && s.mood > 30,
    choices: [
      {
        text: 'Записать текст в тетрадь',
        effect: (_s: any, _mgr: any) => {
          _mgr.addSkillExp('text', 20);
          _mgr.applyActionEffects(0, { studyReadiness: -10, mood: 10 });
          return { message: 'Ты забил на урок, зато придумал крутые панчи. (+Опыт текста, -Учеба)' };
        }
      },
      {
        text: 'Слушать учителя',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 15, stress: 5 });
          return { message: 'Ты подавил вдохновение и попытался понять логарифмы. (+Учеба)' };
        }
      }
    ]
  },
  {
    id: 'school_teacher_praise',
    category: 'school',
    title: 'Похвала учителя',
    description: 'Учитель литературы отметил твои эссе. "У тебя отличный стиль письма", - сказала она перед всем классом.',
    probabilityWeight: 70,
    condition: (s: any) => s.stage === 1 && s.studyReadiness > 60,
    choices: [
      {
        text: 'Спасибо!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          _mgr.addSkillExp('text', 15);
          return { message: 'Приятно! Это вдохновило тебя больше работать над текстами.' };
        }
      }
    ]
  },
  {
    id: 'school_rap_battle_challenge',
    category: 'school',
    title: 'Батл на переменке',
    description: 'Одноклассник вызывает тебя на импровизированный рэп-батл прямо в коридоре. Собралась толпа!',
    probabilityWeight: 50,
    cooldownDays: 25,
    condition: (s: any) => s.stage === 1 && s.skills.flow.level >= 2,
    choices: [
      {
        text: 'Принять вызов!',
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.flow.level >= 3 || Math.random() > 0.4) {
            _mgr.applyActionEffects(20, { mood: 30, popularity: 3 });
            _mgr.addFans(30);
            _mgr.addSkillExp('flow', 25);
            return { message: 'Ты разорвал! Весь класс записывает твой Instagram. (+30 Фанатов)' };
          } else {
            _mgr.applyActionEffects(20, { mood: -25, stress: 20 });
            return { message: 'Ты споткнулся на панче. Всем было неловко...' };
          }
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          return { message: 'Ты отказался. Некоторые думают, что ты испугался.' };
        }
      }
    ]
  },
  {
    id: 'school_homework_deadline',
    category: 'school',
    title: 'Срочное домашнее задание',
    description: 'Завтра сдавать огромное эссе, а ты вообще не начинал! Писать всю ночь или забить?',
    probabilityWeight: 90,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: 'Писать всю ночь (-60 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { studyReadiness: 25, mood: -15, burnout: 10 });
          return { message: 'Ты доделал, но утром чувствуешь себя зомби.' };
        }
      },
      {
        text: 'Забить и выспаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: -30, stress: 25, mood: 10 });
          return { message: 'Спал хорошо, но учитель недоволен. (-Учеба, +Стресс)' };
        }
      }
    ]
  },
  {
    id: 'school_music_class',
    category: 'school',
    title: 'Урок музыки',
    description: 'На уроке музыки проходят основы теории. Может, это поможет твоим битам?',
    probabilityWeight: 60,
    condition: (s: any) => s.stage === 1 && s.mood > 40,
    choices: [
      {
        text: 'Внимательно слушать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(10, { studyReadiness: 10 });
          _mgr.addSkillExp('beatmaking', 20);
          return { message: 'Ты узнал про аккордовые прогрессии. Полезно! (+Опыт битмейкинга)' };
        }
      }
    ]
  },
  {
    id: 'school_group_project',
    category: 'school',
    title: 'Групповой проект',
    description: 'Твоя группа делает презентацию. Одноклассники слышали про твой рэп и просят вставить твой трек в видео.',
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage === 1 && s.fans > 50,
    choices: [
      {
        text: 'Согласиться (дать трек)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 10, mood: 15, popularity: 1 });
          _mgr.addFans(15);
          return { message: 'Проект оценили на отлично! Твоя музыка всем понравилась. (+Фанаты)' };
        }
      },
      {
        text: 'Отказать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: 'Ты не захотел делиться. Группа немного расстроилась.' };
        }
      }
    ]
  },
  {
    id: 'school_talent_show',
    category: 'school',
    title: 'Школьный концерт',
    description: 'Объявлен школьный талант-шоу. Тебя приглашают выступить перед классом. Это шанс заявить о себе!',
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 1 && s.skills.performance.level >= 2,
    choices: [
      {
        text: 'Выступить! (-40 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: 30, popularity: 5, stress: -15 });
          const fans = 20 + Math.floor(Math.random() * 30);
          _mgr.addFans(fans);
          _mgr.addSkillExp('performance', 40);
          return { message: `Школьный актовый зал ревел от восторга! Одноклассники записали на телефон. (+${fans} новых фанатов из школы)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: 'Ты отказался. Может, зря упустил возможность...' };
        }
      }
    ]
  },
  {
    id: 'school_caught_with_phone',
    category: 'school',
    title: 'Поймали с телефоном',
    description: 'Учитель заметил, что ты листаешь соцсети на уроке. Он хочет забрать телефон до конца дня.',
    probabilityWeight: 80,
    condition: (s: any) => s.stage === 1,
    choices: [
      {
        text: 'Отдать телефон',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 10 });
          return { message: 'Ты весь день ходил без телефона. Скучно до жути.' };
        }
      },
      {
        text: 'Спрятать и притвориться',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.6) {
            _mgr.applyActionEffects(0, { mood: 10 });
            return { message: 'Прокатило! Учитель отвлекся.' };
          } else {
            _mgr.applyActionEffects(0, { studyReadiness: -20, stress: 25, mood: -20 });
            return { message: 'Попался! Учитель вызвал родителей. Будет серьезный разговор.' };
          }
        }
      }
    ]
  },
  {
    id: 'school_friend_support',
    category: 'school',
    title: 'Друг-фанат',
    description: 'Твой школьный друг делится твоим треком с кучей людей в своем чате. Настоящий бро!',
    probabilityWeight: 70,
    condition: (s: any) => s.stage === 1 && s.fans > 30,
    choices: [
      {
        text: 'Спасибо, бро!',
        effect: (_s: any, _mgr: any) => {
          const fans = 15 + Math.floor(Math.random() * 25);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          return { message: `Дружеская поддержка дорогого стоит! (+${fans} Фанатов через школьный телеграм)` };
        }
      }
    ]
  },

  // ==================== DAILY LIFE EVENTS ====================
  {
    id: 'daily_oversleep',
    category: 'daily',
    title: 'Проспал!',
    description: 'Будильник не сработал. Ты проснулся невероятно поздно и уже потерял кучу времени.',
    probabilityWeight: 60,
    choices: [
      {
        text: 'Блин...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { stress: 15 });
          return { message: 'День начался тяжело... (-Энергия, +Стресс)' };
        }
      }
    ]
  },
  {
    id: 'daily_good_sleep',
    category: 'daily',
    title: 'Идеальный сон',
    description: 'Сегодня ты проснулся до будильника, полон сил и энергии. Мир прекрасен!',
    probabilityWeight: 80,
    condition: (s: any) => s.stress < 50,
    choices: [
      {
        text: 'За работу!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(-30, { mood: 20, stress: -10 });
          return { message: 'Чувствуешь себя непобедимым. (+Энергия, +Настроение)' };
        }
      }
    ]
  },
  {
    id: 'daily_sickness',
    category: 'daily',
    title: 'Простуда',
    description: 'Горло болит, нос заложен. Кажется, ты заболел.',
    probabilityWeight: 40,
    cooldownDays: 30,
    choices: [
      {
        text: 'Купить лекарства ($20)',
        condition: (s: any) => s.money >= 20,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { money: -20, mood: -10, burnout: 5 });
          return { message: 'Ты выпил таблетки, но все равно чувствуешь слабость.' };
        }
      },
      {
        text: 'И так сойдет',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -30, stress: 20, burnout: 15 });
          return { message: 'Ты весь день чувствовал себя ужасно... (-Многая Энергия, +Выгорание)' };
        }
      }
    ]
  },
  {
    id: 'daily_lucky_find',
    category: 'daily',
    title: 'Счастливая находка',
    description: 'Ты нашел 50 долларов в старой куртке! Совсем забыл про эти деньги.',
    probabilityWeight: 30,
    cooldownDays: 40,
    choices: [
      {
        text: 'Отлично!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 50, mood: 15 });
          return { message: 'Неожиданный бонус! (+$50)' };
        }
      }
    ]
  },
  {
    id: 'daily_bad_weather',
    category: 'daily',
    title: 'Мерзкая погода',
    description: 'Весь день льет дождь. Настроение на нуле, хочется завернуться в одеяло.',
    probabilityWeight: 70,
    choices: [
      {
        text: 'Уныло...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          return { message: 'Погода влияет на настроение больше, чем хотелось бы.' };
        }
      }
    ]
  },
  {
    id: 'daily_motivational_video',
    category: 'daily',
    title: 'Мотивационное видео',
    description: 'Ты случайно наткнулся на видео про успех молодых артистов. Вдохновляет!',
    probabilityWeight: 60,
    condition: (s: any) => s.mood < 60,
    choices: [
      {
        text: 'Я тоже так смогу!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 25, stress: -15, burnout: -10 });
          return { message: 'Ты снова поверил в себя! (+Настроение, -Стресс, -Выгорание)' };
        }
      }
    ]
  },
  {
    id: 'daily_internet_down',
    category: 'daily',
    title: 'Интернет отключился',
    description: 'У провайдера проблемы. Интернета нет весь день. Загружать биты невозможно!',
    probabilityWeight: 40,
    cooldownDays: 50,
    choices: [
      {
        text: 'Придется ждать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 20 });
          return { message: 'Целый день потерян. Невероятно бесит!' };
        }
      }
    ]
  },
  {
    id: 'daily_family_dinner',
    category: 'daily',
    title: 'Семейный ужин',
    description: 'Родители организовали семейный ужин. Атмосфера теплая, все разговаривают.',
    probabilityWeight: 50,
    choices: [
      {
        text: 'Приятно провести время',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(15, { mood: 20, stress: -15 });
          return { message: 'Отличный вечер с семьей! Почувствовал поддержку.' };
        }
      }
    ]
  },
  {
    id: 'daily_cat_video',
    category: 'daily',
    title: 'Видео с котиками',
    description: 'Ты застрял на час, смотря ролики с животными. Время потрачено, но мило!',
    probabilityWeight: 70,
    choices: [
      {
        text: 'Милота!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 15, stress: -10 });
          return { message: 'Потратил время, но настроение улучшилось!' };
        }
      }
    ]
  },
  {
    id: 'daily_power_outage',
    category: 'daily',
    title: 'Отключили свет',
    description: 'Плановое отключение электричества на несколько часов. Работать не получится.',
    probabilityWeight: 30,
    cooldownDays: 45,
    choices: [
      {
        text: 'Ничего не поделаешь',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 15 });
          return { message: 'День потерян. Приходится ждать.' };
        }
      }
    ]
  },
  {
    id: 'daily_coffee_spill',
    category: 'daily',
    title: 'Пролил кофе',
    description: 'Ты случайно пролил кофе на клавиатуру! Теперь несколько клавиш залипают...',
    probabilityWeight: 40,
    cooldownDays: 60,
    choices: [
      {
        text: 'Почистить ($15)',
        condition: (s: any) => s.money >= 15,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -15, stress: 10 });
          return { message: 'Потратил время и деньги на чистку. Раздражает.' };
        }
      },
      {
        text: 'Работать так',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 15 });
          return { message: 'Залипающие клавиши бесят каждый день.' };
        }
      }
    ]
  },

  // ==================== WORK EVENTS ====================
  {
    id: 'work_bonus',
    category: 'work',
    title: 'Премия на работе',
    description: 'Босс доволен твоей работой и выдал бонус!',
    probabilityWeight: 50,
    cooldownDays: 20,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Отлично!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 100, mood: 20, stress: -10 });
          return { message: 'Неожиданный бонус $100! День задался!' };
        }
      }
    ]
  },
  {
    id: 'work_overtime',
    category: 'work',
    title: 'Сверхурочные',
    description: 'Босс просит задержаться и доделать проект. Обещает двойную оплату за смену.',
    probabilityWeight: 70,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Остаться (-50 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 120, mood: -10, burnout: 10 });
          return { message: 'Заработал $120, но полностью вымотался.' };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: 5 });
          return { message: 'Босс недоволен, но ты сохранил свободное время.' };
        }
      }
    ]
  },
  {
    id: 'work_conflict',
    category: 'work',
    title: 'Конфликт с коллегой',
    description: 'Коллега обвиняет тебя в том, что ты не выполнил свою часть. Напряженная ситуация.',
    probabilityWeight: 60,
    cooldownDays: 25,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Разрулить спокойно',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(15, { stress: 20, mood: -10 });
          return { message: 'Ты потратил нервы, но все уладил.' };
        }
      },
      {
        text: 'Послать его',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.6) {
            _mgr.applyActionEffects(0, { stress: -10, mood: 10 });
            return { message: 'Коллега отстал. Ты прав, и все это знают.' };
          } else {
            _mgr.applyActionEffects(0, { stress: 30, mood: -25, money: -50 });
            return { message: 'Конфликт обострился. Босс штрафанул тебя на $50.' };
          }
        }
      }
    ]
  },
  {
    id: 'work_lazy_day',
    category: 'work',
    title: 'Спокойный день',
    description: 'Сегодня на работе полная тишина. Босса нет, клиентов мало. Можно расслабиться.',
    probabilityWeight: 60,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Отдохнуть и почиллить',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15, stress: -15, burnout: -5 });
          return { message: 'Легкий день! Ты немного восстановил силы.' };
        }
      }
    ]
  },
  {
    id: 'work_equipment_break',
    category: 'work',
    title: 'Поломка оборудования',
    description: 'На работе сломалось важное оборудование. Рабочий день сорван.',
    probabilityWeight: 40,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Что ж, домой',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -30, mood: -10 });
          return { message: 'Тебя отправили домой без оплаты. Обидно.' };
        }
      }
    ]
  },
  {
    id: 'work_promotion_offer',
    category: 'work',
    title: 'Предложение повышения',
    description: 'Тебе предлагают более ответственную должность с повышением зарплаты, но придется тратить больше времени.',
    probabilityWeight: 15,
    cooldownDays: 70,
    condition: (s: any) => s.stage >= 2 && s.day > 50,
    choices: [
      {
        text: 'Принять повышение',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 200, stress: 20, burnout: 15 });
          return { message: 'Теперь ты зарабатываешь больше, но работа забирает все силы.' };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5, stress: -10 });
          return { message: 'Ты остался на прежней позиции. Меньше стресса, больше времени на музыку.' };
        }
      }
    ]
  },
  {
    id: 'work_fired',
    category: 'work',
    title: 'Увольнение!',
    description: 'Компания сокращает сотрудников. Тебя уволили!',
    probabilityWeight: 10,
    cooldownDays: 999,
    condition: (s: any) => s.stage >= 2 && s.day > 80,
    choices: [
      {
        text: 'Шок...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 50, burnout: 20 });
          return { message: 'Это серьезный удар. Придется срочно искать новую работу или сосредоточиться на музыке.' };
        }
      }
    ]
  },
  {
    id: 'work_coworker_fan',
    category: 'work',
    title: 'Коллега-фанат',
    description: 'Коллега по работе узнал, что ты рэпер, и оказался твоим фанатом!',
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.stage >= 2 && s.fans > 300,
    choices: [
      {
        text: 'Приятно!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -10 });
          _mgr.addFans(20);
          return { message: 'Он рассказал всем на работе. Теперь тебя узнают! (+20 Фанатов)' };
        }
      }
    ]
  },

  // ==================== MUSIC PRODUCTION EVENTS ====================
  {
    id: 'music_hdd_crash',
    category: 'music',
    title: 'Сбой жесткого диска!',
    description: 'Ты открываешь секвенсор, и проект внезапно вылетает. Кажется, повреждены последние сэмплы...',
    probabilityWeight: 30,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Пытаться восстановить',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(40, { stress: 20 });
            return { message: 'Ты потратил уйму сил, но восстановил проект. (-Энергия, +Стресс)' };
          } else {
            _mgr.applyActionEffects(20, { mood: -30, stress: 40, burnout: 10 });
            _mgr.addSkillExp('beatmaking', -10); // Penalty
            return { message: 'Ничего не вышло. Проект потерян. Настроение на нуле.' };
          }
        }
      },
      {
        text: 'Купить новую флешку ($40)',
        condition: (s: any) => s.money >= 40,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -40, stress: 10 });
          return { message: 'Ты плюнул, купил резервный носитель на будущее и начал заново.' };
        }
      }
    ]
  },
  {
    id: 'music_flow_state',
    category: 'music',
    title: 'Состояние потока',
    description: 'Бит качает, строчки сами ложатся на бумагу. Ты поймал невероятный вайб!',
    probabilityWeight: 60,
    condition: (s: any) => s.mood > 70 && s.stress < 40,
    choices: [
      {
        text: 'Фристайлить!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20 });
          _mgr.addSkillExp('flow', 35);
          _mgr.addSkillExp('text', 35);
          return { message: 'Отлично! Большой приток опыта читки и текста.' };
        }
      }
    ]
  },
  {
    id: 'music_beat_idea',
    category: 'music',
    title: 'Гениальная идея',
    description: 'Во сне тебе приснилась безумная мелодия. Ты проснулся и срочно записал ее!',
    probabilityWeight: 40,
    condition: (s: any) => s.skills.beatmaking.level >= 2,
    choices: [
      {
        text: 'Записать немедленно!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(25, { mood: 20 });
          _mgr.addSkillExp('beatmaking', 30);
          return { message: 'Отличная мелодия! Это может стать хитом! (+Опыт битмейкинга)' };
        }
      }
    ]
  },
  {
    id: 'music_writers_block',
    category: 'music',
    title: 'Творческий кризис',
    description: 'Ты сидишь перед компьютером уже час, но в голове пусто. Ни одной строчки, ни одной идеи...',
    probabilityWeight: 80,
    condition: (s: any) => s.burnout > 60 || s.stress > 70,
    choices: [
      {
        text: 'Продолжать пытаться (-40 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: -20, stress: 20, burnout: 15 });
          return { message: 'Ничего не вышло. Ты только больше измотался.' };
        }
      },
      {
        text: 'Сделать перерыв',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -15 });
          return { message: 'Иногда отдых важнее продуктивности. Завтра будет лучше.' };
        }
      }
    ]
  },
  {
    id: 'music_collab_offer',
    category: 'music',
    title: 'Предложение коллаба',
    description: 'Малоизвестный продюсер предлагает сделать совместный трек. Звучит интересно!',
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 200 && s.stage >= 2,
    choices: [
      {
        text: 'Согласиться (-60 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { mood: 25, popularity: 3 });
          _mgr.addSkillExp('beatmaking', 25);
          _mgr.addSkillExp('mixing', 25);
          const fans = 80 + Math.floor(Math.random() * 60);
          _mgr.addFans(fans);
          return { message: `Коллаб вышел огонь! Обменялись аудиториями. (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: 'Ты отказался. Может, потерял возможность?' };
        }
      }
    ]
  },
  {
    id: 'music_equipment_upgrade',
    category: 'music',
    title: 'Новое оборудование',
    description: 'В магазине скидка на профессиональные наушники. Может, стоит вложиться?',
    probabilityWeight: 30,
    cooldownDays: 50,
    condition: (s: any) => s.money > 150,
    choices: [
      {
        text: 'Купить ($150)',
        condition: (s: any) => s.money >= 150,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -150, mood: 30 });
          _mgr.addSkillExp('mixing', 40);
          return { message: 'Отличные наушники! Теперь слышишь каждый нюанс. (+Опыт сведения)' };
        }
      },
      {
        text: 'Пока не нужно',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: 'Решил сэкономить. Может, позже.' };
        }
      }
    ]
  },
  {
    id: 'music_sample_pack',
    category: 'music',
    title: 'Бесплатные сэмплы',
    description: 'Известный продюсер выложил крутой паки сэмплов бесплатно!',
    probabilityWeight: 60,
    choices: [
      {
        text: 'Скачать!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15 });
          _mgr.addSkillExp('beatmaking', 20);
          return { message: 'Отличные сэмплы! Вдохновение на новые биты!' };
        }
      }
    ]
  },
  {
    id: 'music_vocal_sore',
    category: 'music',
    title: 'Болит горло',
    description: 'После долгой сессии записи голос охрип. Врач советует не напрягать связки неделю.',
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage >= 2,
    choices: [
      {
        text: 'Отдохнуть от записи',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 20 });
          return { message: 'Приходится делать перерыв. Обидно терять время...' };
        }
      }
    ]
  },
  {
    id: 'music_beat_stolen',
    category: 'music',
    title: 'Бит украли!',
    description: 'Кто-то выложил твой бит под своим именем! Это плагиат!',
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 500,
    choices: [
      {
        text: 'Публично обвинить вора',
        effect: (_s: any, _mgr: any) => {
          if (_s.fans > 1000) {
            _mgr.applyActionEffects(0, { mood: 10, popularity: 2, stress: 10 });
            return { message: 'Фанаты поддержали тебя и завалили вора репортами. Справедливость!' };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, stress: 30 });
            return { message: 'Вор отрицает все. Не хватает доказательств и влияния...' };
          }
        }
      },
      {
        text: 'Забить',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -30, stress: 25 });
          return { message: 'Ты смирился. Но это жутко обидно и несправедливо.' };
        }
      }
    ]
  },
  {
    id: 'music_vintage_sample',
    category: 'music',
    title: 'Винтажный сэмпл',
    description: 'Ты нашел старую виниловую пластинку. Звучит атмосферно! Можно сэмплировать?',
    probabilityWeight: 30,
    cooldownDays: 40,
    choices: [
      {
        text: 'Сэмплировать!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 25 });
          _mgr.addSkillExp('beatmaking', 30);
          return { message: 'Получился очень оригинальный бит! (+Опыт битмейкинга)' };
        }
      }
    ]
  },

  // ==================== RELEASE/PLATFORM EVENTS ====================
  {
    id: 'release_viral_hit',
    category: 'release',
    title: 'Вирусный хит!',
    description: 'Твой трек внезапно взорвался в стриминге! Алгоритмы подхватили его!',
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: 'Вау!',
        effect: (_s: any, _mgr: any) => {
          const fans = 1000 + Math.floor(Math.random() * 2000);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 50, popularity: 10, money: 300 });
          return { message: `Невероятный успех! Миллионы прослушиваний! (+${fans} Фанатов, +$300)` };
        }
      }
    ]
  },
  {
    id: 'release_spotify_playlist',
    category: 'release',
    title: 'Попал в плейлист!',
    description: 'Твой трек добавили в популярный плейлист на стриминге. Это хороший буст!',
    probabilityWeight: 40,
    cooldownDays: 45,
    condition: (s: any) => s.fans > 500 && s.stage >= 3,
    choices: [
      {
        text: 'Отлично!',
        effect: (_s: any, _mgr: any) => {
          const fans = 200 + Math.floor(Math.random() * 300);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 30, popularity: 5, money: 100 });
          return { message: `Плейлист дал хороший прирост! (+${fans} Фанатов, +$100)` };
        }
      }
    ]
  },
  {
    id: 'release_copyright_claim',
    category: 'release',
    title: 'Претензия по копирайту',
    description: 'Кто-то заявил, что ты использовал его сэмпл без разрешения. Трек сняли с платформы!',
    probabilityWeight: 20,
    cooldownDays: 70,
    condition: (s: any) => s.stage >= 2 && s.fans > 300,
    choices: [
      {
        text: 'Оспорить ($100)',
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { money: -100, stress: 20 });
            return { message: 'Ты доказал свою правоту, но потратил деньги и нервы.' };
          } else {
            _mgr.applyActionEffects(0, { money: -100, mood: -30, stress: 30, popularity: -3 });
            _mgr.addFans(-100);
            return { message: 'Проиграл. Трек удалили, репутация подмочена.' };
          }
        }
      },
      {
        text: 'Принять и удалить',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -25, stress: 20 });
          _mgr.addFans(-50);
          return { message: 'Ты смирился и удалил трек. Обидно.' };
        }
      }
    ]
  },
  {
    id: 'release_platform_ban',
    category: 'release',
    title: 'Бан на платформе!',
    description: 'Администрация платформы забанила твой аккаунт за нарушение правил. Твоя музыка исчезла!',
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.stage >= 3 && s.fans > 800,
    choices: [
      {
        text: 'Сложный день...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 50, popularity: -10 });
          _mgr.addFans(-500);
          return { message: 'Огромный удар по карьере! Теряешь аудиторию и популярность.' };
        }
      }
    ]
  },
  {
    id: 'release_bad_reviews',
    category: 'release',
    title: 'Плохие отзывы',
    description: 'Твой новый релиз получил волну негативных отзывов. Критики называют его "слабым".',
    probabilityWeight: 50,
    condition: (s: any) => s.fans > 400,
    choices: [
      {
        text: 'Принять критику',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 25, burnout: 10 });
          return { message: 'Больно, но может быть, они правы. Нужно работать лучше.' };
        }
      }
    ]
  },
  {
    id: 'release_remix_offer',
    category: 'release',
    title: 'Предложение ремикса',
    description: 'Известный диджей хочет сделать ремикс на твой трек!',
    probabilityWeight: 25,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 800 && s.stage >= 3,
    choices: [
      {
        text: 'Согласиться!',
        effect: (_s: any, _mgr: any) => {
          const fans = 300 + Math.floor(Math.random() * 400);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 30, popularity: 5, money: 150 });
          return { message: `Ремикс вышел огонь! (+${fans} Фанатов, +$150)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: 'Ты отказался. Надеешься, что это правильное решение.' };
        }
      }
    ]
  },
  {
    id: 'release_album_milestone',
    category: 'release',
    title: 'Рубеж прослушиваний',
    description: 'Твой альбом преодолел 1 миллион прослушиваний! Платформа выплачивает бонус.',
    probabilityWeight: 10,
    cooldownDays: 100,
    condition: (s: any) => s.fans > 3000 && s.stage >= 4,
    choices: [
      {
        text: 'Невероятно!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 40, money: 500, popularity: 8 });
          return { message: 'Миллион прослушиваний! Это успех! (+$500, +Популярность)' };
        }
      }
    ]
  },
  {
    id: 'release_feature_request',
    category: 'release',
    title: 'Запрос на фит',
    description: 'Начинающий артист просит тебя сделать фит на его треке. Обещает заплатить.',
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.fans > 600 && s.stage >= 2,
    choices: [
      {
        text: 'Согласиться (-50 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 80, mood: 15, popularity: 2 });
          _mgr.addSkillExp('flow', 20);
          return { message: 'Записал фит. Заработал $80 и опыт.' };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: 'Ты отказался. Сейчас не до этого.' };
        }
      }
    ]
  },

  // ==================== MEDIA EVENTS ====================
  {
    id: 'media_twitter_beef',
    category: 'media',
    title: 'Биф в соцсетях',
    description: 'Какой-то местный ноунейм рэпер назвал твои треки "пластиком" в комментариях. Подписчики ждут реакции.',
    probabilityWeight: 50,
    cooldownDays: 25,
    condition: (s: any) => s.fans > 500 && s.stage >= 2,
    choices: [
      {
        text: 'Ответить жестким панчем',
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.text.level > 3 || Math.random() > 0.4) {
            const fans = Math.floor(_s.fans * 0.05);
            _mgr.addFans(fans);
            _mgr.applyActionEffects(0, { mood: 15, popularity: 2 });
            return { message: `Развалил по фактам! Люди оценили панч. (+${fans} фанатов)` };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, popularity: -2, stress: 15 });
            return { message: 'Твой ответ оказался кринжовым. Над тобой смеются в комментах.' };
          }
        }
      },
      {
        text: 'Проигнорировать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { stress: -5 });
          return { message: 'Ты выше этого. Хейтеры злятся, что их не замечают.' };
        }
      }
    ]
  },
  {
    id: 'media_meme',
    category: 'media',
    title: 'Случайный мем',
    description: 'Кто-то сделал мем со звуком из твоего старого трека. Видео собирает лайки в ТикТоке!',
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => StageProgression.getStageLevel(s.fans) >= 2,
    choices: [
      {
        text: 'По кайфу!',
        effect: (_s: any, _mgr: any) => {
          const gainedFans = 300 + Math.floor(Math.random() * 500);
          _mgr.addFans(gainedFans);
          _mgr.applyActionEffects(0, { popularity: 5, mood: 20 });
          return { message: `Бесплатное промо! Вирусность принесла ${gainedFans} новых фанатов!` };
        }
      }
    ]
  },
  {
    id: 'media_interview_request',
    category: 'media',
    title: 'Запрос на интервью',
    description: 'Местный блогер хочет взять у тебя интервью для своего канала.',
    probabilityWeight: 50,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 400 && s.stage >= 2,
    choices: [
      {
        text: 'Дать интервью (-30 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 20, popularity: 3 });
          const fans = 100 + Math.floor(Math.random() * 150);
          _mgr.addFans(fans);
          return { message: `Интервью привлекло внимание! (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -5 });
          return { message: 'Блогер обиделся. Может, потерял возможность?' };
        }
      }
    ]
  },
  {
    id: 'media_radio_play',
    category: 'media',
    title: 'Крутят на радио!',
    description: 'Твой трек начали крутить на местной радиостанции! Это большой прорыв!',
    probabilityWeight: 15,
    cooldownDays: 70,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: 'Невероятно!',
        effect: (_s: any, _mgr: any) => {
          const fans = 400 + Math.floor(Math.random() * 600);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 40, popularity: 8, money: 200 });
          return { message: `Радио принесло огромный охват! (+${fans} Фанатов, +$200)` };
        }
      }
    ]
  },
  {
    id: 'media_haters_attack',
    category: 'media',
    title: 'Атака хейтеров',
    description: 'Группа хейтеров координированно атакует твои страницы негативом и фейковыми аккаунтами.',
    probabilityWeight: 30,
    cooldownDays: 40,
    condition: (s: any) => s.fans > 700 && s.stage >= 2,
    choices: [
      {
        text: 'Игнорировать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -15, stress: 25 });
          _mgr.addFans(-30);
          return { message: 'Ты проигнорировал, но это все равно неприятно. (-30 Фанатов)' };
        }
      }
    ]
  },

  // ==================== CLIP EVENTS ====================
  {
    id: 'clip_viral',
    category: 'clip',
    title: 'Клип стал вирусным!',
    description: 'Твой клип собрал миллионы просмотров за ночь! Алгоритмы Ютуба тебя полюбили!',
    probabilityWeight: 10,
    cooldownDays: 90,
    condition: (s: any) => s.stage >= 3 && s.fans > 1200,
    choices: [
      {
        text: 'Вау!',
        effect: (_s: any, _mgr: any) => {
          const fans = 2000 + Math.floor(Math.random() * 3000);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 50, popularity: 15, money: 500 });
          return { message: `Невероятный успех! (+${fans} Фанатов, +$500 от монетизации)` };
        }
      }
    ]
  },
  {
    id: 'clip_low_budget_charm',
    category: 'clip',
    title: 'Андерграундное признание',
    description: 'Твой низкобюджетный клип признали "честным и настоящим". Андерграунд тебя любит!',
    probabilityWeight: 40,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 2 && s.fans > 300 && s.fans < 2000,
    choices: [
      {
        text: 'Приятно!',
        effect: (_s: any, _mgr: any) => {
          const fans = 150 + Math.floor(Math.random() * 200);
          _mgr.addFans(fans);
          _mgr.applyActionEffects(0, { mood: 25, popularity: 3 });
          return { message: `Аутентичность ценится! (+${fans} Фанатов)` };
        }
      }
    ]
  },
  {
    id: 'clip_copyright_music',
    category: 'clip',
    title: 'Проблема с музыкой в клипе',
    description: 'Видеоплатформа сняла твой клип с публикации из-за использования чужого бита. Нужно переснимать!',
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.stage >= 2 && s.fans > 400,
    choices: [
      {
        text: 'Оспорить',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20, stress: 30 });
          return { message: 'Процесс оспаривания занял кучу времени и нервов.' };
        }
      }
    ]
  },
  {
    id: 'clip_director_offer',
    category: 'clip',
    title: 'Предложение режиссера',
    description: 'Талантливый режиссер хочет снять для тебя клип бесплатно, для своего портфолио!',
    probabilityWeight: 20,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 800 && s.stage >= 3,
    choices: [
      {
        text: 'Согласиться!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: 30, popularity: 5 });
          const fans = 300 + Math.floor(Math.random() * 400);
          _mgr.addFans(fans);
          return { message: `Клип получился шикарным! (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: 'Отказался. Надеешься, не пожалеешь.' };
        }
      }
    ]
  },

  // ==================== CONCERT EVENTS ====================
  {
    id: 'concert_sold_out',
    category: 'concert',
    title: 'Аншлаг!',
    description: 'Твой концерт полностью распродан! Все билеты раскуплены за несколько дней!',
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 2000 && s.stage >= 4,
    choices: [
      {
        text: 'Невероятно!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, popularity: 10, money: 800 });
          return { message: 'Аншлаг! Ты на вершине! (+$800, +Популярность)' };
        }
      }
    ]
  },
  {
    id: 'concert_technical_failure',
    category: 'concert',
    title: 'Технический сбой',
    description: 'На концерте отключился звук. Пришлось импровизировать с акапелло!',
    probabilityWeight: 30,
    cooldownDays: 50,
    condition: (s: any) => s.stage >= 3 && s.fans > 500,
    choices: [
      {
        text: 'Продолжить шоу',
        effect: (_s: any, _mgr: any) => {
          if (_s.skills.performance.level >= 4) {
            _mgr.applyActionEffects(50, { mood: 30, popularity: 5 });
            _mgr.addFans(100);
            return { message: 'Ты справился! Публика оценила твой профессионализм!' };
          } else {
            _mgr.applyActionEffects(50, { mood: -30, stress: 40 });
            _mgr.addFans(-50);
            return { message: 'Было неловко. Часть публики ушла разочарованной.' };
          }
        }
      }
    ]
  },
  {
    id: 'concert_fight_crowd',
    category: 'concert',
    title: 'Драка в толпе',
    description: 'На твоем концерте завязалась драка. Охрана пытается разнять, но шоу остановилось.',
    probabilityWeight: 25,
    cooldownDays: 70,
    condition: (s: any) => s.fans > 1000 && s.stage >= 3,
    choices: [
      {
        text: 'Успокоить толпу',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: -15, stress: 25 });
          return { message: 'Ты остановил драку словами. Концерт продолжился, но вайб был сбит.' };
        }
      }
    ]
  },
  {
    id: 'concert_after_party',
    category: 'concert',
    title: 'Афтепати',
    description: 'После концерта тебя зовут на афтепати с другими артистами. Будут важные люди!',
    probabilityWeight: 40,
    cooldownDays: 30,
    condition: (s: any) => s.stage >= 3 && s.fans > 700,
    choices: [
      {
        text: 'Пойти (-40 Энергии, -$50)',
        condition: (s: any) => s.money >= 50,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { money: -50, mood: 30, stress: -20, burnout: -15 });
          _mgr.addFans(80);
          return { message: 'Отличный вечер! Нашел новые связи и расслабился.' };
        }
      },
      {
        text: 'Отдохнуть дома',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -10 });
          return { message: 'Ты отдохнул. Может, упустил возможности, но сохранил силы.' };
        }
      }
    ]
  },
  {
    id: 'concert_fan_gift',
    category: 'concert',
    title: 'Подарок от фаната',
    description: 'Фанат подарил тебе дорогое оборудование для записи! Он верит в тебя!',
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 4,
    choices: [
      {
        text: 'Спасибо!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 40 });
          _mgr.addSkillExp('mixing', 50);
          return { message: 'Невероятно трогательный момент! Новое оборудование поднимет качество треков!' };
        }
      }
    ]
  },

  // ==================== TOUR EVENTS ====================
  {
    id: 'tour_bus_breakdown',
    category: 'tour',
    title: 'Поломка автобуса',
    description: 'Турбоус сломался посреди трассы. Следующий концерт под угрозой срыва!',
    probabilityWeight: 40,
    cooldownDays: 50,
    condition: (s: any) => s.stage >= 4 && s.fans > 1500,
    choices: [
      {
        text: 'Оплатить ремонт ($200)',
        condition: (s: any) => s.money >= 200,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -200, stress: 20 });
          return { message: 'Ремонт обошелся дорого, но концерт состоялся.' };
        }
      },
      {
        text: 'Отменить концерт',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 30, popularity: -5 });
          _mgr.addFans(-200);
          return { message: 'Пришлось отменить. Фанаты расстроены, деньги потеряны.' };
        }
      }
    ]
  },
  {
    id: 'tour_city_love',
    category: 'tour',
    title: 'Любовь города',
    description: 'В этом городе ты неожиданно популярен! Фанаты встречают тебя у отеля!',
    probabilityWeight: 50,
    cooldownDays: 40,
    condition: (s: any) => s.stage >= 4,
    choices: [
      {
        text: 'Пообщаться с фанатами',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 30, popularity: 3 });
          const fans = 200 + Math.floor(Math.random() * 300);
          _mgr.addFans(fans);
          return { message: `Отличная энергия! Местные полюбили тебя! (+${fans} Фанатов)` };
        }
      }
    ]
  },
  {
    id: 'tour_exhaustion',
    category: 'tour',
    title: 'Истощение от тура',
    description: 'Концерты каждый день, разные города, мало сна. Ты на грани выгорания.',
    probabilityWeight: 70,
    condition: (s: any) => s.stage >= 4 && s.burnout > 50,
    choices: [
      {
        text: 'Продолжать тур',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -30, stress: 30, burnout: 20 });
          return { message: 'Ты продолжаешь, но чувствуешь, что скоро сломаешься...' };
        }
      },
      {
        text: 'Взять перерыв (потерять $300)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -300, mood: 20, stress: -30, burnout: -25 });
          return { message: 'Отменил несколько концертов. Потерял деньги, но восстановил здоровье.' };
        }
      }
    ]
  },
  {
    id: 'tour_new_city_collab',
    category: 'tour',
    title: 'Коллаб в новом городе',
    description: 'Местный артист предлагает сделать совместный трек. Это может расширить аудиторию!',
    probabilityWeight: 40,
    cooldownDays: 35,
    condition: (s: any) => s.stage >= 4 && s.fans > 1000,
    choices: [
      {
        text: 'Согласиться (-60 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(60, { mood: 20, popularity: 4 });
          const fans = 300 + Math.floor(Math.random() * 500);
          _mgr.addFans(fans);
          return { message: `Коллаб с местным артистом привлек его аудиторию! (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, {});
          return { message: 'Слишком устал для коллабов. Сохранил силы.' };
        }
      }
    ]
  },

  // ==================== MORE SOCIAL/RELATIONSHIP EVENTS ====================
  {
    id: 'social_old_friend',
    category: 'social',
    title: 'Старый друг',
    description: 'Друг детства написал тебе. Вы не общались годами. Он гордится твоим успехом!',
    probabilityWeight: 30,
    cooldownDays: 60,
    condition: (s: any) => s.fans > 500,
    choices: [
      {
        text: 'Встретиться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 30, stress: -20 });
          return { message: 'Приятная встреча. Хорошо вспомнить, откуда начинал.' };
        }
      }
    ]
  },
  {
    id: 'social_family_proud',
    category: 'social',
    title: 'Гордость семьи',
    description: 'Родители наконец признали, что гордятся твоими достижениями в музыке!',
    probabilityWeight: 20,
    cooldownDays: 80,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: 'Спасибо!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, stress: -30, burnout: -20 });
          return { message: 'Это значит больше, чем все лайки в мире. (+Настроение, -Стресс, -Выгорание)' };
        }
      }
    ]
  },
  {
    id: 'social_relationship_breakup',
    category: 'social',
    title: 'Разрыв отношений',
    description: 'Твоя вторая половинка не выдержала твоего график и постоянной занятости. Расстались.',
    probabilityWeight: 20,
    cooldownDays: 100,
    condition: (s: any) => s.stage >= 3 && s.burnout > 60,
    choices: [
      {
        text: 'Тяжело...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 40, burnout: 15 });
          return { message: 'Музыка требует жертв. Но это больно...' };
        }
      }
    ]
  },
  {
    id: 'social_new_friendship',
    category: 'social',
    title: 'Новая дружба',
    description: 'Ты подружился с другим артистом на вечеринке. У вас схожие взгляды и вайб!',
    probabilityWeight: 40,
    cooldownDays: 30,
    condition: (s: any) => s.fans > 400 && s.stage >= 2,
    choices: [
      {
        text: 'Круто!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 25, stress: -15 });
          return { message: 'Приятно найти единомышленника в этой индустрии!' };
        }
      }
    ]
  },
  {
    id: 'social_fan_meetup',
    category: 'social',
    title: 'Встреча с фанатом',
    description: 'Фанат случайно узнал тебя на улице и попросил сфоткаться. Он светится от счастья!',
    probabilityWeight: 60,
    cooldownDays: 15,
    condition: (s: any) => s.fans > 300 && s.stage >= 2,
    choices: [
      {
        text: 'Сфоткаться!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(10, { mood: 20, popularity: 1 });
          return { message: 'Приятно! Это напоминает, зачем ты всё это делаешь.' };
        }
      }
    ]
  },
  {
    id: 'social_jealousy',
    category: 'social',
    title: 'Зависть друзей',
    description: 'Старые друзья начали завидовать твоему успеху. Атмосфера стала напряженной.',
    probabilityWeight: 35,
    cooldownDays: 45,
    condition: (s: any) => s.fans > 1000 && s.stage >= 3,
    choices: [
      {
        text: 'Попытаться сохранить дружбу',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: -10, stress: 20 });
          return { message: 'Ты пытаешься, но чувствуешь, что отдаляешься...' };
        }
      }
    ]
  },
  {
    id: 'social_mentor_advice',
    category: 'social',
    title: 'Совет старшего',
    description: 'Опытный артист дал тебе ценные советы о том, как выжить в индустрии.',
    probabilityWeight: 25,
    cooldownDays: 50,
    condition: (s: any) => s.fans > 600 && s.stage >= 2,
    choices: [
      {
        text: 'Послушать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20, stress: -20, burnout: -15 });
          _mgr.addSkillExp('promotion', 30);
          return { message: 'Мудрые слова. Это поможет избежать ошибок! (+Опыт промо)' };
        }
      }
    ]
  },

  // ==================== MORE BURNOUT EVENTS ====================
  {
    id: 'burnout_panic_attack',
    category: 'burnout',
    title: 'Паническая атака',
    description: 'Сердце бешено колотится. Тебе кажется, что у тебя ничего не выйдет, что жизнь проносится мимо...',
    probabilityWeight: 90,
    cooldownDays: 10,
    condition: (s: any) => s.burnout > 70 || s.stress > 80,
    choices: [
      {
        text: 'Дышать... просто дышать...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { mood: -40, stress: 10 });
          return { message: 'Приступ прошел, но ты полностью истощен. Работать невозможно.' };
        }
      },
      {
        text: 'К психотерапевту ($100)',
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -100, burnout: -25, stress: -40 });
          return { message: 'Специалист помог тебе успокоиться и расставить приоритеты.' };
        }
      }
    ]
  },
  {
    id: 'burnout_depression',
    category: 'burnout',
    title: 'Депрессия',
    description: 'После долгого перегруза сложно начать день. Даже музыка временно кажется далекой...',
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.burnout > 75 && s.mood < 30,
    choices: [
      {
        text: 'Пережить это',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -30, burnout: 10 });
          return { message: 'Тяжелый день. Надеешься, что завтра будет легче...' };
        }
      }
    ]
  },
  {
    id: 'burnout_insomnia',
    category: 'burnout',
    title: 'Бессонница',
    description: 'Ты не можешь заснуть уже третью ночь подряд. Мысли крутятся в голове...',
    probabilityWeight: 70,
    cooldownDays: 15,
    condition: (s: any) => s.stress > 70 || s.burnout > 65,
    choices: [
      {
        text: 'Принять снотворное ($15)',
        condition: (s: any) => s.money >= 15,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -15, stress: -15, mood: -5 });
          return { message: 'Ты заснул, но сон был тяжелым и не восстанавливающим.' };
        }
      },
      {
        text: 'Не спать',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(40, { mood: -25, stress: 20, burnout: 15 });
          return { message: 'Ты провел ночь без сна. Утром чувствуешь себя зомби.' };
        }
      }
    ]
  },
  {
    id: 'burnout_lack_motivation',
    category: 'burnout',
    title: 'Потеря мотивации',
    description: 'Зачем ты вообще этим занимаешься? Кажется, все бессмысленно...',
    probabilityWeight: 60,
    cooldownDays: 25,
    condition: (s: any) => s.burnout > 60 && s.mood < 40,
    choices: [
      {
        text: 'Вспомнить свою мечту',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { mood: 20, stress: -15, burnout: -10 });
            return { message: 'Ты вспомнил, почему начинал. Вспыхнула искра!' };
          } else {
            _mgr.applyActionEffects(0, { mood: -15, burnout: 10 });
            return { message: 'Даже воспоминания не помогают. Все кажется далеким...' };
          }
        }
      }
    ]
  },
  {
    id: 'burnout_physical_exhaustion',
    category: 'burnout',
    title: 'Физическое истощение',
    description: 'Тело отказывается слушаться. Каждое движение дается с трудом.',
    probabilityWeight: 50,
    cooldownDays: 20,
    condition: (s: any) => s.burnout > 80,
    choices: [
      {
        text: 'Взять больничный',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 10, stress: -20, burnout: -30, money: -50 });
          return { message: 'Ты взял перерыв. Потерял деньги, но восстановился.' };
        }
      }
    ]
  },

  // ==================== MORE RARE EVENTS ====================
  {
    id: 'rare_legendary_feat',
    category: 'rare_pos',
    title: 'Взгляд Легенды',
    description: 'Известный продюсер услышал твой трек и предлагает скинуть куплет для его альбома!',
    probabilityWeight: 3, 
    cooldownDays: 999,
    condition: (s: any) => StageProgression.getStageLevel(s.fans) >= 3,
    choices: [
      {
        text: 'Конечно! (Потратить 80 Энергии)',
        effect: (_s: any, _mgr: any) => {
          if (_s.energy < 80) return { message: 'Не хватило энергии записать достойный парт...', dismiss: false };
          _mgr.applyActionEffects(80, { mood: 50, popularity: 20 });
          _mgr.addFans(5000);
          return { message: 'Ты выдал лучший парт в своей жизни! Это исторический момент! (+5000 Фанатов)' };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -20 });
          return { message: 'Ты отказался. Все в шоке. Может зря...' };
        }
      }
    ]
  },
  {
    id: 'rare_label_contract',
    category: 'rare_pos',
    title: 'Контракт с лейблом!',
    description: 'Крупный лейбл предлагает контракт! Это может изменить твою карьеру!',
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 3000 && s.stage >= 4,
    choices: [
      {
        text: 'Подписать контракт',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 60, popularity: 20, money: 2000 });
          _mgr.addFans(8000);
          return { message: 'Ты теперь часть большой семьи! Карьера взлетела! (+8000 Фанатов, +$2000)' };
        }
      },
      {
        text: 'Остаться независимым',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 20 });
          return { message: 'Ты выбрал свободу. Независимость дорогого стоит.' };
        }
      }
    ]
  },
  {
    id: 'rare_award_nomination',
    category: 'rare_pos',
    title: 'Номинация на премию!',
    description: 'Твой трек номинирован на престижную музыкальную премию! Это огромная честь!',
    probabilityWeight: 8,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 5000 && s.stage >= 4,
    choices: [
      {
        text: 'Невероятно!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 50, popularity: 15, money: 300 });
          const fans = 2000 + Math.floor(Math.random() * 3000);
          _mgr.addFans(fans);
          return { message: `Даже номинация - это успех! Медиа освещение принесло огромный буст! (+${fans} Фанатов)` };
        }
      }
    ]
  },
  {
    id: 'rare_scammer',
    category: 'rare_neg',
    title: 'Фейковый промоутер',
    description: 'Человек пообещал устроить тебе тур по стране, взял предоплату и исчез.',
    probabilityWeight: 5,
    cooldownDays: 100,
    condition: (s: any) => s.money > 1000 && StageProgression.getStageLevel(s.fans) >= 2,
    choices: [
      {
        text: 'Блин...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -500, mood: -50, stress: 40 });
          return { message: 'Тебя кинули на бабки ($500). Обидно до жути.' };
        }
      }
    ]
  },
  {
    id: 'rare_health_crisis',
    category: 'rare_neg',
    title: 'Проблемы со здоровьем',
    description: 'Врачи диагностировали серьезную проблему. Нужно срочное лечение!',
    probabilityWeight: 3,
    cooldownDays: 999,
    condition: (s: any) => s.burnout > 85 || (s.stage >= 3 && s.day > 100),
    choices: [
      {
        text: 'Пройти лечение ($800)',
        condition: (s: any) => s.money >= 800,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -800, mood: -30, stress: -40, burnout: -50 });
          return { message: 'Дорого, но здоровье важнее. Ты на пути к восстановлению.' };
        }
      },
      {
        text: 'Терпеть',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -50, stress: 50, burnout: 30 });
          return { message: 'Это было ошибкой. Состояние ухудшается...' };
        }
      }
    ]
  },
  {
    id: 'rare_betrayal',
    category: 'rare_neg',
    title: 'Предательство близкого',
    description: 'Человек, которому ты доверял, слил твои неизданные треки конкурентам!',
    probabilityWeight: 4,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 2000 && s.stage >= 3,
    choices: [
      {
        text: 'Шок...',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -60, stress: 50, popularity: -5 });
          _mgr.addFans(-300);
          return { message: 'Предательство ранит больнее, чем любая критика. (-300 Фанатов)' };
        }
      }
    ]
  },
  {
    id: 'rare_hacker_attack',
    category: 'rare_neg',
    title: 'Взлом аккаунтов',
    description: 'Хакеры взломали все твои аккаунты в соцсетях! Публикуют странные посты от твоего имени!',
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.fans > 1500 && s.stage >= 3,
    choices: [
      {
        text: 'Восстановить контроль',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -40, stress: 50, popularity: -8 });
          _mgr.addFans(-500);
          return { message: 'Удалось вернуть аккаунты, но репутация серьезно пострадала. (-500 Фанатов)' };
        }
      }
    ]
  },

  // ==================== SOCIAL/RELATIONSHIP - Final entries ====================
  {
    id: 'social_friend_party',
    category: 'social',
    title: 'Тусовка',
    description: 'Друзья зовут на крутую вечеринку. Будет много людей, может даже будущие коннекты.',
    probabilityWeight: 40,
    cooldownDays: 15,
    choices: [
      {
        text: 'Идти тусоваться (-50 Энергии, -$30)',
        condition: (s: any) => s.money >= 30,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: -30, mood: 30, stress: -30, burnout: -10 });
          return { message: 'Отлично отдохнул! Нашел пару полезных знакомств.' };
        }
      },
      {
        text: 'Остаться дома и писать музыку',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 5 });
          _mgr.addSkillExp('beatmaking', 10);
          _mgr.addSkillExp('text', 10);
          return { message: 'Друзья обиделись, но ты хорошо поработал.' };
        }
      }
    ]
  },

  // ==================== УНИКАЛЬНЫЕ СОБЫТИЯ ДЛЯ КАЖДОГО ЭТАПА ====================

  // === ЭТАП 1: Школа и андерграунд ===
  {
    id: 'stage1_parents_ultimatum',
    category: 'school',
    title: 'Ультиматум родителей',
    description: 'Мама поставила ультиматум: либо ты сдаёшь экзамены на 4-5, либо она запрещает тебе пользоваться компьютером для музыки.',
    probabilityWeight: 40,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 1 && s.examsPassed === 0 && s.studyReadiness < 50 && s.day > 20,
    choices: [
      {
        text: 'Договориться: буду учиться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { studyReadiness: 20, stress: -15, mood: 10 });
          return { message: 'Ты пообещал учиться. Мама довольна. Нужно соответствовать. (+Учёба, -Стресс)' };
        }
      },
      {
        text: 'Отстоять себя',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { mood: 15, stress: 20 });
            return { message: 'Ты объяснил свою позицию. Родители смягчились, но напряжение осталось.' };
          } else {
            _mgr.applyActionEffects(0, { mood: -20, stress: 30, money: -30 });
            return { message: 'Конфликт вышел жёстким. Мама неделю не разговаривала. (-Деньги на еду)' };
          }
        }
      }
    ]
  },
  {
    id: 'stage1_first_beat_sale',
    category: 'music',
    title: 'Первая продажа бита',
    description: 'Незнакомец в интернете готов купить твой бит за skromnyye деньги. Всего $20, но это первые деньги с музыки!',
    probabilityWeight: 50,
    cooldownDays: 40,
    condition: (s: any) => s.stage === 1 && s.skills.beatmaking.level >= 2,
    choices: [
      {
        text: 'Продать за $20',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: 20, mood: 30 });
          return { message: 'Первые деньги с музыки! Это доказывает, что ты можешь зарабатывать на этом! (+$20)' };
        }
      },
      {
        text: 'Торговаться за $40',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.4) {
            _mgr.applyActionEffects(0, { money: 40, mood: 35 });
            return { message: 'Согласился на $40! Первая продажа по хорошей цене! (+$40)' };
          } else {
            _mgr.applyActionEffects(0, { mood: -5 });
            return { message: 'Покупатель ушёл. Не согласился на $40. Может, прогнул...' };
          }
        }
      }
    ]
  },
  {
    id: 'stage1_underground_cypher',
    category: 'school',
    title: 'Дворовый сайфер',
    description: 'Ребята собрались во дворе на сайфер. Пара местных MC, бит из телефона. Тебя зовут прочитать.',
    probabilityWeight: 35,
    cooldownDays: 30,
    condition: (s: any) => s.stage === 1 && s.skills.flow.level >= 1,
    choices: [
      {
        text: 'Зачитать!',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(20, { mood: 20 });
          _mgr.addSkillExp('flow', 30);
          _mgr.addSkillExp('performance', 20);
          const fans = 5 + Math.floor(Math.random() * 15);
          _mgr.addFans(fans);
          return { message: `Дворовые зауважали! Несколько человек попросили ссылку на треки. (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Понаблюдать',
        effect: (_s: any, _mgr: any) => {
          _mgr.addSkillExp('flow', 10);
          return { message: 'Ты наблюдал и учился. Лучше понял, как надо читать.' };
        }
      }
    ]
  },

  // === ЭТАП 2: Первая квартира, локальная сцена ===
  {
    id: 'stage2_rent_crisis',
    category: 'daily',
    title: 'Хозяин торопит с арендой',
    description: 'Хозяин квартиры звонит в третий раз за неделю. Аренда просрочена, он угрожает выселением.',
    probabilityWeight: 60,
    cooldownDays: 20,
    condition: (s: any) => s.stage === 2 && s.money < 150 && s.livingCostDebt > 0,
    choices: [
      {
        text: 'Отдать всё ($100)',
        condition: (s: any) => s.money >= 100,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -100, stress: 20, mood: -10 });
          return { message: 'Заплатил. Едва сводишь концы с концами. (-$100, +Стресс)' };
        }
      },
      {
        text: 'Попросить отсрочку',
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.5) {
            _mgr.applyActionEffects(0, { stress: 15 });
            return { message: 'Хозяин дал ещё неделю. Нужно срочно заработать.' };
          } else {
            _mgr.applyActionEffects(0, { stress: 40, mood: -25 });
            return { message: 'Хозяин сильно недоволен и требует срочно решить вопрос. Паника!' };
          }
        }
      }
    ]
  },
  {
    id: 'stage2_local_club_invite',
    category: 'music',
    title: 'Приглашение в клуб',
    description: 'Владелец местного клуба слышал о тебе и предлагает выступить на разогреве. Небольшой зал, 50-100 человек.',
    probabilityWeight: 30,
    cooldownDays: 45,
    condition: (s: any) => s.stage === 2 && s.fans >= 200 && s.fans < 2000,
    choices: [
      {
        text: 'Выступить! (-50 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(50, { money: 80, mood: 30, popularity: 4 });
          const fans = 40 + Math.floor(Math.random() * 60);
          _mgr.addFans(fans);
          _mgr.addSkillExp('performance', 50);
          return { message: `Небольшой зал, но огненное выступление! Все попросили имя. (+${fans} Фанатов, +$80)` };
        }
      },
      {
        text: 'Отказаться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10 });
          return { message: 'Ты упустил шанс. Клуб позвал другого исполнителя.' };
        }
      }
    ]
  },

  // === ЭТАП 3: Городская звезда ===
  {
    id: 'stage3_tv_show_invite',
    category: 'media',
    title: 'Приглашение на ТВ-шоу',
    description: 'Продюсер регионального ТВ хочет снять о тебе сюжет в рубрике "Молодые таланты". Это выход на массовую аудиторию!',
    probabilityWeight: 20,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 3 && s.fans >= 2000,
    choices: [
      {
        text: 'Согласиться',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 30, popularity: 8 });
          const fans = 500 + Math.floor(Math.random() * 700);
          _mgr.addFans(fans);
          return { message: `Сюжет вышел на региональном ТВ! Тебя увидели тысячи людей. (+${fans} Фанатов)` };
        }
      },
      {
        text: 'Привести стилиста ($80)',
        condition: (s: any) => s.money >= 80,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { money: -80, mood: 35, popularity: 12 });
          const fans = 900 + Math.floor(Math.random() * 600);
          _mgr.addFans(fans);
          return { message: `Образ был идеальным! Тебя запомнили. (+${fans} Фанатов, +Популярность)` };
        }
      }
    ]
  },
  {
    id: 'stage3_producer_deal',
    category: 'music',
    title: 'Предложение от продюсера',
    description: 'Известный в городе продюсер предлагает взять тебя под крыло. Он обещает доступ к топовой студии и контактам.',
    probabilityWeight: 15,
    cooldownDays: 80,
    condition: (s: any) => s.stage === 3 && s.fans >= 3000,
    choices: [
      {
        text: 'Подписать соглашение (30% от дохода)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 30, popularity: 10 });
          _mgr.addFans(1000);
          _mgr.addSkillExp('promotion', 60);
          return { message: 'Продюсер открыл двери. Карьера резко пошла вверх! (+1000 Фанатов)' };
        }
      },
      {
        text: 'Остаться независимым',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 15, stress: 10 });
          _mgr.addSkillExp('promotion', 20);
          return { message: 'Ты отказался. Независимость ценна, но путь будет тяжелее.' };
        }
      }
    ]
  },

  // === ЭТАП 4: Почти легенда ===
  {
    id: 'stage4_bad_contract_problem',
    category: 'rare_neg',
    title: 'Претензия от лейбла',
    description: 'Лейбл заявляет, что ты нарушил условия контракта. Юристы требуют $1500 или права на 5 твоих треков.',
    probabilityWeight: 15,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 4 && s.fans >= 10000,
    choices: [
      {
        text: 'Заплатить ($1500)',
        condition: (s: any) => s.money >= 1500,
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { money: -1500, stress: 30, mood: -20 });
          return { message: 'Дорогой урок. Надо внимательнее читать контракты. (-$1500)' };
        }
      },
      {
        text: 'Нанять адвоката ($400)',
        condition: (s: any) => s.money >= 400,
        effect: (_s: any, _mgr: any) => {
          if (Math.random() > 0.45) {
            _mgr.applyActionEffects(0, { money: -400, mood: 15, stress: 20 });
            return { message: 'Адвокат выиграл! Ты освободился от претензий. (-$400)' };
          } else {
            _mgr.applyActionEffects(0, { money: -400, mood: -30, popularity: -5, stress: 40 });
            return { message: 'Суд проигран. Репутация подмочена, деньги потрачены. (-$400, -Популярность)' };
          }
        }
      }
    ]
  },
  {
    id: 'stage4_national_feature_request',
    category: 'music',
    title: 'Запрос от топ-артиста',
    description: 'Известный на федеральном уровне артист видел твои концерты и предлагает совместный трек для своего альбома.',
    probabilityWeight: 10,
    cooldownDays: 100,
    condition: (s: any) => s.stage === 4 && s.fans >= 15000,
    choices: [
      {
        text: 'Записать фит (-70 Энергии)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(70, { mood: 50, popularity: 15, money: 500 });
          const fans = 3000 + Math.floor(Math.random() * 5000);
          _mgr.addFans(fans);
          return { message: `Трек попал в чарты! Аудитория топ-артиста стала твоей. (+${fans} Фанатов, +$500)` };
        }
      },
      {
        text: 'Отказаться (условия не устраивают)',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: -10, stress: 10 });
          return { message: 'Ты отказался. Индустрия удивлена. Может, пожалеешь...' };
        }
      }
    ]
  },

  // === ЭТАП 5: Легенда ===
  {
    id: 'stage5_hall_of_fame',
    category: 'rare_pos',
    title: 'Зал Славы',
    description: 'Тебя вносят в Зал Музыкальной Slavы страны. Это историческое признание. Вся индустрия celebrирует!',
    probabilityWeight: 5,
    cooldownDays: 999,
    condition: (s: any) => s.stage === 5 && s.fans >= 70000,
    choices: [
      {
        text: 'Принять награду',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { mood: 80, popularity: 25, money: 3000 });
          _mgr.addFans(15000);
          return { message: 'ЛЕГЕНДА. Твоё имя теперь в истории музыки навсегда. (+15000 Фанатов, +$3000)' };
        }
      }
    ]
  },
  {
    id: 'stage5_mentoring_artist',
    category: 'social',
    title: 'Наставничество',
    description: 'Молодой артист просит тебя стать его ментором. Ты видишь в нём себя 10 лет назад.',
    probabilityWeight: 25,
    cooldownDays: 60,
    condition: (s: any) => s.stage === 5,
    choices: [
      {
        text: 'Взять под крыло',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(30, { mood: 40, popularity: 5, burnout: -15 });
          return { message: 'Наставничество даёт смысл. Ты передаёшь знания и чувствуешь себя нужным.' };
        }
      },
      {
        text: 'Отказаться — нет времени',
        effect: (_s: any, _mgr: any) => {
          _mgr.applyActionEffects(0, { stress: -5 });
          return { message: 'Ты слишком занят. Может, позже.' };
        }
      }
    ]
  }
];

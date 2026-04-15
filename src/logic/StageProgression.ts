import { I18n } from '../i18n/I18n';
export interface StageInfo {
  level: number;
  name: string;
  nameRu: string;
  fansRequired: number;
  storyGoal: string;
  pressure: string;
  newUnlocks: string[];
  bonuses: string[];
}

export const STAGE_DEFINITIONS: StageInfo[] = [
  {
    level: 1,
    name: I18n.t('Школа и первая популярность'),
    nameRu: 'Начало пути',
    fansRequired: 0,
    storyGoal: 'Накопить на первую аппаратуру и доказать семье, что музыка — это серьезно.',
    pressure: 'Родители просят больше внимания к учебе. Карманных денег нет, приходится брать низкооплачиваемые смены.',
    newUnlocks: ['Подработки: Официант, Грузчик', 'Аренда дешевых битов', 'Базовое оборудование: поролон, фильтры'],
    bonuses: ['Нет счетов за квартиру', 'Еда от мамы']
  },
  {
    level: 2,
    name: I18n.t('Локальная звезда'),
    nameRu: 'Съемная квартира',
    fansRequired: 250,
    storyGoal: 'Удержаться на плаву одному. Оплачивать жилье и не вернуться домой с позором.',
    pressure: 'Появились еженедельные расходы на аренду. Хозяин квартиры грозится выселить, если просрочишь хоть день.',
    newUnlocks: ['Оборудование: MIDI, Вокал-чейн', 'Новые подработки: Офис, Гострайт', 'Лизинг качественных битов'],
    bonuses: ['Свобода от родителей', 'Копеечка с монетизации']
  },
  {
    level: 3,
    name: I18n.t('Звезда города'),
    nameRu: 'Проблемы семьи',
    fansRequired: 3000,
    storyGoal: 'Помочь семье закрыть внезапные расходы и собрать профессиональную студию.',
    pressure: 'Звонок от мамы: коллекторы угрожают забрать ее квартиру. Нужно срочно делать реальные деньги на музыке!',
    newUnlocks: ['Профи-мониторы и преампы', 'Работа: Саунд-дизайн', 'Возможность делать Эксклюзив'],
    bonuses: ['Локальный хайп', 'Дорогие клубные концерты']
  },
  {
    level: 4,
    name: I18n.t('Почти легенда'),
    nameRu: 'Кабальный контракт',
    fansRequired: 35000,
    storyGoal: 'Пробиться в топ-чарты и откупиться от невыгодного контракта с ранним продюсером.',
    pressure: 'Статус вырос, но и расходы стали безумными. Продюсер тянет из тебя процент, а поддержание имиджа сжигает бюджет.',
    newUnlocks: ['Консоль для мастеринга', 'Подработка: Продюсер новичка', 'ТВ-Промо и национальные туры'],
    bonuses: ['Миллионные стримы', 'Появление спонсоров']
  },
  {
    level: 5,
    name: I18n.t('Топ-1 артист'),
    nameRu: 'Вершина Мира',
    fansRequired: 500000,
    storyGoal: 'Заработать статус легенды индустрии и сколотить миллионный капитал для будущих поколений.',
    pressure: 'Один провал — и тебя забудут. Ты должен тратить огромные деньги на лучшее промо и клипы, чтобы оставаться в топе.',
    newUnlocks: ['Световой сетап и ПРО-камера', 'Крупнейшие мировые туры', 'ПРО-контент релизы'],
    bonuses: ['Платиновые диски', 'Жизнь без лимитов']
  }
];

export class StageProgression {
  static getStageInfoByLevel(level: number): StageInfo {
    const safeLevel = Math.max(1, Math.min(5, level));
    return STAGE_DEFINITIONS[safeLevel - 1];
  }

  static getStageName(fans: number): string {
    const stage = this.getStageInfo(fans);
    return stage.nameRu;
  }

  static getStageLevel(fans: number): number {
    if (fans < 250) return 1;
    if (fans < 3000) return 2;
    if (fans < 35000) return 3;
    if (fans < 500000) return 4;
    return 5;
  }

  static getStageInfo(fans: number): StageInfo {
    const level = this.getStageLevel(fans);
    return STAGE_DEFINITIONS[level - 1];
  }

  static getNextStageInfo(currentFans: number): StageInfo | null {
    const currentLevel = this.getStageLevel(currentFans);
    if (currentLevel >= 5) return null;
    return STAGE_DEFINITIONS[currentLevel];
  }

  static getProgressToNextStage(fans: number): number {
    const currentLevel = this.getStageLevel(fans);
    if (currentLevel >= 5) return 100;
    
    const nextStage = STAGE_DEFINITIONS[currentLevel];
    const prevStage = STAGE_DEFINITIONS[currentLevel - 1];
    
    const required = nextStage.fansRequired - prevStage.fansRequired;
    const current = fans - prevStage.fansRequired;
    
    return Math.min(100, Math.floor((current / required) * 100));
  }

  static checkStageUp(oldFans: number, newFans: number): StageInfo | null {
    const oldStage = this.getStageLevel(oldFans);
    const newStage = this.getStageLevel(newFans);
    
    if (newStage > oldStage) {
      return STAGE_DEFINITIONS[newStage - 1];
    }
    return null;
  }
}


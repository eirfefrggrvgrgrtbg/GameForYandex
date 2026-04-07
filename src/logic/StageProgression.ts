export interface StageInfo {
  level: number;
  name: string;
  nameRu: string;
  fansRequired: number;
  description: string;
  newUnlocks: string[];
  bonuses: string[];
}

export const STAGE_DEFINITIONS: StageInfo[] = [
  {
    level: 1,
    name: 'Школа и первая популярность',
    nameRu: 'Школа и первая популярность',
    fansRequired: 0,
    description: 'Ты только начинаешь. Балансируй между школой и музыкой.',
    newUnlocks: ['Базовая запись треков', 'Школьные концерты', 'Локальные баттлы'],
    bonuses: ['Поддержка родителей', 'Карманные деньги']
  },
  {
    level: 2,
    name: 'Локальная звезда',
    nameRu: 'Локальная звезда',
    fansRequired: 500,
    description: 'Тебя знают в районе. Пора зарабатывать на жизнь.',
    newUnlocks: ['Работа на полставки', 'Платные концерты', 'Локальные медиа'],
    bonuses: ['Собственная студия', 'Базовое продвижение']
  },
  {
    level: 3,
    name: 'Звезда города',
    nameRu: 'Звезда города',
    fansRequired: 2000,
    description: 'Весь город знает твоё имя. Карьера становится серьёзной.',
    newUnlocks: ['Клипы', 'Большие концерты', 'Радио и ТВ'],
    bonuses: ['Интерес лейблов', 'Профессиональное оборудование', 'Менеджмент']
  },
  {
    level: 4,
    name: 'Почти легенда',
    nameRu: 'Почти легенда',
    fansRequired: 10000,
    description: 'Тебя знает вся страна. Туры, награды, большие деньги.',
    newUnlocks: ['Туры по стране', 'Номинации на премии', 'Крупные контракты'],
    bonuses: ['Национальное признание', 'Спонсорские контракты', 'VIP статус']
  },
  {
    level: 5,
    name: 'Топ-1 артист',
    nameRu: 'Топ-1 артист',
    fansRequired: 50000,
    description: 'Ты на вершине мира. Куда дальше?',
    newUnlocks: ['Мировые туры', 'Платиновые альбомы', 'Опция выхода на пенсию'],
    bonuses: ['Международная слава', 'Огромные гонорары', 'Возможность уйти на покой']
  }
];

export class StageProgression {
  static getStageName(fans: number): string {
    const stage = this.getStageInfo(fans);
    return stage.nameRu;
  }

  static getStageLevel(fans: number): number {
    if (fans < 500) return 1;
    if (fans < 2000) return 2;
    if (fans < 10000) return 3;
    if (fans < 50000) return 4;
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

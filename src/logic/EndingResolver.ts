import { I18n } from '../i18n/I18n';
import { PlayerState } from '../core/PlayerState';
import { StageProgression } from './StageProgression';

export type EndingType = 
  | 'factory_failure'
  | 'died_nobody'
  | 'local_nobody'
  | 'city_star'
  | 'almost_legend'
  | 'top_artist'
  | 'thailand';

export interface EndingInfo {
  id: EndingType;
  title: string;
  titleRu: string;
  category: 'BAD' | 'NEUTRAL' | 'GOOD' | 'GREAT' | 'EXCELLENT' | 'IDEAL';
  summary: string;
  narrative: string[];
  color: string;
}

export const ENDING_DEFINITIONS: Record<EndingType, EndingInfo> = {
  factory_failure: {
    id: 'factory_failure',
    title: I18n.t('Рабочий на заводе'),
    titleRu: 'Рабочий на заводе',
    category: 'BAD',
    summary: 'Ты так и не стал рэпером. Мечты остались мечтами.',
    narrative: [
      'Ты провалил финальный экзамен в третий раз. Родители были в ярости.',
      'Музыкальная карьера так и не взлетела. День за днём ты работаешь на заводе.',
      'Иногда, идя домой после смены, ты напеваешь старые панчи...',
      'Что было бы, если бы ты не сдался?'
    ],
    color: '#441111'
  },
  died_nobody: {
    id: 'died_nobody',
    title: I18n.t('Сгорел дотла'),
    titleRu: 'Сгорел дотла',
    category: 'BAD',
    summary: 'Индустрия разжевала тебя и выплюнула.',
    narrative: [
      'Стресс, выгорание, бесконечная гонка... Ты не выдержал.',
      'Деньги кончились. Фанаты забыли. Здоровье подорвано.',
      'Ты бросил музыку и исчез из поля зрения.',
      'Некоторые ещё помнят твои первые треки, но это уже история.'
    ],
    color: '#331111'
  },
  local_nobody: {
    id: 'local_nobody',
    title: I18n.t('Локальный никто'),
    titleRu: 'Локальный никто',
    category: 'NEUTRAL',
    summary: 'Маленькая фан-база, стабильность, но не прорыв.',
    narrative: [
      'Ты выступаешь на локальных площадках. Есть преданные фанаты.',
      'Иногда задаёшься вопросом: что если бы рискнул больше?',
      'Но ты доволен. Делаешь музыку, зарабатываешь на жизнь.',
      'Может, это и есть настоящий успех?'
    ],
    color: '#444422'
  },
  city_star: {
    id: 'city_star',
    title: I18n.t('Звезда города'),
    titleRu: 'Звезда города',
    category: 'GOOD',
    summary: 'Уважаемый артист в своём городе. Стабильная карьера.',
    narrative: [
      'Весь город знает твоё имя. Концерты собирают полные залы.',
      'Ты зарабатываешь на жизнь любимым делом. Это не мало.',
      'Может, ты не покорил мир, но ты покорил свой город.',
      'И это уже большая победа.'
    ],
    color: '#224422'
  },
  almost_legend: {
    id: 'almost_legend',
    title: I18n.t('Почти легенда'),
    titleRu: 'Почти легенда',
    category: 'GREAT',
    summary: 'Национальное признание, туры, награды, солидное наследие.',
    narrative: [
      'Ты сделал это. Тебя знает вся страна.',
      'Твои треки крутят на радио. Фанаты по всей стране.',
      'Ты играешь на больших площадках и живёшь своей мечтой.',
      'Ты вошёл в историю местного рэпа. Твоё имя не забудут.'
    ],
    color: '#222244'
  },
  top_artist: {
    id: 'top_artist',
    title: I18n.t('Топ-артист'),
    titleRu: 'Топ-артист',
    category: 'EXCELLENT',
    summary: 'Номер один. Слава и высокий темп. Но какой ценой?',
    narrative: [
      'Ты на вершине. Миллионы фанатов. Деньги льются рекой.',
      'Но стресс, выгорание, бесконечные туры...',
      'Ты достиг всего, о чём мечтал. Но счастлив ли ты?',
      'Слава — это яркий, но сложный путь.'
    ],
    color: '#442244'
  },
  thailand: {
    id: 'thailand',
    title: I18n.t('Пауза у океана'),
    titleRu: 'Пауза у океана',
    category: 'IDEAL',
    summary: 'Покорил мир, заработал состояние, ушёл на пике. Живёшь мечтой.',
    narrative: [
      'Ты сделал всё. Стал номером один. Заработал миллионы.',
      'И ты вовремя понял: пора остановиться.',
      'Теперь ты живёшь на берегу океана и сам выбираешь темп.',
      'Никакого стресса. Никаких дедлайнов. Просто жизнь.',
      'Ты красиво завершил карьерный марафон.'
    ],
    color: '#114422'
  }
};

export class EndingResolver {
  static resolveEnding(state: PlayerState): EndingInfo {
    // Check for Thailand ending (IDEAL)
    if (this.checkThailandEnding(state)) {
      return ENDING_DEFINITIONS.thailand;
    }
    
    // Check for factory/school failure (BAD)
    if (this.checkFactoryFailure(state)) {
      return ENDING_DEFINITIONS.factory_failure;
    }
    
    // Check for died as nobody (BAD)
    if (this.checkDiedNobody(state)) {
      return ENDING_DEFINITIONS.died_nobody;
    }
    
    // Check stage-based endings
    const stage = StageProgression.getStageLevel(state.fans);
    
    if (stage >= 5) {
      return ENDING_DEFINITIONS.top_artist;
    }
    
    if (stage >= 4) {
      return ENDING_DEFINITIONS.almost_legend;
    }
    
    if (stage >= 3) {
      return ENDING_DEFINITIONS.city_star;
    }
    
    // Default: local nobody
    return ENDING_DEFINITIONS.local_nobody;
  }

  private static checkThailandEnding(state: PlayerState): boolean {
    // Must be stage 5, rich, and burned out
    // Also needs special "retire" flag that would be set by a choice
    const stageByFans = StageProgression.getStageLevel(state.fans);
    const hasStageFive = state.stage >= 5 || stageByFans >= 5;
    const hasRetireFlag = (state as any).retiredToThailand === true;

    return hasStageFive &&
           state.money >= 2000000 &&
           state.popularity >= 100 &&
           hasRetireFlag;
  }

  private static checkFactoryFailure(state: PlayerState): boolean {
    // Failed school exams and never progressed
    const stage = StageProgression.getStageLevel(state.fans);
    const failedExams = state.examAttemptsLeft <= 0;
    const stuckInSchool = state.stage === 1 && state.day > 200;

    return (failedExams && stage <= 1) || stuckInSchool;
  }

  private static checkDiedNobody(state: PlayerState): boolean {
    // Extreme burnout or broke and broken
    const extremeBurnout = state.burnout >= 100;
    const brokeAndBroken = state.money <= 0 && state.mood < 20 && state.stress > 80;
    
    return extremeBurnout || brokeAndBroken;
  }

  static shouldTriggerEnding(state: PlayerState): boolean {
    // Trigger ending if:
    // 1. Reached day limit (500 days)
    // 2. Burnout at 100
    // 3. Failed school multiple times
    // 4. Player chose to retire
    
    if (state.day >= 500) return true;
    if (state.burnout >= 100) return true;
    if (state.examAttemptsLeft <= 0 && state.stage === 1) return true;
    if ((state as any).retiredToThailand) return true;
    
    return false;
  }
}

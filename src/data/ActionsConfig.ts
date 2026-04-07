import { PlayerState, TimePhase } from '../core/PlayerState';

export interface ActionDef {
  id: string;
  name: string;
  shortName?: string;
  description: string;
  energyCost: number;
  allowedPhases: TimePhase[];
  minStage: number;
  minMoney?: number;
  minSkills?: Partial<Record<keyof PlayerState['skills'], number>>;
  effect: Partial<PlayerState>;
  skillExp?: Partial<Record<keyof PlayerState['skills'], number>>;
  minigameLaunch?: string;
  panel: string;
  feedback?: string; // Flavor text after executing the action
}

export const ActionsConfig: ActionDef[] = [
  {
    id: 'do_homework',
    name: 'Домашка',
    shortName: 'Домашка',
    description: 'Поднять готовность к срезу и финалам.',
    energyCost: 20,
    allowedPhases: ['Morning', 'Day', 'Evening'],
    minStage: 1,
    effect: { studyReadiness: +20, stress: +10 },
    skillExp: { schoolStudy: 20 },
    panel: 'SchoolPanel',
    feedback: 'Ты закрыл половину тестов. Голова гудит от формул.'
  },
  {
    id: 'hire_tutor',
    name: 'Репетитор',
    shortName: 'Репетитор',
    description: 'Быстрый буст подготовки за деньги.',
    energyCost: 30,
    allowedPhases: ['Morning', 'Evening'],
    minStage: 1,
    minMoney: 20,
    effect: { studyReadiness: +40, money: -20, stress: +5 },
    skillExp: { schoolStudy: 35 },
    panel: 'SchoolPanel',
    feedback: 'Минус деньги, зато препод разжевал самую сложную тему.'
  },
  {
    id: 'write_lyrics',
    name: 'Писать текст',
    shortName: 'Текст',
    description: 'Выплеснуть накопившуюся злость и хандру в рифмы. Качает "Текст".',
    energyCost: 15,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { mood: +10 },
    skillExp: { text: 20 },
    panel: 'StudioPanel',
    feedback: 'Написан мощный куплет. Кажется, в этом есть потенциал.'
  },
  {
    id: 'make_beat',
    name: 'Делать бит',
    shortName: 'Бит',
    description: 'Экспериментировать с драм-партиями и сэмплами до боли в спине.',
    energyCost: 20,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { stress: +5 },
    skillExp: { beatmaking: 20 },
    panel: 'StudioPanel',
    feedback: 'Крутой бас. Главное теперь не забросить этот проект.'
  }
];

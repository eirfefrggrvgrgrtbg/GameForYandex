import { I18n } from '../i18n/I18n';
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
    name: I18n.t('Домашка'),
    shortName: I18n.t('Домашка'),
    description: I18n.t('Поднять готовность к срезу и финалам.'),
    energyCost: 20,
    allowedPhases: ['Morning', 'Day', 'Evening'],
    minStage: 1,
    effect: { studyReadiness: +20, stress: +10 },
    panel: 'SchoolPanel',
    feedback: I18n.t('Ты закрыл половину тестов. Голова гудит от формул.')
  },
  {
    id: 'hire_tutor',
    name: I18n.t('Репетитор'),
    shortName: I18n.t('Репетитор'),
    description: I18n.t('Быстрый буст подготовки за деньги.'),
    energyCost: 30,
    allowedPhases: ['Morning', 'Evening'],
    minStage: 1,
    minMoney: 20,
    effect: { studyReadiness: +40, money: -20, stress: +5 },
    panel: 'SchoolPanel',
    feedback: I18n.t('Минус деньги, зато препод разжевал самую сложную тему.')
  },
  {
    id: 'write_lyrics',
    name: I18n.t('Писать текст'),
    shortName: I18n.t('Текст'),
    description: 'Перевести накопившиеся эмоции в рифмы. Качает "Текст".',
    energyCost: 15,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { mood: +10 },
    skillExp: { text: 20 },
    panel: 'StudioPanel',
    feedback: I18n.t('Написан мощный куплет. Кажется, в этом есть потенциал.')
  },
  {
    id: 'make_beat',
    name: I18n.t('Делать бит'),
    shortName: I18n.t('Бит'),
    description: I18n.t('Экспериментировать с драм-партиями и сэмплами до боли в спине.'),
    energyCost: 20,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { stress: +5 },
    skillExp: { beatmaking: 20 },
    panel: 'StudioPanel',
    feedback: I18n.t('Крутой бас. Главное теперь не забросить этот проект.')
  }
];

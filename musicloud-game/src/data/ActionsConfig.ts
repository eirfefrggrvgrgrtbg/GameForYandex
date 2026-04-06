import { PlayerState, TimePhase } from '../core/PlayerState';

export interface ActionDef {
  id: string;
  name: string;
  description: string;
  energyCost: number;
  allowedPhases: TimePhase[];
  minStage: number;
  effect: Partial<PlayerState>;
  skillExp?: Partial<Record<keyof PlayerState['skills'], number>>; // e.g. { text: 50, flow: 20 }
  minigameLaunch?: string; // If set, launches this scene instead of direct resolve
  panel: string;
}

export const ActionsConfig: ActionDef[] = [
  {
    id: 'do_homework',
    name: 'Сделать домашку',
    description: 'Скучно, но нужно. Повышает готовность к учебе, повышает стресс.',
    energyCost: 20,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { studyReadiness: +20, stress: +5 },
    panel: 'SchoolPanel'
  },
  {
    id: 'hire_tutor',
    name: 'Занятие с репетитором',
    description: 'Сильно повышает готовность, но бьет по кошельку.',
    energyCost: 30,
    allowedPhases: ['Evening'],
    minStage: 1,
    effect: { studyReadiness: +40, money: -20, stress: +5 },
    panel: 'SchoolPanel'
  },
  {
    id: 'write_lyrics',
    name: 'Писать тексты',
    description: 'Качаешь скилл "Текст", улучшаешь настроение.',
    energyCost: 15,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { mood: +5 },
    skillExp: { text: 20 },
    panel: 'StudioPanel'
  },
  {
    id: 'make_beat',
    name: 'Писать бит',
    description: 'Открываешь FL Studio. Качаешь скилл "Биты".',
    energyCost: 20,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: {},
    skillExp: { beatmaking: 20 },
    panel: 'StudioPanel'
  },
  {
    id: 'part_time_job',
    name: 'Подработка',
    description: 'Разносить листовки, чтобы купить микрофон.',
    energyCost: 40,
    allowedPhases: ['Day', 'Evening'],
    minStage: 1,
    effect: { money: +40, mood: -15, stress: +20 },
    panel: 'WorkPanel'
  },
  {
    id: 'rest_at_home',
    name: 'Отдых (YouTube / Видеоигры)',
    description: 'Восстановить энергию и снизить стресс.',
    energyCost: -30, 
    allowedPhases: ['Morning', 'Day', 'Evening'],
    minStage: 1,
    effect: { mood: +20, stress: -20 },
    panel: 'Hub' 
  }
];

import { I18n } from '../i18n/I18n';
export type ConcertTier = 'niche' | 'medium' | 'high';

export interface ConcertAnswerEffects {
  money: number;
  fans: number;
  listens: number;
  popularity: number;
  stress: number;
  mood: number;
  note?: string;
}

export interface ConcertAnswer {
  id: string;
  text: string;
  effects: ConcertAnswerEffects;
}

export interface ConcertScenario {
  id: string;
  tier: ConcertTier;
  text: string;
  answers: ConcertAnswer[];
}

export const CONCERT_SCENARIOS: ConcertScenario[] = [
  // NICHE (small venue, low risk)
  {
    id: 'niche_soundcheck_delay',
    tier: 'niche',
    text: I18n.t('Саундчек затянулся, публика начинает скучать. Что делаешь?'),
    answers: [
      { id: 'a', text: I18n.t('Выходишь раньше и общаешься с залом'), effects: { money: 25, fans: 18, listens: 42, popularity: 0, stress: 4, mood: 3, note: 'Контакт с залом дал теплую реакцию.' } },
      { id: 'b', text: I18n.t('Просишь DJ включить плейлист и ждешь спокойно'), effects: { money: 8, fans: 9, listens: 20, popularity: 0, stress: -2, mood: 1 } },
      { id: 'c', text: I18n.t('Нервничаешь и откладываешь старт еще на 10 минут'), effects: { money: -8, fans: -4, listens: 0, popularity: 0, stress: 6, mood: -3 } },
    ],
  },
  {
    id: 'niche_microphone_choice',
    tier: 'niche',
    text: I18n.t('Микрофон фонит. Техник предлагает запасной, но он тише.'),
    answers: [
      { id: 'a', text: I18n.t('Берешь запасной и адаптируешь подачу'), effects: { money: 20, fans: 15, listens: 35, popularity: 0, stress: 2, mood: 2 } },
      { id: 'b', text: I18n.t('Оставляешь старый и надеешься на удачу'), effects: { money: 6, fans: 5, listens: 14, popularity: 0, stress: 5, mood: -1 } },
      { id: 'c', text: I18n.t('Срываешься на техников'), effects: { money: -10, fans: -5, listens: 0, popularity: 0, stress: 8, mood: -4 } },
    ],
  },
  {
    id: 'niche_freestyle_call',
    tier: 'niche',
    text: I18n.t('Кто-то из зала просит фристайл между треками.'),
    answers: [
      { id: 'a', text: I18n.t('Импровизируешь и качаешь толпу'), effects: { money: 28, fans: 20, listens: 60, popularity: 1, stress: 5, mood: 4 } },
      { id: 'b', text: I18n.t('Вежливо отказываешься и идешь по сетлисту'), effects: { money: 12, fans: 7, listens: 22, popularity: 0, stress: -1, mood: 1 } },
    ],
  },
  {
    id: 'niche_merch_table',
    tier: 'niche',
    text: I18n.t('После трека часть людей подходит к мерчу.'),
    answers: [
      { id: 'a', text: I18n.t('Выходишь к ним сам, фоткаешься'), effects: { money: 30, fans: 16, listens: 40, popularity: 0, stress: 2, mood: 3 } },
      { id: 'b', text: I18n.t('Оставляешь все менеджеру'), effects: { money: 18, fans: 9, listens: 18, popularity: 0, stress: -1, mood: 0 } },
      { id: 'c', text: I18n.t('Игнорируешь и уходишь в гримерку'), effects: { money: -6, fans: -3, listens: 0, popularity: 0, stress: 3, mood: -2 } },
    ],
  },
  {
    id: 'niche_local_blogger',
    tier: 'niche',
    text: I18n.t('Локальный блогер просит короткий комментарий о твоем треке.'),
    answers: [
      { id: 'a', text: I18n.t('Даешь короткий внятный комментарий'), effects: { money: 14, fans: 11, listens: 46, popularity: 0, stress: 1, mood: 2 } },
      { id: 'b', text: I18n.t('Отвечаешь резко: «не до этого»'), effects: { money: -5, fans: -4, listens: 0, popularity: 0, stress: 4, mood: -2 } },
    ],
  },
  {
    id: 'niche_final_track',
    tier: 'niche',
    text: I18n.t('Перед финальным треком зал просит «что-то пожестче».'),
    answers: [
      { id: 'a', text: I18n.t('Меняешь финал на более бодрый трек'), effects: { money: 22, fans: 17, listens: 55, popularity: 0, stress: 4, mood: 3 } },
      { id: 'b', text: I18n.t('Оставляешь плановый спокойный финал'), effects: { money: 9, fans: 6, listens: 18, popularity: 0, stress: 0, mood: 1 } },
      { id: 'c', text: I18n.t('Резко обрываешь сет и уходишь'), effects: { money: -10, fans: -5, listens: 0, popularity: 0, stress: 7, mood: -5 } },
    ],
  },

  // MEDIUM (mid venue, medium risk)
  {
    id: 'medium_stage_entry',
    tier: 'medium',
    text: I18n.t('На выходе на сцену свет режет глаза, ты не слышишь бит в мониторах.'),
    answers: [
      { id: 'a', text: I18n.t('Сигналишь звукарю и держишь темп с толпой'), effects: { money: 70, fans: 34, listens: 120, popularity: 1, stress: 7, mood: 4 } },
      { id: 'b', text: I18n.t('Игнорируешь и поешь вслепую'), effects: { money: 24, fans: 10, listens: 45, popularity: 0, stress: 10, mood: -1 } },
      { id: 'c', text: I18n.t('Останавливаешь трек и ругаешься в микрофон'), effects: { money: -20, fans: -8, listens: 0, popularity: 0, stress: 12, mood: -6 } },
    ],
  },
  {
    id: 'medium_security_incident',
    tier: 'medium',
    text: I18n.t('У сцены толкотня, охрана просит сделать паузу.'),
    answers: [
      { id: 'a', text: I18n.t('Делаешь паузу, успокаиваешь зал'), effects: { money: 58, fans: 30, listens: 98, popularity: 0, stress: 5, mood: 3 } },
      { id: 'b', text: I18n.t('Продолжаешь без паузы'), effects: { money: 30, fans: 12, listens: 62, popularity: 0, stress: 10, mood: -1 } },
      { id: 'c', text: I18n.t('Провоцируешь «все к сцене!»'), effects: { money: -25, fans: -10, listens: 0, popularity: 0, stress: 12, mood: -8 } },
    ],
  },
  {
    id: 'medium_guest_artist',
    tier: 'medium',
    text: I18n.t('Гостевой артист опаздывает на совместный номер.'),
    answers: [
      { id: 'a', text: I18n.t('Перестраиваешь номер в соло-версию'), effects: { money: 64, fans: 28, listens: 105, popularity: 1, stress: 6, mood: 2 } },
      { id: 'b', text: I18n.t('Ждешь его на сцене'), effects: { money: 8, fans: 3, listens: 12, popularity: 0, stress: 9, mood: -4 } },
    ],
  },
  {
    id: 'medium_backstage_interview',
    tier: 'medium',
    text: I18n.t('Перед выходом журналист просит короткое интервью.'),
    answers: [
      { id: 'a', text: I18n.t('Делаешь коротко и по делу'), effects: { money: 35, fans: 24, listens: 130, popularity: 1, stress: 4, mood: 2 } },
      { id: 'b', text: I18n.t('Отказываешься и бережешь концентрацию'), effects: { money: 52, fans: 16, listens: 65, popularity: 0, stress: -2, mood: 1 } },
      { id: 'c', text: I18n.t('Резко отвечаешь на камеру'), effects: { money: -18, fans: -10, listens: 0, popularity: -1, stress: 8, mood: -6 } },
    ],
  },
  {
    id: 'medium_encore',
    tier: 'medium',
    text: I18n.t('Зал скандирует «еще!», а ты уже выжат.'),
    answers: [
      { id: 'a', text: I18n.t('Выходишь на бис с коротким медли'), effects: { money: 85, fans: 44, listens: 170, popularity: 1, stress: 10, mood: 5 } },
      { id: 'b', text: I18n.t('Обещаешь новый релиз и завершаешь'), effects: { money: 48, fans: 22, listens: 80, popularity: 0, stress: 2, mood: 1 } },
      { id: 'c', text: I18n.t('Просто уходишь'), effects: { money: -22, fans: -9, listens: 0, popularity: 0, stress: 7, mood: -5 } },
    ],
  },
  {
    id: 'medium_sound_glitch',
    tier: 'medium',
    text: I18n.t('На припеве пропадает фонограмма.'),
    answers: [
      { id: 'a', text: I18n.t('Делаешь а капелла и подключаешь зал'), effects: { money: 74, fans: 40, listens: 190, popularity: 2, stress: 11, mood: 6 } },
      { id: 'b', text: I18n.t('Прерываешь трек и просишь перезапуск'), effects: { money: 26, fans: 12, listens: 55, popularity: 0, stress: 8, mood: -1 } },
      { id: 'c', text: I18n.t('Срываешься на команду'), effects: { money: -25, fans: -10, listens: 0, popularity: -1, stress: 12, mood: -8 } },
    ],
  },
  {
    id: 'medium_ticket_split',
    tier: 'medium',
    text: I18n.t('Промоутер предлагает пересчитать долю с билетов прямо после сета.'),
    answers: [
      { id: 'a', text: I18n.t('Спокойно торгуешься и фиксируешь цифры'), effects: { money: 90, fans: 14, listens: 60, popularity: 0, stress: 3, mood: 2 } },
      { id: 'b', text: I18n.t('Соглашаешься без проверки'), effects: { money: 20, fans: 6, listens: 22, popularity: 0, stress: 1, mood: 0 } },
      { id: 'c', text: I18n.t('Идешь в жесткий конфликт'), effects: { money: -25, fans: -6, listens: 0, popularity: 0, stress: 12, mood: -7 } },
    ],
  },

  // HIGH (arena, high stakes)
  {
    id: 'high_live_broadcast',
    tier: 'high',
    text: I18n.t('Выход в прямой эфир: один дубль, второй попытки не будет.'),
    answers: [
      { id: 'a', text: I18n.t('Держишь фокус и работаешь спокойно'), effects: { money: 360, fans: 95, listens: 360, popularity: 2, stress: 12, mood: 7 } },
      { id: 'b', text: I18n.t('Ставишь на агрессию и импровизацию'), effects: { money: 220, fans: 54, listens: 240, popularity: 1, stress: 16, mood: 1 } },
      { id: 'c', text: I18n.t('Паникуешь и срываешь вступление'), effects: { money: -50, fans: -18, listens: 0, popularity: -1, stress: 18, mood: -10 } },
    ],
  },
  {
    id: 'high_pyro_issue',
    tier: 'high',
    text: I18n.t('Пиротехника дает сбой, техдир просит убрать опасный номер.'),
    answers: [
      { id: 'a', text: I18n.t('Меняешь постановку на ходу'), effects: { money: 290, fans: 82, listens: 330, popularity: 1, stress: 11, mood: 5 } },
      { id: 'b', text: I18n.t('Рискуешь и оставляешь номер'), effects: { money: 120, fans: 30, listens: 120, popularity: 0, stress: 18, mood: -2 } },
      { id: 'c', text: I18n.t('Срываешься на техдиректора перед командой'), effects: { money: -50, fans: -20, listens: 0, popularity: -1, stress: 18, mood: -10 } },
    ],
  },
  {
    id: 'high_press_room',
    tier: 'high',
    text: I18n.t('После главного трека пресс-зона требует комментарий о конфликте в сети.'),
    answers: [
      { id: 'a', text: I18n.t('Дипломатично переводишь фокус на музыку'), effects: { money: 240, fans: 68, listens: 280, popularity: 2, stress: 9, mood: 4 } },
      { id: 'b', text: I18n.t('Игнорируешь вопрос и уходишь'), effects: { money: 140, fans: 35, listens: 150, popularity: 0, stress: 7, mood: 0 } },
      { id: 'c', text: I18n.t('Отвечаешь резко и усложняешь разговор'), effects: { money: -40, fans: -14, listens: 40, popularity: -1, stress: 15, mood: -8 } },
    ],
  },
  {
    id: 'high_monitor_fail',
    tier: 'high',
    text: I18n.t('В ушном мониторе пропал клик во время сложного трека.'),
    answers: [
      { id: 'a', text: I18n.t('Удерживаешь ритм по реакции барабанщика'), effects: { money: 320, fans: 88, listens: 420, popularity: 2, stress: 14, mood: 6 } },
      { id: 'b', text: I18n.t('Просишь перезапуск подложки'), effects: { money: 180, fans: 46, listens: 180, popularity: 0, stress: 11, mood: 0 } },
      { id: 'c', text: I18n.t('Срываешь трек и уходишь за сцену'), effects: { money: -50, fans: -20, listens: 0, popularity: -1, stress: 18, mood: -10 } },
    ],
  },
  {
    id: 'high_encore_choice',
    tier: 'high',
    text: I18n.t('Организатор просит еще один номер, но лимит площадки почти исчерпан.'),
    answers: [
      { id: 'a', text: I18n.t('Делаешь короткий, но мощный финал'), effects: { money: 410, fans: 110, listens: 500, popularity: 3, stress: 17, mood: 8 } },
      { id: 'b', text: I18n.t('Завершаешь строго по таймингу'), effects: { money: 250, fans: 70, listens: 220, popularity: 1, stress: 6, mood: 2 } },
      { id: 'c', text: I18n.t('Споришь с организатором при толпе'), effects: { money: -45, fans: -16, listens: 0, popularity: -1, stress: 18, mood: -9 } },
    ],
  },
  {
    id: 'high_backstage_team',
    tier: 'high',
    text: I18n.t('Команда на пределе: часть людей просит сократить программу.'),
    answers: [
      { id: 'a', text: I18n.t('Сокращаешь паузы, но не режешь ключевые треки'), effects: { money: 270, fans: 78, listens: 260, popularity: 1, stress: 12, mood: 3 } },
      { id: 'b', text: I18n.t('Идешь по полному плану любой ценой'), effects: { money: 320, fans: 90, listens: 320, popularity: 1, stress: 18, mood: -1 } },
      { id: 'c', text: I18n.t('Паникуешь и режешь половину программы'), effects: { money: -35, fans: -15, listens: 40, popularity: -1, stress: 16, mood: -7 } },
    ],
  },
  {
    id: 'high_sponsor_offer',
    tier: 'high',
    text: I18n.t('Спонсор предлагает срочную интеграцию в главный трек прямо на сцене.'),
    answers: [
      { id: 'a', text: I18n.t('Договариваешься аккуратно без кринжа'), effects: { money: 550, fans: 58, listens: 260, popularity: 1, stress: 10, mood: 4 } },
      { id: 'b', text: I18n.t('Отказываешься ради чистоты шоу'), effects: { money: 190, fans: 90, listens: 300, popularity: 2, stress: 8, mood: 6 } },
      { id: 'c', text: I18n.t('Срываешься и публично унижаешь спонсора'), effects: { money: -50, fans: -20, listens: 0, popularity: -1, stress: 18, mood: -10 } },
    ],
  },
  {
    id: 'high_final_drop',
    tier: 'high',
    text: I18n.t('Финальный дроп. От него зависит, запомнят ли этот концерт.'),
    answers: [
      { id: 'a', text: I18n.t('Даешь лучший перформанс вечера'), effects: { money: 430, fans: 140, listens: 480, popularity: 3, stress: 16, mood: 9, note: 'Финал взорвал площадку.' } },
      { id: 'b', text: I18n.t('Держишь ровно и без риска'), effects: { money: 260, fans: 74, listens: 210, popularity: 1, stress: 8, mood: 3 } },
      { id: 'c', text: I18n.t('Теряешь контроль над подачей'), effects: { money: -50, fans: -20, listens: 0, popularity: -1, stress: 18, mood: -10 } },
    ],
  },
];

export function getConcertScenariosByTier(tier: ConcertTier): ConcertScenario[] {
  return CONCERT_SCENARIOS.filter((item) => item.tier === tier);
}

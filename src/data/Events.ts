import { I18n } from '../i18n/I18n';
export const Events = [
  {
    id: 'beat_stolen',
    title: I18n.t('Бит украли!'),
    description: I18n.t('Кто-то украл твой бит и выпустил хит! Ты теряешь 50 фанатов.'),
    effect: (state: any) => { state.fans = Math.max(0, state.fans - 50); }
  },
  {
    id: 'viral_tweet',
    title: I18n.t('Вирусный твит'),
    description: I18n.t('Известный артист ретвитнул твой трек. Ты получил 200 фанатов!'),
    effect: (state: any) => { state.fans += 200; }
  }
];

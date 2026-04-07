export const Events = [
  {
    id: 'beat_stolen',
    title: 'Бит украли!',
    description: 'Кто-то украл твой бит и выпустил хит! Ты теряешь 50 фанатов.',
    effect: (state: any) => { state.fans = Math.max(0, state.fans - 50); }
  },
  {
    id: 'viral_tweet',
    title: 'Вирусный твит',
    description: 'Известный артист ретвитнул твой трек. Ты получил 200 фанатов!',
    effect: (state: any) => { state.fans += 200; }
  }
];

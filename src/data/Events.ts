export const Events = [
  {
    id: 'beat_stolen',
    title: 'Beat Stolen!',
    description: 'Someone stole your beat and released a hit! You lose 50 fans.',
    effect: (state: any) => { state.fans = Math.max(0, state.fans - 50); }
  },
  {
    id: 'viral_tweet',
    title: 'Viral Tweet',
    description: 'A famous artist retweeted your track. You gained 200 fans!',
    effect: (state: any) => { state.fans += 200; }
  }
];

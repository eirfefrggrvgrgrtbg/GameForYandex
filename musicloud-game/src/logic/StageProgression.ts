export class StageProgression {
  static getStageName(fans: number): string {
    if (fans < 100) return 'Garage Amateur';
    if (fans < 1000) return 'Local Talent';
    if (fans < 10000) return 'Rising Star';
    if (fans < 100000) return 'National Hit';
    return 'Global Superstar';
  }

  static checkEndings(state: any): string | null {
    if (state.day > 100) return 'Time is up! Let us see your final score.';
    if (state.energy <= 0 && state.money <= 0) return 'Burnout! You quit music.';
    return null;
  }
}

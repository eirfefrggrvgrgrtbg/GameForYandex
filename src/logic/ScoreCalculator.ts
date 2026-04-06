export class ScoreCalculator {
  static calculateFinalScore(state: any): number {
    let score = state.fans * 10;
    score += state.money * 5;
    score += state.skills.flow * 100;
    score += state.skills.lyrics * 100;
    score += state.skills.beats * 100;
    return score;
  }
}

export class TrackGenerator {
  static generateTrack(lyricsSkill: number, flowSkill: number, beatsSkill: number) {
    const quality = (lyricsSkill + flowSkill + beatsSkill) / 3;
    const baseHitChance = quality * 0.1;
    const score = Math.floor(Math.random() * 100) + quality * 10;
    
    return {
      name: `Track ${Math.floor(Math.random() * 1000)}`,
      quality,
      isHit: Math.random() < baseHitChance,
      score
    };
  }
}

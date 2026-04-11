export type FeatRegion = 'ru' | 'west';

export interface FeatArtist {
  id: string;
  name: string;
  region: FeatRegion;
  fee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
}

export interface FeatSynergySkills {
  text: number;
  flow: number;
  promotion: number;
  performance: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function calcFeatPowerScore(artist: FeatArtist): number {
  return artist.qualityBonus * 2 + artist.promoBonus * 2 + Math.round(artist.fanBoost / 8);
}

export function calcFeatSynergyPercent(artist: FeatArtist, skills: FeatSynergySkills): number {
  const synergySkill =
    skills.flow * 1.2 +
    skills.text * 0.9 +
    skills.promotion * 0.8 +
    skills.performance * 0.5;
  const demandPenalty = artist.fee / 55 + artist.qualityBonus * 1.6 + artist.promoBonus * 1.2;
  return clamp(Math.round(54 + synergySkill * 2.6 - demandPenalty), 18, 95);
}

export function calcFeatArtistCutPercent(
  artist: FeatArtist,
  synergyPercent: number,
  extraCutPercent: number = 0,
): number {
  const power = calcFeatPowerScore(artist);
  const baseCut = 16 + power * 1.1 + artist.fee / 16;
  const synergyDiscount = Math.max(0, (synergyPercent - 55) * 0.24);
  const synergyPenalty = Math.max(0, (45 - synergyPercent) * 0.18);
  const cut = baseCut - synergyDiscount + synergyPenalty + extraCutPercent;
  return clamp(Math.round(cut), 12, 55);
}

const RU_ALIASES = [
  'БастаЛайт',
  'ОксиМирк',
  'Скрипо',
  'Федуко',
  'МияГиро',
  'Элджио',
  'Нойзок',
  'ЛэСпар',
  'Казаро',
  'Кравцо',
  'Хаскио',
  'СлаваКэпэ',
  'Кастаро',
  'Гуффи',
  'Тимофей',
] as const;

const RU_MODIFIERS = [
  'Новый Бит',
  'Северный Флоу',
  'Серый Грув',
  'Городской Шум',
  'Сочный Панч',
  'Ночной Вайб',
  'Дворовый',
  'Тихий Гром',
  'Старый Райм',
  'Дикий Снейр',
] as const;

const WEST_ALIASES = [
  'Kendricko',
  'DrizzyQ',
  'Travix',
  'JColder',
  'Futurex',
  'TylaRim',
  'CardiQ',
  'DojaMix',
  'Weekender',
  'PostyRay',
  'Lamarc',
  'AriVerse',
  'BilliNova',
  'MetroLite',
  'Snoopix',
] as const;

const WEST_MODIFIERS = [
  'Street Echo',
  'Night Rhythm',
  'Cold Verse',
  'Silver Bounce',
  'Urban Signal',
  'Neon Hook',
  'Wave Control',
  'Low Tempo',
  'Skyline Flow',
  'Fire Accent',
] as const;

function buildRegionArtists(region: FeatRegion, aliases: readonly string[], modifiers: readonly string[]): FeatArtist[] {
  const artists: FeatArtist[] = [];

  aliases.forEach((alias, index) => {
    const modifier = modifiers[index % modifiers.length];
    const tier = Math.floor(index / 5); // 0..2 levels of popularity
    const id = `${region}_${String(index + 1).padStart(3, '0')}`;
    
    // Keep original economy logic but scale by local index
    const feeBase = region === 'ru' ? 70 : 95;
    const fee = feeBase + tier * 55 + (index % 8) * 6;
    const qualityBonus = 2 + tier + (index % 3);
    const promoBonus = 3 + tier + (index % 2);
    const fanBoost = 14 + tier * 10 + (index % 6) * 2;

    artists.push({
      id,
      name: `${alias} x ${modifier}`,
      region,
      fee,
      qualityBonus,
      promoBonus,
      fanBoost,
    });
  });

  return artists;
}

export const RU_FEAT_ARTISTS = buildRegionArtists('ru', RU_ALIASES, RU_MODIFIERS);
export const WEST_FEAT_ARTISTS = buildRegionArtists('west', WEST_ALIASES, WEST_MODIFIERS);
export const FEAT_ARTISTS = [...RU_FEAT_ARTISTS, ...WEST_FEAT_ARTISTS];

export function getFeatArtistById(id: string | null | undefined): FeatArtist | null {
  if (!id) {
    return null;
  }
  return FEAT_ARTISTS.find((artist) => artist.id === id) ?? null;
}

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

export type SetupSkillKey = 'text' | 'beatmaking' | 'flow' | 'mixing' | 'promotion' | 'visual' | 'performance';

export type EquipmentId =
  | 'usb_mic_used'
  | 'acoustic_foam'
  | 'audio_interface'
  | 'pop_filter'
  | 'closed_headphones'
  | 'booth_curtain'
  | 'midi_controller'
  | 'lyric_notebook'
  | 'vocal_chain'
  | 'drumkit_pack'
  | 'preamp_clean'
  | 'autotune_license'
  | 'mix_monitors'
  | 'promo_camera'
  | 'rack_compressor'
  | 'mastering_suite'
  | 'wireless_stage_mic'
  | 'promo_light_kit';

export interface EquipmentItem {
  id: EquipmentId;
  icon: string;
  title: string;
  price: number;
  minStage: number;
  description: string;
  bonuses: Partial<Record<SetupSkillKey, number>>;
}

export const EQUIPMENT_ITEMS: EquipmentItem[] = [
  {
    id: 'usb_mic_used',
    icon: '🎙️',
    title: 'Б/У USB-Микрофон',
    price: 120,
    minStage: 1,
    description: 'Первый адекватный микрофон для записи дома.',
    bonuses: { flow: 5 },
  },
  {
    id: 'acoustic_foam',
    icon: '🧱',
    title: 'Акустический поролон',
    price: 170,
    minStage: 1,
    description: 'Гасит комнатные отражения, чище дубль и сведение.',
    bonuses: { mixing: 4, flow: 1 },
  },
  {
    id: 'audio_interface',
    icon: '🎚️',
    title: 'Аудиоинтерфейс начального уровня',
    price: 280,
    minStage: 1,
    description: 'Меньше шумов, лучше входной сигнал.',
    bonuses: { flow: 2, mixing: 3 },
  },
  {
    id: 'pop_filter',
    icon: '🛡️',
    title: 'Поп-фильтр',
    price: 95,
    minStage: 1,
    description: 'Убирает взрывные согласные и делает дубль чище.',
    bonuses: { flow: 2 },
  },
  {
    id: 'closed_headphones',
    icon: '🎧',
    title: 'Закрытые наушники',
    price: 140,
    minStage: 1,
    description: 'Контроль ритма и дикции во время записи.',
    bonuses: { flow: 2, beatmaking: 1 },
  },
  {
    id: 'booth_curtain',
    icon: '🧵',
    title: 'Шумоизолирующая штора',
    price: 210,
    minStage: 1,
    description: 'Мини-будка в комнате: меньше шума, чище вокал.',
    bonuses: { mixing: 2, flow: 2 },
  },
  {
    id: 'midi_controller',
    icon: '🎹',
    title: 'MIDI-контроллер',
    price: 850,
    minStage: 2,
    description: 'Ускоряет создание битов и мелодических паттернов.',
    bonuses: { beatmaking: 5 },
  },
  {
    id: 'lyric_notebook',
    icon: '📓',
    title: 'Пакет референсов и рифмбук',
    price: 600,
    minStage: 2,
    description: 'Набор шаблонов и референсов для текста.',
    bonuses: { text: 4 },
  },
  {
    id: 'vocal_chain',
    icon: '🎛️',
    title: 'Вокальный пресет-чейн',
    price: 1200,
    minStage: 2,
    description: 'Быстрый рабочий вокальный тракт без возни.',
    bonuses: { flow: 3, mixing: 4 },
  },
  {
    id: 'drumkit_pack',
    icon: '🥁',
    title: 'Пак фирменных драмкитов',
    price: 950,
    minStage: 2,
    description: 'Плотные барабаны для более жирных битов.',
    bonuses: { beatmaking: 4, mixing: 1 },
  },
  {
    id: 'preamp_clean',
    icon: '📼',
    title: 'Чистый предусилитель',
    price: 2500,
    minStage: 3,
    description: 'Сигнал ровнее, меньше грязи перед сведением.',
    bonuses: { flow: 2, mixing: 3 },
  },
  {
    id: 'autotune_license',
    icon: '🧪',
    title: 'Лицензия Pitch/AutoTune',
    price: 3800,
    minStage: 3,
    description: 'Исправляет интонации и делает вокал современнее.',
    bonuses: { flow: 2, mixing: 2, promotion: 1 },
  },
  {
    id: 'mix_monitors',
    icon: '🔊',
    title: 'Мониторы ближнего поля',
    price: 6500,
    minStage: 3,
    description: 'Сведение становится точнее, меньше грязи в финале.',
    bonuses: { mixing: 6, beatmaking: 2 },
  },
  {
    id: 'rack_compressor',
    icon: '📟',
    title: 'Рэковый компрессор',
    price: 12000,
    minStage: 4,
    description: 'Плотный вокал и стабильная динамика в миксе.',
    bonuses: { mixing: 5, flow: 2 },
  },
  {
    id: 'mastering_suite',
    icon: '💽',
    title: 'Пакет мастеринга Pro',
    price: 18500,
    minStage: 4,
    description: 'Более конкурентный финальный звук релиза.',
    bonuses: { mixing: 5, beatmaking: 2, promotion: 1 },
  },
  {
    id: 'wireless_stage_mic',
    icon: '🎤',
    title: 'Беспроводной сценический микрофон',
    price: 24000,
    minStage: 4,
    description: 'Увереннее подача на лайвах и записи в движении.',
    bonuses: { performance: 4, flow: 2 },
  },
  {
    id: 'promo_light_kit',
    icon: '💡',
    title: 'Световой сетап для контента',
    price: 45000,
    minStage: 5,
    description: 'Картинка в роликах и промо становится дороже.',
    bonuses: { visual: 4, promotion: 3 },
  },
  {
    id: 'promo_camera',
    icon: '📷',
    title: 'Камера для контента',
    price: 85000,
    minStage: 5,
    description: 'Сильнее визуал и промо-материалы для релизов.',
    bonuses: { visual: 4, promotion: 4 },
  },
];

const EQUIPMENT_ID_SET = new Set<EquipmentId>(EQUIPMENT_ITEMS.map((item) => item.id));

export function isEquipmentId(value: string): value is EquipmentId {
  return EQUIPMENT_ID_SET.has(value as EquipmentId);
}

export function formatEquipmentBonuses(item: EquipmentItem): string {
  const parts = Object.entries(item.bonuses)
    .filter(([, bonus]) => typeof bonus === 'number' && bonus > 0)
    .map(([skill, bonus]) => `${skill} +${bonus}`);

  return parts.join(' • ');
}

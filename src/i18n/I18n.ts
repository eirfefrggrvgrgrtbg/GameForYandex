import { ru } from './locales/ru';
import { en } from './locales/en';
import { tr } from './locales/tr';
import { de } from './locales/de';

export type SupportedLocale = 'ru' | 'en' | 'tr' | 'de';
export type TranslationParams = Record<string, string | number>;

type Dict = Record<string, string>;

const STORAGE_KEY = 'musicloud_locale';
const MANUAL_KEY = 'musicloud_locale_manual';

const dictionaries: Record<SupportedLocale, Dict> = {
  ru,
  en,
  tr,
  de,
};

const localeLabels: Record<SupportedLocale, string> = {
  ru: 'Русский',
  en: 'English',
  tr: 'Türkçe',
  de: 'Deutsch',
};

const localeNames: Record<SupportedLocale, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  tr: 'tr-TR',
  de: 'de-DE',
};

export class I18n {
  private static locale: SupportedLocale = 'ru';
  private static missingKeys = new Set<string>();
  private static fragmentCache: Partial<Record<SupportedLocale, Array<[string, string]>>> = {};

  static init(platformLang?: string) {
    const stored = this.readStoredLocale();
    this.locale = stored || this.resolveLocale(platformLang || this.getBrowserLocale());
    this.applyDocumentLocale();
  }

  static syncPlatformLocale(platformLang?: string) {
    if (this.hasManualLocale()) return;
    const resolved = this.resolveLocale(platformLang || this.getBrowserLocale());
    if (resolved !== this.locale) {
      this.locale = resolved;
      this.applyDocumentLocale();
    }
  }

  static getLocale(): SupportedLocale {
    return this.locale;
  }

  static getLocaleLabel(locale: SupportedLocale): string {
    return localeLabels[locale];
  }

  static getSupportedLocales(): SupportedLocale[] {
    return ['ru', 'en', 'tr', 'de'];
  }

  static setLocale(locale: SupportedLocale, manual = true) {
    this.locale = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
      if (manual) {
        window.localStorage.setItem(MANUAL_KEY, '1');
      }
    } catch {
      // Ignore private mode storage failures.
    }
    this.applyDocumentLocale();
  }

  static t(key: string, params?: TranslationParams): string {
    const translated = this.lookup(key);
    return this.interpolate(translated, params);
  }

  static translateText<T extends string | string[]>(value: T): T {
    if (Array.isArray(value)) {
      return value.map((item) => this.translateOne(item)) as T;
    }
    return this.translateOne(value) as T;
  }

  static getMissingKeys(): string[] {
    return [...this.missingKeys].sort();
  }

  private static translateOne(value: string): string {
    if (this.locale === 'ru' || !value || !this.hasLetters(value)) {
      return value;
    }

    const exact = this.lookup(value);
    if (exact !== value) {
      return exact;
    }

    if (!this.hasCyrillic(value)) {
      return value;
    }

    const byFragments = this.translateByFragments(value);
    if (byFragments !== value) {
      return byFragments;
    }

    this.missingKeys.add(value);
    return value;
  }

  private static translateByFragments(value: string): string {
    const fragments = this.getFragmentPairs(this.locale);
    if (!fragments.length) return value;

    let translated = value;
    for (const [source, target] of fragments) {
      if (!source || source === target) continue;
      if (!translated.includes(source)) continue;
      translated = translated.split(source).join(target);
    }

    return translated;
  }

  private static getFragmentPairs(locale: SupportedLocale): Array<[string, string]> {
    if (locale === 'ru') return [];

    const cached = this.fragmentCache[locale];
    if (cached) return cached;

    const targetDict = dictionaries[locale] || dictionaries.en;
    const pairMap = new Map<string, string>();

    for (const [source, target] of Object.entries(targetDict)) {
      if (!source || !target) continue;
      if (!this.hasCyrillic(source)) continue;
      if (source === target) continue;
      pairMap.set(source, target);
    }

    if (locale !== 'en') {
      for (const [source, target] of Object.entries(dictionaries.en)) {
        if (!source || !target) continue;
        if (!this.hasCyrillic(source)) continue;
        if (source === target) continue;
        if (!pairMap.has(source)) {
          pairMap.set(source, target);
        }
      }
    }

    const pairs = [...pairMap.entries()].sort((a, b) => b[0].length - a[0].length);
    this.fragmentCache[locale] = pairs;
    return pairs;
  }

  private static lookup(key: string): string {
    const dict = dictionaries[this.locale] || dictionaries.en;
    const ruDict = dictionaries.ru;

    for (const variant of this.getKeyVariants(key)) {
      const exact = dict[variant] ?? (this.locale === 'ru' ? ruDict[variant] : undefined);
      if (exact) return exact;
    }

    const upperMatch = this.lookupUppercaseVariant(dict, key);
    if (upperMatch) return upperMatch;

    if (this.locale !== 'en' && this.locale !== 'ru') {
      for (const variant of this.getKeyVariants(key)) {
        const english = dictionaries.en[variant];
        if (english) return english;
      }

      const englishUpper = this.lookupUppercaseVariant(dictionaries.en, key);
      if (englishUpper) return englishUpper;
    }

    for (const variant of this.getKeyVariants(key)) {
      const russian = ruDict[variant];
      if (russian) return russian;
    }

    if (this.locale !== 'ru' && this.hasCyrillic(key)) {
      this.missingKeys.add(key);
    }

    return key;
  }

  private static lookupUppercaseVariant(dict: Dict, key: string): string | null {
    if (!this.isUppercaseText(key)) return null;

    const normalized = key.toLocaleUpperCase('ru-RU');
    for (const [source, target] of Object.entries(dict)) {
      if (source.toLocaleUpperCase('ru-RU') === normalized) {
        return target.toLocaleUpperCase(localeNames[this.locale]);
      }
    }

    return null;
  }

  private static getKeyVariants(key: string): string[] {
    const variants = new Set<string>([key]);
    if (key.includes('\n')) {
      variants.add(key.replace(/\n/g, '\\n'));
    }
    if (key.includes('\\n')) {
      variants.add(key.replace(/\\n/g, '\n'));
    }
    return [...variants];
  }

  private static interpolate(value: string, params?: TranslationParams): string {
    if (!params) return value;
    return value.replace(/\{(\w+)\}/g, (match, name) => {
      const replacement = params[name];
      return replacement === undefined ? match : String(replacement);
    });
  }

  private static resolveLocale(raw: string): SupportedLocale {
    const normalized = raw.toLowerCase();
    if (normalized.startsWith('ru')) return 'ru';
    if (normalized.startsWith('tr')) return 'tr';
    if (normalized.startsWith('de')) return 'de';
    if (normalized.startsWith('en')) return 'en';
    return 'en';
  }

  private static getBrowserLocale(): string {
    if (typeof navigator === 'undefined') return 'en';
    return navigator.languages?.[0] || navigator.language || 'en';
  }

  private static readStoredLocale(): SupportedLocale | null {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as SupportedLocale | null;
      return stored && this.isSupportedLocale(stored) ? stored : null;
    } catch {
      return null;
    }
  }

  private static hasManualLocale(): boolean {
    try {
      return window.localStorage.getItem(MANUAL_KEY) === '1';
    } catch {
      return false;
    }
  }

  private static isSupportedLocale(locale: string): locale is SupportedLocale {
    return locale === 'ru' || locale === 'en' || locale === 'tr' || locale === 'de';
  }

  private static applyDocumentLocale() {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = this.locale;
    document.title = this.t('app.title');
  }

  private static hasLetters(value: string): boolean {
    return /[A-Za-zА-Яа-яЁё]/.test(value);
  }

  private static hasCyrillic(value: string): boolean {
    return /\p{Script=Cyrillic}/u.test(value);
  }

  private static isUppercaseText(value: string): boolean {
    const letters = value.replace(/[^\p{L}]/gu, '');
    if (!letters) return false;
    return letters === letters.toLocaleUpperCase('ru-RU') && letters !== letters.toLocaleLowerCase('ru-RU');
  }
}

/** App languages, in the order the settings screen lists them. Russian is the reference and the fallback. */
export const LANGS = ['ru', 'tg', 'uz', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'ru';

export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

/** Each language's name in that language, as the language picker shows it. */
export const LANG_NAMES: Record<Lang, string> = {
  ru: 'Русский',
  tg: 'Тоҷикӣ',
  uz: 'Oʻzbekcha',
  en: 'English',
};

/**
 * The first app language among the device's preferred languages ('ru-RU', 'tg', 'uz-Latn-UZ'…),
 * otherwise Russian.
 */
export function langFromLocales(tags: readonly (string | null | undefined)[]): Lang {
  for (const tag of tags) {
    const code = tag?.toLowerCase().split(/[-_]/)[0];
    if (isLang(code)) return code;
  }
  return DEFAULT_LANG;
}

export type PluralCategory = 'one' | 'few' | 'many' | 'other';

/**
 * CLDR cardinal plural category, without Intl (Hermes doesn't ship plural rules everywhere).
 * Russian: one (1, 21, 101…), few (2–4, 22–24…), many (0, 5–20, 25…), other (fractions).
 * Tajik, Uzbek and English: one (exactly 1) and other.
 */
export function pluralCategory(lang: Lang, n: number): PluralCategory {
  if (lang !== 'ru') return n === 1 ? 'one' : 'other';
  if (!Number.isInteger(n)) return 'other';
  const m10 = Math.abs(n) % 10;
  const m100 = Math.abs(n) % 100;
  if (m10 === 1 && m100 !== 11) return 'one';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'few';
  return 'many';
}

/**
 * Word forms for a count. `other` is required; a missing form falls back to it.
 * Tajik and Uzbek keep the noun singular after a number ("5 сабт", "5 ta yozuv"), so they
 * give one form.
 */
export type PluralForms = { one?: string; few?: string; many?: string; other: string };

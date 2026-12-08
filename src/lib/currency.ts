import type { Lang } from './lang.ts';

/** Currencies the settings screen offers. Changing it relabels amounts; nothing is converted. */
export const CURRENCIES = ['TJS', 'RUB', 'USD', 'EUR', 'UZS'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: CurrencyCode = 'TJS';

export const isCurrency = (v: unknown): v is CurrencyCode => CURRENCIES.includes(v as CurrencyCode);

interface CurrencyInfo {
  /** What follows (or, for a sign in English, precedes) an amount, per app language. */
  symbol: Record<Lang, string>;
  /** A sign ($, €, ₽) rather than a word or code: English writes it before the number, without a space. */
  sign: boolean;
  /** More ways people write the currency in a note, besides its symbols and code. Lower case. */
  aliases: string[];
}

const INFO: Record<CurrencyCode, CurrencyInfo> = {
  TJS: { symbol: { ru: 'смн', tg: 'смн', uz: 'TJS', en: 'TJS' }, sign: false, aliases: ['сомони', 'сом', 'с.', 'с', 'somoni'] },
  RUB: { symbol: { ru: '₽', tg: '₽', uz: '₽', en: '₽' }, sign: true, aliases: ['руб.', 'руб', 'р.', 'р', 'rub'] },
  USD: { symbol: { ru: '$', tg: '$', uz: '$', en: '$' }, sign: true, aliases: ['долл.', 'долл', 'usd'] },
  EUR: { symbol: { ru: '€', tg: '€', uz: '€', en: '€' }, sign: true, aliases: ['евро', 'eur'] },
  UZS: { symbol: { ru: 'сум', tg: 'сўм', uz: 'soʻm', en: 'UZS' }, sign: false, aliases: ['сум', 'сўм', "so'm", 'soʻm', 'som', 'uzs'] },
};

export const currencySymbol = (code: CurrencyCode, lang: Lang) => INFO[code].symbol[lang];

/**
 * Whether the symbol goes before the number. Russian, Tajik and Uzbek always write it after
 * ("1 234 $"); English writes signs before ("$1,234") and codes after ("1,234 TJS").
 */
export const symbolBefore = (code: CurrencyCode, lang: Lang) => lang === 'en' && INFO[code].sign;

/** Every way a note may write this currency, in lower case: code, symbols and aliases. */
export function currencyTokens(code: CurrencyCode): string[] {
  const { symbol, aliases } = INFO[code];
  return [...new Set([code, ...Object.values(symbol), ...aliases].map((s) => s.toLowerCase()))];
}

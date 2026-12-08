import { currencySymbol, symbolBefore, type CurrencyCode } from './currency.ts';
import { amountInput, dayLabel, fmt, monthLabel, money, withSymbol } from './format.ts';
import type { Lang } from './lang.ts';
import { STRINGS, type Strings } from './strings/index.ts';
import type { Category } from './types.ts';

type SeedId = keyof Strings['seedCategories'];

/**
 * The name to show for a category. "Прочее" always follows the language; a built-in category
 * follows it too until it's renamed, since its stored name is still the Russian one from
 * the first launch. Anything the user typed is shown as typed.
 */
export function categoryName(c: Pick<Category, 'id' | 'name' | 'isOther'>, lang: Lang): string {
  const s = STRINGS[lang];
  if (c.isOther) return s.categories.other;
  const seeded = Object.prototype.hasOwnProperty.call(STRINGS.ru.seedCategories, c.id);
  if (seeded && c.name === STRINGS.ru.seedCategories[c.id as SeedId]) {
    return s.seedCategories[c.id as SeedId];
  }
  return c.name;
}

function make(lang: Lang, currency: CurrencyCode) {
  return {
    lang,
    currency,
    /** UI strings in `lang` */
    s: STRINGS[lang],
    /** The currency's symbol in `lang`: "смн", "$", "soʻm"… */
    symbol: currencySymbol(currency, lang),
    /** Whether the symbol goes before amounts ("$12") rather than after ("12 смн") */
    symbolBefore: symbolBefore(currency, lang),
    fmt: (n: number) => fmt(n, lang),
    money: (n: number) => money(n, lang, currency),
    withSymbol: (text: string) => withSymbol(text, lang, currency),
    amountInput: (n: number) => amountInput(n, lang),
    monthLabel: (month: string) => monthLabel(month, lang),
    dayLabel: (key: string) => dayLabel(key, lang),
    categoryName: (c: Pick<Category, 'id' | 'name' | 'isOther'>) => categoryName(c, lang),
  };
}

export type I18n = ReturnType<typeof make>;

const cache = new Map<string, I18n>();

/** Strings and formatters for one language and currency. The same object comes back for the same pair. */
export function i18n(lang: Lang, currency: CurrencyCode): I18n {
  const key = `${lang}:${currency}`;
  let value = cache.get(key);
  if (!value) {
    value = make(lang, currency);
    cache.set(key, value);
  }
  return value;
}

import { currencySymbol, symbolBefore, type CurrencyCode } from './currency.ts';
import { pluralCategory, type Lang, type PluralForms } from './lang.ts';

/** Narrow no-break space: groups thousands in Russian, Tajik and Uzbek ("12 345"). */
const NNBSP = ' ';
/** No-break space between an amount and its currency, so "смн" never wraps onto its own line. */
const NBSP = ' ';

const NUMBERS: Record<Lang, { group: string; decimal: string; trimZero: boolean }> = {
  ru: { group: NNBSP, decimal: ',', trimZero: true },
  tg: { group: NNBSP, decimal: ',', trimZero: true },
  uz: { group: NNBSP, decimal: ',', trimZero: true },
  // English money keeps both decimals ("$12.50"); the others write "12,5".
  en: { group: ',', decimal: '.', trimZero: false },
};

/** 12345.5 → "12 345,5" (ru, tg, uz) or "12,345.50" (en), without relying on Intl. */
export function fmt(n: number, lang: Lang): string {
  const { group, decimal, trimZero } = NUMBERS[lang];
  const r = Math.round(Math.abs(n) * 100) / 100;
  const [int, dec] = r.toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  const tail = dec === '00' ? '' : decimal + (trimZero ? dec.replace(/0$/, '') : dec);
  // A negative amount that rounds to zero is just zero, not "−0".
  return (n < 0 && r > 0 ? '−' : '') + grouped + tail;
}

/** Puts the currency symbol before or after `text`, the way `money` places it around a number. */
export function withSymbol(text: string, lang: Lang, currency: CurrencyCode): string {
  const symbol = currencySymbol(currency, lang);
  return symbolBefore(currency, lang) ? symbol + text : text + NBSP + symbol;
}

/** An amount with its currency: "1 234 смн", "1 234 $", "$1,234.50", "1,234 TJS". */
export function money(n: number, lang: Lang, currency: CurrencyCode): string {
  const sign = n < 0 && Math.round(Math.abs(n) * 100) > 0 ? '−' : '';
  return sign + withSymbol(fmt(Math.abs(n), lang), lang, currency);
}

/** An amount as an input field shows it for editing: grouped with plain spaces in ru/tg/uz. */
export const amountInput = (n: number, lang: Lang) => fmt(n, lang).replace(new RegExp(NNBSP, 'g'), ' ');

/** The form of a word that goes with the count `n` in `lang`. */
export function plural(lang: Lang, n: number, forms: PluralForms): string {
  return forms[pluralCategory(lang, n)] ?? forms.other;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD (never toISOString, which is UTC). */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const today = () => toDateKey(new Date());

/** Records can't be dated in the future: a later key comes back as today. */
export function notAfterToday(key: string): string {
  const t = today();
  return key > t ? t : key;
}

/** Parses YYYY-MM-DD as a local date (date-only strings would parse as UTC). */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** The last moment of a local day, so pickers that compare full timestamps still allow that day. */
export function endOfDay(key: string): Date {
  const d = fromDateKey(key);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(key: string, days: number): string {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export const monthOf = (dateKey: string) => dateKey.slice(0, 7);

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

interface DateWords {
  /** Month names as a title: "Ноябрь 2026" */
  months: string[];
  /** Month names inside a date: "28 ноября" */
  monthsInDate: string[];
  /** Short weekday names, Sunday first */
  weekdays: string[];
  today: string;
  yesterday: string;
  /** "28 ноября, сб" and its counterparts */
  day: (day: number, month: string, weekday: string) => string;
}

/** Month and weekday names from CLDR, kept here so dates don't depend on Hermes' Intl data. */
const DATES: Record<Lang, DateWords> = {
  ru: {
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    monthsInDate: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    weekdays: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'],
    today: 'Сегодня',
    yesterday: 'Вчера',
    day: (d, m, w) => `${d} ${m}, ${w}`,
  },
  tg: {
    months: ['Январ', 'Феврал', 'Март', 'Апрел', 'Май', 'Июн', 'Июл', 'Август', 'Сентябр', 'Октябр', 'Ноябр', 'Декабр'],
    monthsInDate: ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'],
    weekdays: ['яшб', 'дшб', 'сшб', 'чшб', 'пшб', 'ҷмъ', 'шнб'],
    today: 'Имрӯз',
    yesterday: 'Дирӯз',
    day: (d, m, w) => `${d} ${m}, ${w}`,
  },
  uz: {
    months: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
    monthsInDate: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
    weekdays: ['yak', 'dush', 'sesh', 'chor', 'pay', 'jum', 'shan'],
    today: 'Bugun',
    yesterday: 'Kecha',
    day: (d, m, w) => `${d}-${m}, ${w}`,
  },
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthsInDate: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    today: 'Today',
    yesterday: 'Yesterday',
    day: (d, m, w) => `${w}, ${m} ${d}`,
  },
};

/** "2026-11" → "Ноябрь 2026", "Noyabr 2026", "November 2026"… */
export function monthLabel(month: string, lang: Lang): string {
  const [y, m] = month.split('-').map(Number);
  return `${DATES[lang].months[m - 1]} ${y}`;
}

/** "Сегодня", "Вчера", or a date such as "28 ноября, сб" / "Sat, November 28". */
export function dayLabel(key: string, lang: Lang): string {
  const words = DATES[lang];
  const t = today();
  if (key === t) return words.today;
  if (key === addDays(t, -1)) return words.yesterday;
  const d = fromDateKey(key);
  return words.day(d.getDate(), words.monthsInDate[d.getMonth()], words.weekdays[d.getDay()]);
}

/** A date with its year, for things that may be old: "28 ноября 2026", "28-noyabr 2026", "November 28, 2026". */
export function fullDate(key: string, lang: Lang): string {
  const d = fromDateKey(key);
  const day = d.getDate();
  const month = DATES[lang].monthsInDate[d.getMonth()];
  const year = d.getFullYear();
  if (lang === 'en') return `${month} ${day}, ${year}`;
  if (lang === 'uz') return `${day}-${month} ${year}`;
  return `${day} ${month} ${year}`;
}

/**
 * Parses a typed amount in any app language: "1 586,50", "1,586.50", "1586.5", "12,5".
 * The last separator is the decimal point when one or two digits follow it; any other
 * separator must group three digits. Returns NaN when invalid.
 */
export function parseAmount(text: string): number {
  const s = text.replace(/[\s'’]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return NaN;
  const parts = s.split(/[.,]/);
  let decimals = '';
  if (parts.length > 1 && parts[parts.length - 1].length <= 2) decimals = parts.pop()!;
  const [head, ...groups] = parts;
  if (groups.some((g) => g.length !== 3)) return NaN;
  return parseFloat(`${head}${groups.join('')}.${decimals || '0'}`);
}

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** 12345.5 → "12 345,5" (narrow no-break space, comma decimals), without relying on Intl. */
export function fmt(n: number): string {
  const neg = n < 0;
  const r = Math.round(Math.abs(n) * 100) / 100;
  const [int, dec] = r.toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const tail = dec === '00' ? '' : ',' + dec.replace(/0$/, '');
  return (neg ? '−' : '') + grouped + tail;
}

export const money = (n: number) => `${fmt(n)} смн`;

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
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

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function dayLabel(key: string): string {
  const t = today();
  if (key === t) return 'Сегодня';
  if (key === addDays(t, -1)) return 'Вчера';
  const d = fromDateKey(key);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${WEEKDAYS[d.getDay()]}`;
}

/** Parses user-typed amounts like "1 586,50". Returns NaN when invalid. */
export function parseAmount(text: string): number {
  const cleaned = text.replace(/[\s ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return NaN;
  return parseFloat(cleaned);
}

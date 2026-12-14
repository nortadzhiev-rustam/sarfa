import { addDays } from './format.ts';
import { keywordMatch, overrideKey } from './parse.ts';
import type { Category, Overrides } from './types.ts';

/** A line of text read from a photo, with its box: origin top left, all in one unit. */
export interface TextBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a receipt says, as far as it could be read. */
export interface ReceiptGuess {
  /** The total to pay, or null when no amount was found */
  amount: number | null;
  /** The shop's name, for the description; empty when none was found */
  label: string;
  /** The date printed on the receipt (YYYY-MM-DD), or null when none fits */
  date: string | null;
  /** The expense category picked from the shop's name and the items */
  categoryId: string;
}

/**
 * Puts lines read from a photo back into the receipt's rows, top to bottom. Text recognition
 * returns a label and an amount far to its right as two lines; they share a row when their middles
 * are closer than half the taller one's height. Lines in a row are joined by two spaces.
 */
export function toRows(lines: TextBox[]): string[] {
  const rows: { mid: number; height: number; items: TextBox[] }[] = [];
  const middle = (l: TextBox) => l.y + l.height / 2;
  const sorted = lines.filter((l) => l.text.trim()).sort((a, b) => middle(a) - middle(b));
  for (const line of sorted) {
    const mid = middle(line);
    let best: (typeof rows)[number] | undefined;
    for (const row of rows) {
      const d = Math.abs(row.mid - mid);
      if (d < Math.max(row.height, line.height) / 2 && (!best || d < Math.abs(best.mid - mid))) best = row;
    }
    if (best) best.items.push(line);
    else rows.push({ mid, height: line.height, items: [line] });
  }
  return rows.map((r) =>
    r.items
      .sort((a, b) => a.x - b.x)
      .map((i) => i.text.trim())
      .join('  '),
  );
}

/** Lower case, "ё" as "е", and every apostrophe one way (Uzbek "toʻlov" is typed many ways). */
const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[ʻʼ‘’`]/g, "'");

/** Letters in the folded text; a keyword must start where a word starts. */
const L = "a-zа-яёәіңөүһҳқғӯҷӣў'";
const words = (list: string[]) => new RegExp(`(?<![${L}])(?:${list.join('|')})`);

/**
 * The row with the total, in Russian, Tajik, Uzbek and English. "итог" also finds "итого";
 * "jami" must end there, so "jamiyati" (a company's legal form) isn't a total.
 */
const TOTAL = words([
  'итог', 'itogo', 'к оплате', 'ба пардохт', '[ҳх]амаг', 'jami(?![a-z])', 'жами(?![а-я])', "to'lash uchun",
  'тўлаш учун', 'total', 'amount due', 'balance due', 'to pay',
]);
/** Rows that often repeat the total: a sum or what was paid by card or in cash. */
const PAID = words([
  'всего', 'сумм', 'summa', 'cymma', 'маблағ', 'маблаг', "mablag'", 'оплат', 'оплач', 'безнал', 'наличн', 'нақд',
  'накд', 'naqd', 'карт(?:ой|а|ы|у|очк[а-я]*)(?![а-я])', 'корт(?:и)?(?![а-я])', 'card(?![a-z])', 'cash(?![a-z])',
  'plastik', 'uzcard', 'humo', 'пардохт', 'amount(?![a-z])',
]);
/** Rows that are never the total. */
const NOT_TOTAL = words([
  'sub ?-?total', 'подыт', 'промежут', 'позиц', 'items?(?![a-z])', 'qty', 'кол-?во', 'колич', 'сдач', 'change',
  'qaytim', 'бақия', 'бакия', 'получено', 'внесено', 'tendered', 'received',
]);
/** Rows that mention the total but give a part of it: tax, a discount, bonuses, a tip. */
const PART = words([
  'ндс', 'vat', 'tax', 'qqs', 'ққс', 'ааи', 'налог', 'soliq', 'андоз', 'скидк', 'discount', 'chegirma', 'тахфиф',
  'бонус', 'bonus', 'балл', 'point', 'cashback', 'кешб', 'кэшб', 'чаев', 'tip', 'saving', 'save', 'эконом', 'выгод',
]);

const SPACE = '[ \\u00a0\\u202f]';
/**
 * Money as receipts print it: "1 234,50", "1,234.50", "1.234,50", "1234.5", "=150.00", "125 000".
 * Not a percentage, and not part of a longer number.
 */
const MONEY = new RegExp(
  '(?<![\\d.,])(?:' +
    [
      `[1-9]\\d{0,2}(?:${SPACE}\\d{3})+(?:[.,]\\d{1,2})?`,
      '[1-9]\\d{0,2}(?:,\\d{3})+(?:\\.\\d{1,2})?',
      '[1-9]\\d{0,2}(?:\\.\\d{3})+(?:,\\d{1,2})?',
      '\\d+(?:[.,]\\d{1,2})?',
    ].join('|') +
    `)(?!\\d|[.,]\\d|${SPACE}?%)`,
  'g',
);
/**
 * Dates, times, counts and weights ("2 шт", "1,5 кг", "2026 г."), masked card numbers and long ids,
 * which are cut before looking for money.
 */
const NOT_MONEY = [
  /(?<!\d)(?:\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})(?!\d)/g,
  /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)/g,
  /(?<![\d.,])\d+(?:[.,]\d+)?\s?(?:шт|pcs|dona|ta|адад|кг|kg|г|g|гр|л|l|мл|ml)\.?(?!\p{L})/giu,
  /[*xх#•]{2,}\s?\d+/gi,
  /\d{8,}/g,
];
/** A total above this is a barcode or an id read as a number. */
const MAX_AMOUNT = 1e9;

/** "1 234,50" → 1234.5: the last "." or "," before one or two digits is the decimal point. */
function toNumber(token: string): number {
  const t = token.replace(/[   ]/g, '');
  const m = t.match(/^(.*?)(?:[.,](\d{1,2}))?$/);
  if (!m) return NaN;
  return Number(`${m[1].replace(/[.,]/g, '')}.${m[2] ?? '0'}`);
}

/** Every amount in a row, left to right. */
function amounts(row: string): { value: number; decimals: boolean }[] {
  let text = row;
  for (const re of NOT_MONEY) text = text.replace(re, ' ');
  return [...text.matchAll(MONEY)]
    .map((m) => ({ value: toNumber(m[0]), decimals: /[.,]\d{1,2}$/.test(m[0]) }))
    .filter((a) => Number.isFinite(a.value) && a.value > 0 && a.value < MAX_AMOUNT);
}

const letterCount = (s: string) => (s.match(/\p{L}/gu) ?? []).length;

/** Rows with ids, phones or register numbers: their numbers are never money. */
const ID_ROW = words([
  'инн', 'stir', 'ипн', 'рн', 'ккт', 'фн', 'фд', 'фп', 'зн', 'тел', 'phone', 'tel', 'кассир', 'cashier', 'смена',
  'shift', 'rrn', 'auth', 'код', 'code', 'терминал', 'terminal', 'merchant', '№', '#',
]);

/**
 * The total: the last row naming it ("Итого", "Ҳамагӣ", "Jami", "Total") wins over rows with what
 * was paid by card or cash, and those over the largest amount with kopecks anywhere on the receipt.
 * A row naming the total with its amount on the next line takes the amount from there.
 */
export function findTotal(rows: string[]): number | null {
  let best: { score: number; value: number } | null = null;
  for (const [i, row] of rows.entries()) {
    const f = fold(row);
    if (NOT_TOTAL.test(f)) continue;
    const score = (TOTAL.test(f) ? 3 : PAID.test(f) ? 1 : 0) - (PART.test(f) ? 2 : 0);
    if (score <= 0) continue;
    let found = amounts(row).at(-1);
    const next = rows[i + 1];
    if (!found && next && letterCount(next) <= 2) found = amounts(next).at(-1);
    if (found && (!best || score >= best.score)) best = { score, value: found.value };
  }
  if (best) return best.value;

  let largest: number | null = null;
  for (const row of rows) {
    if (ID_ROW.test(fold(row))) continue;
    for (const a of amounts(row)) if (a.decimals && (largest == null || a.value > largest)) largest = a.value;
  }
  return largest;
}

/**
 * The first date on the receipt that can be a purchase date: not after today and at most two
 * years back. Day first ("12.05.2026"), unless only month first makes sense ("05/31/2026").
 */
export function findDate(rows: string[], today: string): string | null {
  const re = /(?<!\d)(?:(\d{4})[./-](\d{1,2})[./-](\d{1,2})|(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2}))(?!\d)/g;
  const earliest = addDays(today, -730);
  for (const row of rows) {
    for (const m of row.matchAll(re)) {
      let y: number, mo: number, d: number;
      if (m[1]) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
      else {
        [d, mo, y] = [Number(m[4]), Number(m[5]), Number(m[6])];
        if (y < 100) y += 2000;
        if (mo > 12 && d <= 12) [d, mo] = [mo, d];
      }
      const date = new Date(y, mo - 1, d);
      if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) continue;
      const key = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (key <= today && key >= earliest) return key;
    }
  }
  return null;
}

/** Header rows that aren't the shop's name: titles, greetings, ids, addresses, dates. */
const NOT_NAME = words([
  'чек', 'receipt', 'invoice', 'фискал', 'добро пожаловать', 'welcome', 'хуш омадед', 'xush kelibsiz', 'спасибо',
  'thank', 'раҳмат', 'rahmat', 'приход', 'продажа', 'sale', 'касс', 'cashier', 'смена', 'shift', 'инн', 'stir', 'ккт',
  'тел', 'phone', 'tel(?![a-z])', 'www', 'http', 'адрес', 'address', 'ул\\.', 'улиц', 'кӯч', 'куч\\.', "ko'ch",
  'проспект', 'пр-т', 'пр\\.', 'дата', 'date', 'время', 'time', 'г\\.', 'ш\\.', 'шаҳр', 'shahar', 'город', 'район',
  'ноҳия', 'tuman', 'офис',
]);
/** Legal forms dropped from the shop's name: "ООО «Лента»" becomes "Лента". */
const LEGAL = words([
  'ооо', 'ooo', 'оао', 'зао', 'пао', 'ао', 'ип', 'чп', 'ук', 'llc', 'ltd', 'inc', 'mchj', 'мчж', 'ҷдмм', 'чдмм', 'jdmm',
  'xk', 'хк', 'общество с ограниченной ответственностью', 'индивидуальный предприниматель',
]);

/**
 * The shop's name: the first of the top rows that reads as a name, without its legal form or
 * quotes. A name printed in capitals is written as a sentence ("ПЯТЁРОЧКА" → "Пятёрочка").
 */
export function findShop(rows: string[]): string {
  for (const row of rows.slice(0, 8)) {
    const f = fold(row);
    const letters = letterCount(row);
    if (letters < 3 || (row.match(/\d/g) ?? []).length > letters || NOT_NAME.test(f) || TOTAL.test(f)) continue;
    const legal = new RegExp(`${LEGAL.source}(?![${L}])`, 'gi');
    const name = row
      .replace(legal, ' ')
      .replace(/["«»“”„'`]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–—.,:;*]+|[\s\-–—.,:;*]+$/g, '');
    if (letterCount(name) < 2) continue;
    const short = name.length > 40 ? name.slice(0, 40).replace(/\s+\S*$/, '') : name;
    return short === short.toUpperCase() ? short.charAt(0) + short.slice(1).toLowerCase() : short;
  }
  return '';
}

/**
 * The expense category. A choice remembered for the shop's name wins, as it does for a typed
 * description; then a keyword of four letters or more in the name ("кафе", "аптек"). Otherwise each
 * row votes for the category its own longest keyword points to, the name's row included: a short
 * keyword inside a brand ("газ" in "Газпромнефть") is often chance, and "АЗС", "АИ-95" below it
 * outvote it. Most votes win; on a tie, the one named higher up the receipt.
 */
export function receiptCategory(shop: string, rows: string[], categories: Category[], overrides: Overrides = {}): string {
  const other = categories.find((c) => c.kind === 'expense' && c.isOther)?.id ?? '';
  const remembered = shop && overrides[overrideKey('expense', shop)];
  if (remembered && categories.some((c) => c.id === remembered && c.kind === 'expense')) return remembered;
  const byName = shop ? keywordMatch(shop, 'expense', categories) : null;
  if (byName && byName.length >= 4) return byName.id;

  const votes = new Map<string, { count: number; first: number }>();
  rows.forEach((row, i) => {
    const id = keywordMatch(row, 'expense', categories)?.id;
    if (!id) return;
    const v = votes.get(id);
    if (v) v.count++;
    else votes.set(id, { count: 1, first: i });
  });
  let best = other;
  let bestVote: { count: number; first: number } | null = null;
  for (const [id, v] of votes) {
    if (!bestVote || v.count > bestVote.count || (v.count === bestVote.count && v.first < bestVote.first)) {
      best = id;
      bestVote = v;
    }
  }
  return best;
}

/** Reads a receipt's rows (see `toRows`) into the expense they describe. */
export function parseReceipt(rows: string[], categories: Category[], overrides: Overrides, today: string): ReceiptGuess {
  const label = findShop(rows);
  return {
    amount: findTotal(rows),
    label,
    date: findDate(rows, today),
    categoryId: receiptCategory(label, rows, categories, overrides),
  };
}

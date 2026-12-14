import { currencyTokens, type CurrencyCode } from './currency.ts';
import type { Category, CategoryKind, Overrides, RecordKind } from './types.ts';

export interface ParsedLine {
  kind: RecordKind;
  amount: number;
  /** The text after the amount; empty when the line has none */
  label: string;
}

export interface ParseResult {
  items: ParsedLine[];
  /** Lines that looked like neither a record nor a heading */
  skipped: string[];
}

/** Somoni is always accepted, whatever currency is selected: notes were written that way first. */
const ALWAYS = currencyTokens('TJS');
/** Letters a currency word must not run into, so "с" (сомони) doesn't eat the start of "салат". */
const LETTER = 'A-Za-zА-Яа-яЁёҒғҚқҲҳҶҷӢӣӮӯЎўʻ';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const lineRes = new Map<string, RegExp>();

/**
 * "150 смн - телефон", "150₽ такси", "$12.5 - coffee": an amount with an optional currency word
 * or sign after it (or a sign or code before it), then an optional dash and the label.
 */
function lineRe(currency: CurrencyCode | undefined): RegExp {
  const key = currency ?? '';
  const cached = lineRes.get(key);
  if (cached) return cached;
  const words = [...new Set([...ALWAYS, ...(currency ? currencyTokens(currency) : [])])].sort((a, b) => b.length - a.length);
  const unit = (list: string[]) => `(?:${list.map(escape).join('|')})(?![${LETTER}])`;
  // Before the number only signs and codes ("$150", "USD 150"): a word such as "с" there would
  // turn "с 1 по 5 декабря" into an amount.
  const before = words.filter((w) => !/[a-zа-яёҳқғӯҷӣў]/i.test(w) || /^[a-z]{3}$/.test(w));
  const re = new RegExp(
    `^\\s*\\+?\\s*(?:${unit(before)}\\s*)?(\\d+(?:[.,]\\d+)?)\\s*(?:${unit(words)})?\\.?\\s*[-–—:]?\\s*(.*)$`,
    'i',
  );
  lineRes.set(key, re);
  return re;
}

/** Heading lines in every app language; the import hint names the current language's ones. */
const HEADINGS: [RegExp, RecordKind][] = [
  [/^(расходы|траты|харочот|хароҷот|xarajat(lar)?|expenses?|spending)\s*:?$/i, 'expense'],
  [/^(доходы|доход|даромад(ҳо)?|daromad(lar)?|income)\s*:?$/i, 'income'],
  [/^(накопления|сбережения|пасандоз(ҳо)?|jamg[ʻ'‘’`]?arma(lar)?|savings?)\s*:?$/i, 'saving'],
];

/**
 * Parses one "150 смн - телефон" line. Somoni words are always accepted, and so are the
 * selected currency's symbols, code and usual abbreviations. Returns null when the line holds
 * no amount.
 */
export function parseLine(line: string, currency?: CurrencyCode): { amount: number; label: string } | null {
  const m = line.match(lineRe(currency));
  if (!m) return null;
  const amount = parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { amount, label: (m[2] || '').trim() };
}

/**
 * Parses a whole note. A heading line ("Доходы", "Накопления", "Расходы", or the same in
 * Tajik, Uzbek or English) switches the kind for the lines below it, so one note can hold all three.
 */
export function parseNote(text: string, defaultKind: RecordKind = 'expense', currency?: CurrencyCode): ParseResult {
  const items: ParsedLine[] = [];
  const skipped: string[] = [];
  let kind = defaultKind;
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim();
    if (!s) continue;
    const heading = HEADINGS.find(([re]) => re.test(s));
    if (heading) {
      kind = heading[1];
      continue;
    }
    const p = parseLine(s, currency);
    if (p) items.push({ kind, ...p });
    else skipped.push(s);
  }
  return { items, skipped };
}

export const overrideKey = (kind: CategoryKind, label: string) => `${kind}:${label.trim().toLowerCase()}`;

export function splitKeywords(keywords: string): string[] {
  return keywords
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Lower case, with every apostrophe written one way: Uzbek "oʻ" and "gʻ" are typed as ʻ, ', ‘, ’
 * or `, and all of them should match the same keyword.
 */
const fold = (s: string) => s.toLowerCase().replace(/[ʻʼ'‘’`]/g, "'");

/**
 * Adds the keywords from `extra` that `existing` doesn't have yet (ignoring case and apostrophe
 * style), after the existing ones, which keep their order. Returns `existing` unchanged when
 * there is nothing to add.
 */
export function mergeKeywords(existing: string, extra: string): string {
  const have = new Set(splitKeywords(existing).map(fold));
  const add = splitKeywords(extra).filter((k) => {
    const f = fold(k);
    if (have.has(f)) return false;
    have.add(f);
    return true;
  });
  if (!add.length) return existing;
  const base = existing.trim().replace(/,\s*$/, '');
  return base ? `${base}, ${add.join(', ')}` : add.join(', ');
}

/**
 * Picks a category for a label. A remembered manual choice wins; otherwise
 * the longest matching keyword wins, and on a tie the later category wins
 * (so a category the user added later beats a built-in one).
 */
export function guessCategory(
  label: string,
  kind: CategoryKind,
  categories: Category[],
  overrides: Overrides = {},
): string {
  const ofKind = categories.filter((c) => c.kind === kind);
  const remembered = overrides[overrideKey(kind, label)];
  if (remembered && ofKind.some((c) => c.id === remembered)) return remembered;
  return keywordMatch(label, kind, categories)?.id ?? ofKind.find((c) => c.isOther)?.id ?? '';
}

/**
 * The category whose keyword the label holds, with that keyword's length: the longest keyword
 * wins, and on a tie the later category. Null when no keyword matches.
 */
export function keywordMatch(
  label: string,
  kind: CategoryKind,
  categories: Category[],
): { id: string; length: number } | null {
  const l = fold(label);
  let best: { id: string; length: number } | null = null;
  for (const c of categories) {
    if (c.kind !== kind || c.isOther) continue;
    for (const k of splitKeywords(c.keywords).map(fold)) {
      if (l.includes(k) && k.length >= (best?.length ?? 0)) best = { id: c.id, length: k.length };
    }
  }
  return best;
}

import type { Category, CategoryKind, Overrides, RecordKind } from './types.ts';

export interface ParsedLine {
  kind: RecordKind;
  amount: number;
  label: string;
}

export interface ParseResult {
  items: ParsedLine[];
  /** Lines that looked like neither a record nor a heading */
  skipped: string[];
}

const LINE_RE = /^\s*\+?\s*(\d+(?:[.,]\d+)?)\s*(?:смн|сомони|сом|с\.?|tjs)?\.?\s*[-–—:]?\s*(.*)$/i;

const HEADINGS: [RegExp, RecordKind][] = [
  [/^(расходы|траты|харочот)\s*:?$/i, 'expense'],
  [/^(доходы|доход|даромад)\s*:?$/i, 'income'],
  [/^(накопления|сбережения|пасандоз)\s*:?$/i, 'saving'],
];

/** Parses one "150 смн - телефон" line. Returns null when the line holds no amount. */
export function parseLine(line: string): { amount: number; label: string } | null {
  const m = line.match(LINE_RE);
  if (!m) return null;
  const amount = parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { amount, label: (m[2] || '').trim() || 'без описания' };
}

/**
 * Parses a whole note. A heading line ("Доходы", "Накопления", "Расходы")
 * switches the kind for the lines below it, so one note can hold all three.
 */
export function parseNote(text: string, defaultKind: RecordKind = 'expense'): ParseResult {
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
    const p = parseLine(s);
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
  const other = ofKind.find((c) => c.isOther);
  const remembered = overrides[overrideKey(kind, label)];
  if (remembered && ofKind.some((c) => c.id === remembered)) return remembered;

  const l = label.toLowerCase();
  let best = other?.id ?? '';
  let bestLen = 0;
  for (const c of ofKind) {
    if (c.isOther) continue;
    for (const k of splitKeywords(c.keywords)) {
      if (l.includes(k) && k.length >= bestLen) {
        best = c.id;
        bestLen = k.length;
      }
    }
  }
  return best;
}

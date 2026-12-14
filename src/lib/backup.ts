import { categoryName } from './i18n.ts';
import { iconOrDefault } from './icons.ts';
import type { Lang } from './lang.ts';
import { STRINGS } from './strings/index.ts';
import type { Category, CategoryKind, MoneyRecord, Overrides, RecordKind, RecurringRule } from './types.ts';

/**
 * Settings a backup carries. Pro and the app lock stay out: Pro belongs to the store account
 * (restored with "Restore purchase"), and the lock to the phone it was turned on.
 */
export const BACKUP_SETTINGS = ['lang', 'currency', 'goal_name', 'goal_amount'];
export const BACKUP_VERSION = 1;

export interface BackupData {
  categories: Category[];
  records: MoneyRecord[];
  overrides: Overrides;
  recurring: RecurringRule[];
  settings: Record<string, string>;
}

/** The backup file: everything on the phone, as JSON. */
export interface Backup extends BackupData {
  app: 'sarfa';
  version: number;
  /** When the copy was made, ISO 8601 */
  exportedAt: string;
}

export class BackupError extends Error {
  /** `invalid`: not a Sarfa backup or damaged; `newer`: made by a later version of the app */
  reason: 'invalid' | 'newer';
  constructor(reason: 'invalid' | 'newer') {
    super(`Backup is ${reason}`);
    this.reason = reason;
  }
}

const pickSettings = (settings: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(settings).filter(([k, v]) => BACKUP_SETTINGS.includes(k) && typeof v === 'string'),
  ) as Record<string, string>;

export function makeBackup(data: BackupData, now = new Date()): Backup {
  return {
    app: 'sarfa',
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    categories: data.categories,
    records: data.records,
    overrides: data.overrides,
    recurring: data.recurring,
    settings: pickSettings(data.settings),
  };
}

// Checks for a file read back from the phone's storage, which may come from anywhere.
type Obj = Record<string, unknown>;
const RECORD_KINDS: RecordKind[] = ['expense', 'income', 'saving'];
const CATEGORY_KINDS: CategoryKind[] = ['expense', 'income'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isInt = (v: unknown): v is number => Number.isInteger(v);
const isCategoryId = (v: unknown): v is string | null => v === null || isStr(v);

function invalid(): never {
  throw new BackupError('invalid');
}

function toCategory(v: unknown): Category {
  if (
    !isObj(v) || !isStr(v.id) || !CATEGORY_KINDS.includes(v.kind as CategoryKind) || !isStr(v.name) ||
    !isStr(v.color) || !isStr(v.keywords) || !isNum(v.sort) || typeof v.isOther !== 'boolean'
  ) invalid();
  const budget = isNum(v.budget) && v.budget > 0 ? v.budget : 0;
  return {
    // Copies made before icons, or with an icon from a later version, get the category's default.
    id: v.id, kind: v.kind as CategoryKind, name: v.name, color: v.color, icon: iconOrDefault(v.icon, v.id),
    keywords: v.keywords, sort: v.sort, isOther: v.isOther, budget,
  };
}

function toRecord(v: unknown): MoneyRecord {
  if (
    !isObj(v) || !isInt(v.id) || !RECORD_KINDS.includes(v.kind as RecordKind) || !isNum(v.amount) ||
    !isStr(v.label) || !isCategoryId(v.categoryId) || !isStr(v.date) || !DATE.test(v.date) || !isNum(v.createdAt)
  ) invalid();
  return {
    id: v.id, kind: v.kind as RecordKind, amount: v.amount, label: v.label, categoryId: v.categoryId,
    date: v.date, createdAt: v.createdAt,
  };
}

function toRule(v: unknown): RecurringRule {
  if (
    !isObj(v) || !isInt(v.id) || !RECORD_KINDS.includes(v.kind as RecordKind) || !isNum(v.amount) ||
    !isStr(v.label) || !isCategoryId(v.categoryId) || !isInt(v.day) || v.day < 1 || v.day > 31 ||
    !isStr(v.lastMonth) || !MONTH.test(v.lastMonth) || !isNum(v.createdAt)
  ) invalid();
  return {
    id: v.id, kind: v.kind as RecordKind, amount: v.amount, label: v.label, categoryId: v.categoryId,
    day: v.day, lastMonth: v.lastMonth, createdAt: v.createdAt,
  };
}

const unique = (ids: unknown[]) => new Set(ids).size === ids.length;

/** Reads a backup file's text. Throws a `BackupError` when it isn't one this version can restore. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    invalid();
  }
  if (
    !isObj(raw) || raw.app !== 'sarfa' || !isInt(raw.version) || !isStr(raw.exportedAt) ||
    Number.isNaN(Date.parse(raw.exportedAt))
  ) invalid();
  if (raw.version > BACKUP_VERSION) throw new BackupError('newer');
  if (!Array.isArray(raw.categories) || !Array.isArray(raw.records)) invalid();

  const categories = raw.categories.map(toCategory);
  const records = raw.records.map(toRecord);
  const recurring = Array.isArray(raw.recurring) ? raw.recurring.map(toRule) : [];
  if (!unique(categories.map((c) => c.id)) || !unique(records.map((r) => r.id)) || !unique(recurring.map((r) => r.id))) {
    invalid();
  }
  // Each kind keeps its "Прочее": deleting a category moves its records there.
  if (!CATEGORY_KINDS.every((k) => categories.some((c) => c.kind === k && c.isOther))) invalid();

  const overrides = isObj(raw.overrides)
    ? (Object.fromEntries(Object.entries(raw.overrides).filter(([, v]) => isStr(v))) as Overrides)
    : {};
  return {
    app: 'sarfa',
    version: raw.version,
    exportedAt: raw.exportedAt,
    categories,
    records,
    overrides,
    recurring,
    settings: isObj(raw.settings) ? pickSettings(raw.settings) : {},
  };
}

/**
 * All records as CSV for Excel and Google Sheets, oldest first. Russian, Tajik and Uzbek use the
 * separator and decimal comma their Excel expects ("1234,5;"), English the comma and point.
 * A byte-order mark makes Excel read the Cyrillic text as UTF-8.
 */
export function toCsv(records: MoneyRecord[], categories: Category[], lang: Lang): string {
  const s = STRINGS[lang];
  const sep = lang === 'en' ? ',' : ';';
  const decimal = lang === 'en' ? '.' : ',';
  const byId = new Map(categories.map((c) => [c.id, c]));
  const other = (kind: CategoryKind) => categories.find((c) => c.kind === kind && c.isOther);

  const cell = (value: string) => {
    // A leading = + - @ would run as a formula in a spreadsheet.
    const v = /^[=+\-@]/.test(value) ? `'${value}` : value;
    return /[",;\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const amount = (n: number) => String(Math.round(n * 100) / 100).replace('.', decimal);

  const rows = [...records]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((r) => {
      const cat = r.kind === 'saving' ? undefined : (byId.get(r.categoryId ?? '') ?? other(r.kind));
      return [r.date, cell(s.kind[r.kind]), amount(r.amount), cell(cat ? categoryName(cat, lang) : ''), cell(r.label)].join(sep);
    });
  return '﻿' + [s.data.csvHeader.map(cell).join(sep), ...rows].join('\r\n') + '\r\n';
}

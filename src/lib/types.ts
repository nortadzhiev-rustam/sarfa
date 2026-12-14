import type { CategoryIcon } from './icons.ts';

export type RecordKind = 'expense' | 'income' | 'saving';
export type CategoryKind = 'expense' | 'income';

export interface Category {
  id: string;
  kind: CategoryKind;
  name: string;
  color: string;
  /** Drawn on its colour on Обзор's donut; see lib/icons.ts */
  icon: CategoryIcon;
  keywords: string;
  sort: number;
  isOther: boolean;
  /** Monthly spending limit (Pro); 0 means none. Only expense categories use it. */
  budget: number;
}

export interface MoneyRecord {
  id: number;
  kind: RecordKind;
  amount: number;
  label: string;
  /** null for savings, which have no categories */
  categoryId: string | null;
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  createdAt: number;
}

export interface Goal {
  name: string;
  amount: number;
}

/** Remembered manual category choices, keyed by `${kind}:${label in lower case}` */
export type Overrides = Record<string, string>;

/** A record added again every month (Pro), such as rent or a salary. */
export interface RecurringRule {
  id: number;
  kind: RecordKind;
  amount: number;
  label: string;
  categoryId: string | null;
  /** Day of the month, 1–31; months with fewer days use their last day */
  day: number;
  /** Month of the latest record the rule added, YYYY-MM */
  lastMonth: string;
  createdAt: number;
}

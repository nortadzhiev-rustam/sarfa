export type RecordKind = 'expense' | 'income' | 'saving';
export type CategoryKind = 'expense' | 'income';

export interface Category {
  id: string;
  kind: CategoryKind;
  name: string;
  color: string;
  keywords: string;
  sort: number;
  isOther: boolean;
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

import type { Category, MoneyRecord } from './types.ts';

export interface CategoryTotal {
  category: Category;
  sum: number;
  count: number;
  share: number;
}

export interface Summary {
  income: number;
  expense: number;
  saving: number;
  /** income − expenses − savings: money that is free to spend */
  balance: number;
  expenseByCategory: CategoryTotal[];
  incomeByCategory: CategoryTotal[];
}

function byCategory(records: MoneyRecord[], categories: Category[], total: number): CategoryTotal[] {
  const fallback = categories.find((c) => c.isOther);
  const map = new Map<string, CategoryTotal>();
  for (const r of records) {
    const cat = categories.find((c) => c.id === r.categoryId) ?? fallback;
    if (!cat) continue;
    const t = map.get(cat.id) ?? { category: cat, sum: 0, count: 0, share: 0 };
    t.sum += r.amount;
    t.count += 1;
    map.set(cat.id, t);
  }
  return [...map.values()]
    .map((t) => ({ ...t, share: total > 0 ? t.sum / total : 0 }))
    .sort((a, b) => b.sum - a.sum);
}

export interface BudgetLine {
  category: Category;
  spent: number;
  budget: number;
  /** spent ÷ budget: 1 is the whole limit, above 1 is overspent */
  ratio: number;
  /** budget − spent; negative when overspent */
  left: number;
}

/**
 * Expense categories with a monthly limit and how much of it the month's spending used, the
 * closest to their limit first. Spending is counted as in `summarize`, so the two agree.
 */
export function budgetLines(expenseByCategory: CategoryTotal[], categories: Category[]): BudgetLine[] {
  return categories
    .filter((c) => c.kind === 'expense' && c.budget > 0)
    .map((c) => {
      const spent = expenseByCategory.find((t) => t.category.id === c.id)?.sum ?? 0;
      return { category: c, spent, budget: c.budget, ratio: spent / c.budget, left: c.budget - spent };
    })
    .sort((a, b) => b.ratio - a.ratio || a.category.sort - b.category.sort);
}

/**
 * One category's records, newest first, counted as `summarize` counts them: a record whose
 * category is gone belongs to its kind's "Прочее". Empty for an unknown category.
 */
export function recordsOfCategory(records: MoneyRecord[], categories: Category[], categoryId: string): MoneyRecord[] {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return [];
  const ofKind = categories.filter((c) => c.kind === category.kind);
  const other = ofKind.find((c) => c.isOther);
  return records
    .filter((r) => r.kind === category.kind && (ofKind.find((c) => c.id === r.categoryId) ?? other)?.id === categoryId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export function summarize(records: MoneyRecord[], categories: Category[]): Summary {
  const sum = (kind: MoneyRecord['kind']) =>
    records.filter((r) => r.kind === kind).reduce((s, r) => s + r.amount, 0);
  const income = sum('income');
  const expense = sum('expense');
  const saving = sum('saving');
  return {
    income,
    expense,
    saving,
    balance: income - expense - saving,
    expenseByCategory: byCategory(
      records.filter((r) => r.kind === 'expense'),
      categories.filter((c) => c.kind === 'expense'),
      expense,
    ),
    incomeByCategory: byCategory(
      records.filter((r) => r.kind === 'income'),
      categories.filter((c) => c.kind === 'income'),
      income,
    ),
  };
}

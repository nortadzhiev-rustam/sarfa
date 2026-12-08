import type { SQLiteDatabase } from 'expo-sqlite';
import type { Category, CategoryKind, Goal, MoneyRecord, Overrides, RecordKind } from '@/lib/types';

interface CategoryRow {
  id: string;
  kind: CategoryKind;
  name: string;
  color: string;
  keywords: string;
  sort: number;
  is_other: number;
}

interface RecordRow {
  id: number;
  kind: RecordKind;
  amount: number;
  label: string;
  category_id: string | null;
  date: string;
  created_at: number;
}

const toCategory = (r: CategoryRow): Category => ({
  id: r.id,
  kind: r.kind,
  name: r.name,
  color: r.color,
  keywords: r.keywords,
  sort: r.sort,
  isOther: r.is_other === 1,
});

const toRecord = (r: RecordRow): MoneyRecord => ({
  id: r.id,
  kind: r.kind,
  amount: r.amount,
  label: r.label,
  categoryId: r.category_id,
  date: r.date,
  createdAt: r.created_at,
});

export type NewRecord = Omit<MoneyRecord, 'id' | 'createdAt'>;

export const repo = {
  async categories(db: SQLiteDatabase): Promise<Category[]> {
    const rows = await db.getAllAsync<CategoryRow>('SELECT * FROM categories ORDER BY kind, sort, rowid');
    return rows.map(toCategory);
  },

  async recordsForMonth(db: SQLiteDatabase, month: string): Promise<MoneyRecord[]> {
    const rows = await db.getAllAsync<RecordRow>(
      "SELECT * FROM records WHERE date >= ? AND date <= ? ORDER BY date DESC, created_at DESC",
      `${month}-01`,
      `${month}-31`,
    );
    return rows.map(toRecord);
  },

  async record(db: SQLiteDatabase, id: number): Promise<MoneyRecord | null> {
    const row = await db.getFirstAsync<RecordRow>('SELECT * FROM records WHERE id = ?', id);
    return row ? toRecord(row) : null;
  },

  async savedAllTime(db: SQLiteDatabase): Promise<number> {
    const row = await db.getFirstAsync<{ total: number | null }>(
      "SELECT SUM(amount) AS total FROM records WHERE kind = 'saving'",
    );
    return row?.total ?? 0;
  },

  async insertRecords(db: SQLiteDatabase, items: NewRecord[]) {
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      for (const [i, r] of items.entries()) {
        await db.runAsync(
          'INSERT INTO records (kind, amount, label, category_id, date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          r.kind, r.amount, r.label, r.categoryId, r.date, now + i,
        );
      }
    });
  },

  async updateRecord(db: SQLiteDatabase, id: number, r: NewRecord) {
    await db.runAsync(
      'UPDATE records SET kind = ?, amount = ?, label = ?, category_id = ?, date = ? WHERE id = ?',
      r.kind, r.amount, r.label, r.categoryId, r.date, id,
    );
  },

  async deleteRecord(db: SQLiteDatabase, id: number) {
    await db.runAsync('DELETE FROM records WHERE id = ?', id);
  },

  async insertCategory(db: SQLiteDatabase, c: Category) {
    await db.runAsync(
      'INSERT INTO categories (id, kind, name, color, keywords, sort, is_other) VALUES (?, ?, ?, ?, ?, ?, 0)',
      c.id, c.kind, c.name, c.color, c.keywords, c.sort,
    );
  },

  async updateCategory(db: SQLiteDatabase, id: string, patch: Partial<Pick<Category, 'name' | 'color' | 'keywords'>>) {
    const fields = Object.entries(patch).filter(([, v]) => v !== undefined);
    if (!fields.length) return;
    await db.runAsync(
      `UPDATE categories SET ${fields.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`,
      ...fields.map(([, v]) => v as string),
      id,
    );
  },

  /** Deletes a category; its records and remembered choices move to that kind's "Прочее". */
  async deleteCategory(db: SQLiteDatabase, id: string, otherId: string) {
    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE records SET category_id = ? WHERE category_id = ?', otherId, id);
      await db.runAsync('DELETE FROM overrides WHERE category_id = ?', id);
      await db.runAsync('DELETE FROM categories WHERE id = ? AND is_other = 0', id);
    });
  },

  async overrides(db: SQLiteDatabase): Promise<Overrides> {
    const rows = await db.getAllAsync<{ key: string; category_id: string }>('SELECT * FROM overrides');
    return Object.fromEntries(rows.map((r) => [r.key, r.category_id]));
  },

  async setOverride(db: SQLiteDatabase, key: string, categoryId: string | null) {
    if (categoryId) {
      await db.runAsync('INSERT OR REPLACE INTO overrides (key, category_id) VALUES (?, ?)', key, categoryId);
    } else {
      await db.runAsync('DELETE FROM overrides WHERE key = ?', key);
    }
  },

  async goal(db: SQLiteDatabase): Promise<Goal> {
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      "SELECT * FROM settings WHERE key IN ('goal_name','goal_amount')",
    );
    const get = (k: string) => rows.find((r) => r.key === k)?.value ?? '';
    return { name: get('goal_name'), amount: Number(get('goal_amount')) || 0 };
  },

  /** The stored language and currency codes; null until the user picks one in Настройки. */
  async prefs(db: SQLiteDatabase): Promise<{ lang: string | null; currency: string | null }> {
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      "SELECT * FROM settings WHERE key IN ('lang','currency')",
    );
    const get = (k: string) => rows.find((r) => r.key === k)?.value ?? null;
    return { lang: get('lang'), currency: get('currency') };
  },

  async setPref(db: SQLiteDatabase, key: 'lang' | 'currency', value: string) {
    await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
  },

  async setGoal(db: SQLiteDatabase, goal: Goal) {
    await db.withTransactionAsync(async () => {
      await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES ('goal_name', ?)", goal.name);
      await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES ('goal_amount', ?)", String(goal.amount));
    });
  },
};

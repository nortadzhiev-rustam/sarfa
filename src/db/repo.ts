import type { SQLiteDatabase } from 'expo-sqlite';
import { BACKUP_SETTINGS, type BackupData } from '@/lib/backup';
import { iconOrDefault } from '@/lib/icons';
import { dueDates } from '@/lib/recurring';
import type { Category, CategoryKind, Goal, MoneyRecord, Overrides, RecordKind, RecurringRule } from '@/lib/types';

interface CategoryRow {
  id: string;
  kind: CategoryKind;
  name: string;
  color: string;
  /** Missing before database version 5 */
  icon?: string | null;
  keywords: string;
  sort: number;
  is_other: number;
  budget: number;
}

interface RecurringRow {
  id: number;
  kind: RecordKind;
  amount: number;
  label: string;
  category_id: string | null;
  day: number;
  last_month: string;
  created_at: number;
}

/** On/off settings stored as '1' in `settings`: Pro bought, app lock on. */
export type Flag = 'pro' | 'lock';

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
  icon: iconOrDefault(r.icon, r.id),
  keywords: r.keywords,
  sort: r.sort,
  isOther: r.is_other === 1,
  budget: r.budget ?? 0,
});

const toRule = (r: RecurringRow): RecurringRule => ({
  id: r.id,
  kind: r.kind,
  amount: r.amount,
  label: r.label,
  categoryId: r.category_id,
  day: r.day,
  lastMonth: r.last_month,
  createdAt: r.created_at,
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
export type NewRule = Omit<RecurringRule, 'id' | 'createdAt'>;

const insertRecord = (db: SQLiteDatabase, r: NewRecord, createdAt: number) =>
  db.runAsync(
    'INSERT INTO records (kind, amount, label, category_id, date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    r.kind, r.amount, r.label, r.categoryId, r.date, createdAt,
  );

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

  async allRecords(db: SQLiteDatabase): Promise<MoneyRecord[]> {
    const rows = await db.getAllAsync<RecordRow>('SELECT * FROM records ORDER BY date, created_at');
    return rows.map(toRecord);
  },

  async insertRecords(db: SQLiteDatabase, items: NewRecord[]) {
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      for (const [i, r] of items.entries()) await insertRecord(db, r, now + i);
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
      'INSERT INTO categories (id, kind, name, color, icon, keywords, sort, is_other) VALUES (?, ?, ?, ?, ?, ?, ?, 0)',
      c.id, c.kind, c.name, c.color, c.icon, c.keywords, c.sort,
    );
  },

  async updateCategory(db: SQLiteDatabase, id: string, patch: CategoryPatch) {
    // Only these column names ever reach the SQL text; the values are bound.
    const fields = Object.entries(patch).filter(
      ([k, v]) => v !== undefined && (k === 'name' || k === 'color' || k === 'icon' || k === 'keywords' || k === 'budget'),
    );
    if (!fields.length) return;
    await db.runAsync(
      `UPDATE categories SET ${fields.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`,
      ...fields.map(([, v]) => v as string | number),
      id,
    );
  },

  /** Deletes a category; its records, repeating records and remembered choices move to that kind's "Прочее". */
  async deleteCategory(db: SQLiteDatabase, id: string, otherId: string) {
    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE records SET category_id = ? WHERE category_id = ?', otherId, id);
      await db.runAsync('UPDATE recurring SET category_id = ? WHERE category_id = ?', otherId, id);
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

  async flags(db: SQLiteDatabase): Promise<Record<Flag, boolean>> {
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      "SELECT * FROM settings WHERE key IN ('pro','lock')",
    );
    const on = (k: Flag) => rows.some((r) => r.key === k && r.value === '1');
    return { pro: on('pro'), lock: on('lock') };
  },

  async setFlag(db: SQLiteDatabase, key: Flag, on: boolean) {
    if (on) await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, '1')", key);
    else await db.runAsync('DELETE FROM settings WHERE key = ?', key);
  },

  async recurring(db: SQLiteDatabase): Promise<RecurringRule[]> {
    const rows = await db.getAllAsync<RecurringRow>('SELECT * FROM recurring ORDER BY day, created_at');
    return rows.map(toRule);
  },

  async insertRecurring(db: SQLiteDatabase, r: NewRule) {
    await db.runAsync(
      'INSERT INTO recurring (kind, amount, label, category_id, day, last_month, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      r.kind, r.amount, r.label, r.categoryId, r.day, r.lastMonth, Date.now(),
    );
  },

  async deleteRecurring(db: SQLiteDatabase, id: number) {
    await db.runAsync('DELETE FROM recurring WHERE id = ?', id);
  },

  /**
   * Adds the records repeating rules owe up to `todayKey` and moves each rule on to the latest
   * month it filled. Returns how many records were added.
   */
  async generateRecurring(db: SQLiteDatabase, todayKey: string): Promise<number> {
    let added = 0;
    await db.withTransactionAsync(async () => {
      const rules = (await db.getAllAsync<RecurringRow>('SELECT * FROM recurring')).map(toRule);
      const now = Date.now();
      for (const rule of rules) {
        const dates = dueDates(rule, todayKey);
        if (!dates.length) continue;
        for (const date of dates) {
          await insertRecord(db, { kind: rule.kind, amount: rule.amount, label: rule.label, categoryId: rule.categoryId, date }, now + added);
          added += 1;
        }
        await db.runAsync('UPDATE recurring SET last_month = ? WHERE id = ?', dates[dates.length - 1].slice(0, 7), rule.id);
      }
    });
    return added;
  },

  /** Everything a backup file holds. */
  async backupData(db: SQLiteDatabase): Promise<BackupData> {
    const [categories, records, overrides, recurring, settings] = await Promise.all([
      repo.categories(db),
      repo.allRecords(db),
      repo.overrides(db),
      repo.recurring(db),
      db.getAllAsync<{ key: string; value: string }>('SELECT * FROM settings'),
    ]);
    return {
      categories,
      records,
      overrides,
      recurring,
      settings: Object.fromEntries(settings.filter((r) => BACKUP_SETTINGS.includes(r.key)).map((r) => [r.key, r.value])),
    };
  },

  /** Replaces all data with a backup's, in one transaction. Pro and the app lock stay as they are. */
  async replaceAll(db: SQLiteDatabase, data: BackupData) {
    await db.withTransactionAsync(async () => {
      await db.execAsync('DELETE FROM records; DELETE FROM categories; DELETE FROM overrides; DELETE FROM recurring;');
      await db.runAsync(
        `DELETE FROM settings WHERE key IN (${BACKUP_SETTINGS.map(() => '?').join(', ')})`,
        ...BACKUP_SETTINGS,
      );
      for (const c of data.categories) {
        await db.runAsync(
          'INSERT INTO categories (id, kind, name, color, icon, keywords, sort, is_other, budget) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          c.id, c.kind, c.name, c.color, c.icon, c.keywords, c.sort, c.isOther ? 1 : 0, c.budget,
        );
      }
      for (const r of data.records) {
        await db.runAsync(
          'INSERT INTO records (id, kind, amount, label, category_id, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          r.id, r.kind, r.amount, r.label, r.categoryId, r.date, r.createdAt,
        );
      }
      for (const [key, categoryId] of Object.entries(data.overrides)) {
        await db.runAsync('INSERT INTO overrides (key, category_id) VALUES (?, ?)', key, categoryId);
      }
      for (const r of data.recurring) {
        await db.runAsync(
          'INSERT INTO recurring (id, kind, amount, label, category_id, day, last_month, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          r.id, r.kind, r.amount, r.label, r.categoryId, r.day, r.lastMonth, r.createdAt,
        );
      }
      for (const [key, value] of Object.entries(data.settings)) {
        await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', key, value);
      }
    });
  },
};

export type CategoryPatch = Partial<Pick<Category, 'name' | 'color' | 'icon' | 'keywords' | 'budget'>>;

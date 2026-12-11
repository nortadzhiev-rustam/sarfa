import type { SQLiteDatabase } from 'expo-sqlite';
import { mergeKeywords } from '@/lib/parse';
import { SEED_CATEGORIES, SEED_KEYWORDS_V2 } from './seed';

const DATABASE_VERSION = 3;

/** Runs from SQLiteProvider's onInit before any screen reads the database. */
export async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('expense','income')),
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        keywords TEXT NOT NULL DEFAULT '',
        sort INTEGER NOT NULL DEFAULT 0,
        is_other INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL CHECK (kind IN ('expense','income','saving')),
        amount REAL NOT NULL,
        label TEXT NOT NULL,
        category_id TEXT,
        date TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS records_date ON records (date);
      CREATE TABLE IF NOT EXISTS overrides (
        key TEXT PRIMARY KEY NOT NULL,
        category_id TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    await db.withTransactionAsync(async () => {
      for (const [i, c] of SEED_CATEGORIES.entries()) {
        await db.runAsync(
          'INSERT OR IGNORE INTO categories (id, kind, name, color, keywords, sort, is_other) VALUES (?, ?, ?, ?, ?, ?, ?)',
          c.id, c.kind, c.name, c.color, c.keywords, c.isOther ? 10000 : i, c.isOther ? 1 : 0,
        );
      }
    });
    version = 1;
  }

  if (version === 1) {
    // English and Uzbek keywords for the built-in categories. Appended to what each category has,
    // so keywords the user typed or removed stay as they are; a deleted category is skipped.
    // A new install runs this right after the seed above.
    await db.withTransactionAsync(async () => {
      for (const [id, extra] of Object.entries(SEED_KEYWORDS_V2)) {
        const cat = await db.getFirstAsync<{ keywords: string }>('SELECT keywords FROM categories WHERE id = ?', id);
        if (!cat) continue;
        const merged = mergeKeywords(cat.keywords, extra);
        if (merged !== cat.keywords) await db.runAsync('UPDATE categories SET keywords = ? WHERE id = ?', merged, id);
      }
    });
    version = 2;
  }

  if (version === 2) {
    // Pro: a monthly limit per expense category (0 = none) and records repeated every month.
    await db.execAsync(`
      ALTER TABLE categories ADD COLUMN budget REAL NOT NULL DEFAULT 0;
      CREATE TABLE IF NOT EXISTS recurring (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL CHECK (kind IN ('expense','income','saving')),
        amount REAL NOT NULL,
        label TEXT NOT NULL,
        category_id TEXT,
        day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 31),
        last_month TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
    version = 3;
  }

  // Future migrations go here: if (version === 3) { ...; version = 4; }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

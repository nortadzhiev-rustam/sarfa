import { getLocales } from 'expo-localization';
import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import { repo, type CategoryPatch, type NewRecord } from '@/db/repo';
import { PALETTE } from '@/db/seed';
import type { BackupData } from '@/lib/backup';
import { DEFAULT_CURRENCY, isCurrency, type CurrencyCode } from '@/lib/currency';
import { DEFAULT_ICON } from '@/lib/icons';
import { monthOf, today } from '@/lib/format';
import { isLang, langFromLocales, type Lang } from '@/lib/lang';
import { guessCategory, overrideKey } from '@/lib/parse';
import type { Category, CategoryKind, Goal, MoneyRecord, Overrides, RecurringRule } from '@/lib/types';

/** The device's first supported language, used until the user picks one in Настройки. */
const deviceLang = () => langFromLocales(getLocales().map((l) => l.languageTag));

interface DataState {
  db: SQLiteDatabase | null;
  ready: boolean;
  /** UI language: the stored choice, otherwise the device language, otherwise Russian */
  lang: Lang;
  /** Currency amounts are shown in; nothing is converted when it changes */
  currency: CurrencyCode;
  /** Month on screen, YYYY-MM */
  month: string;
  categories: Category[];
  records: MoneyRecord[];
  overrides: Overrides;
  goal: Goal;
  savedAllTime: number;
  /** Sarfa Pro bought (or restored) on this phone */
  pro: boolean;
  /** Ask for Face ID, a fingerprint or the passcode when the app opens (Pro) */
  lock: boolean;
  /** Records added again every month (Pro) */
  recurring: RecurringRule[];

  init(db: SQLiteDatabase): Promise<void>;
  setMonth(month: string): Promise<void>;
  reload(): Promise<void>;

  /** Category the app would pick for this label right now. */
  guess(label: string, kind: CategoryKind): string;
  /**
   * Saves records. When `manualCategoryId` differs from the automatic guess,
   * the choice is remembered for that label, like on the web page.
   */
  addRecords(items: NewRecord[]): Promise<void>;
  saveRecord(id: number | null, item: NewRecord, rememberChoice: boolean): Promise<void>;
  deleteRecord(id: number): Promise<void>;

  /** Adds a category named `name` (in the current language) and returns its id. */
  addCategory(kind: CategoryKind, name: string): Promise<string>;
  updateCategory(id: string, patch: CategoryPatch): Promise<void>;
  deleteCategory(id: string): Promise<void>;

  setGoal(goal: Goal): Promise<void>;
  /** Switches the UI language at once and remembers it. */
  setLang(lang: Lang): Promise<void>;
  /** Switches the currency at once and remembers it. */
  setCurrency(currency: CurrencyCode): Promise<void>;

  /** Turns Pro on after a purchase or restore (and off only in development). */
  setPro(on: boolean): Promise<void>;
  setLock(on: boolean): Promise<void>;
  /** Repeats `item` every month on its date's day, starting the month after it. */
  addRecurring(item: NewRecord): Promise<void>;
  deleteRecurring(id: number): Promise<void>;
  /** Adds the records repeating rules owe by today. Runs only with Pro. */
  runRecurring(): Promise<void>;
  /** Replaces everything with a backup's data and applies its language and currency. */
  restoreBackup(data: BackupData): Promise<void>;
}

/** One generation at a time: launch and returning to the app can ask at once. */
let recurringRun: Promise<void> | null = null;

const need = (db: SQLiteDatabase | null) => {
  if (!db) throw new Error('Database is not ready');
  return db;
};

export const useData = create<DataState>((set, get) => ({
  db: null,
  ready: false,
  lang: deviceLang(),
  currency: DEFAULT_CURRENCY,
  month: monthOf(today()),
  categories: [],
  records: [],
  overrides: {},
  goal: { name: '', amount: 0 },
  savedAllTime: 0,
  pro: false,
  lock: false,
  recurring: [],

  async init(db) {
    set({ db });
    const [prefs, flags] = await Promise.all([repo.prefs(db), repo.flags(db)]);
    set({
      lang: isLang(prefs.lang) ? prefs.lang : deviceLang(),
      currency: isCurrency(prefs.currency) ? prefs.currency : DEFAULT_CURRENCY,
      pro: flags.pro,
      lock: flags.lock,
    });
    await get().reload();
    await get().runRecurring();
    set({ ready: true });
  },

  async setMonth(month) {
    set({ month });
    const db = need(get().db);
    set({ records: await repo.recordsForMonth(db, month) });
  },

  async reload() {
    const db = need(get().db);
    const [categories, records, overrides, goal, savedAllTime, recurring] = await Promise.all([
      repo.categories(db),
      repo.recordsForMonth(db, get().month),
      repo.overrides(db),
      repo.goal(db),
      repo.savedAllTime(db),
      repo.recurring(db),
    ]);
    set({ categories, records, overrides, goal, savedAllTime, recurring });
  },

  guess(label, kind) {
    const { categories, overrides } = get();
    return guessCategory(label, kind, categories, overrides);
  },

  async addRecords(items) {
    if (!items.length) return;
    await repo.insertRecords(need(get().db), items);
    await get().reload();
  },

  async saveRecord(id, item, rememberChoice) {
    const db = need(get().db);
    if (rememberChoice && item.kind !== 'saving' && item.categoryId) {
      const key = overrideKey(item.kind, item.label);
      const { categories } = get();
      // Remember only when it differs from what keywords alone would choose.
      const auto = guessCategory(item.label, item.kind, categories, {});
      await repo.setOverride(db, key, item.categoryId === auto ? null : item.categoryId);
    }
    if (id == null) await repo.insertRecords(db, [item]);
    else await repo.updateRecord(db, id, item);
    await get().reload();
  },

  async deleteRecord(id) {
    await repo.deleteRecord(need(get().db), id);
    await get().reload();
  },

  async addCategory(kind, name) {
    const db = need(get().db);
    const ofKind = get().categories.filter((c) => c.kind === kind);
    const used = new Set(ofKind.map((c) => c.color.toLowerCase()));
    const color = PALETTE.find((p) => !used.has(p)) ?? PALETTE[ofKind.length % PALETTE.length];
    const maxSort = Math.max(0, ...ofKind.filter((c) => !c.isOther).map((c) => c.sort));
    const id = `${kind[0]}_${Date.now().toString(36)}`;
    await repo.insertCategory(db, { id, kind, name, color, icon: DEFAULT_ICON, keywords: '', sort: maxSort + 1, isOther: false, budget: 0 });
    await get().reload();
    return id;
  },

  async updateCategory(id, patch) {
    // Update in memory first so typing stays smooth, then persist.
    set({ categories: get().categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
    await repo.updateCategory(need(get().db), id, patch);
  },

  async deleteCategory(id) {
    const { categories } = get();
    const cat = categories.find((c) => c.id === id);
    const other = categories.find((c) => c.kind === cat?.kind && c.isOther);
    if (!cat || cat.isOther || !other) return;
    await repo.deleteCategory(need(get().db), id, other.id);
    await get().reload();
  },

  async setGoal(goal) {
    await repo.setGoal(need(get().db), goal);
    set({ goal });
  },

  async setLang(lang) {
    set({ lang });
    await repo.setPref(need(get().db), 'lang', lang);
  },

  async setCurrency(currency) {
    set({ currency });
    await repo.setPref(need(get().db), 'currency', currency);
  },

  async setPro(on) {
    if (get().pro === on) return;
    set({ pro: on });
    await repo.setFlag(need(get().db), 'pro', on);
    // Rules made before (a restored backup, an earlier purchase) catch up now.
    if (on) await get().runRecurring();
  },

  async setLock(on) {
    set({ lock: on });
    await repo.setFlag(need(get().db), 'lock', on);
  },

  async addRecurring(item) {
    const db = need(get().db);
    await repo.insertRecurring(db, { ...item, day: Number(item.date.slice(8, 10)), lastMonth: monthOf(item.date) });
    set({ recurring: await repo.recurring(db) });
    // A record dated in an earlier month repeats from the month after it, up to today.
    await get().runRecurring();
  },

  async deleteRecurring(id) {
    const db = need(get().db);
    await repo.deleteRecurring(db, id);
    set({ recurring: await repo.recurring(db) });
  },

  async runRecurring() {
    const { db, pro } = get();
    if (!db || !pro) return;
    if (!recurringRun) {
      recurringRun = (async () => {
        try {
          const added = await repo.generateRecurring(db, today());
          if (added) await get().reload();
        } finally {
          recurringRun = null;
        }
      })();
    }
    await recurringRun;
  },

  async restoreBackup(data) {
    const db = need(get().db);
    await recurringRun;
    await repo.replaceAll(db, data);
    const prefs = await repo.prefs(db);
    set({
      lang: isLang(prefs.lang) ? prefs.lang : get().lang,
      currency: isCurrency(prefs.currency) ? prefs.currency : get().currency,
    });
    await get().reload();
    await get().runRecurring();
  },
}));

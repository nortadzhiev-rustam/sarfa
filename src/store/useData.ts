import { getLocales } from 'expo-localization';
import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import { repo, type NewRecord } from '@/db/repo';
import { PALETTE } from '@/db/seed';
import { DEFAULT_CURRENCY, isCurrency, type CurrencyCode } from '@/lib/currency';
import { monthOf, today } from '@/lib/format';
import { isLang, langFromLocales, type Lang } from '@/lib/lang';
import { guessCategory, overrideKey } from '@/lib/parse';
import type { Category, CategoryKind, Goal, MoneyRecord, Overrides } from '@/lib/types';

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
  updateCategory(id: string, patch: Partial<Pick<Category, 'name' | 'color' | 'keywords'>>): Promise<void>;
  deleteCategory(id: string): Promise<void>;

  setGoal(goal: Goal): Promise<void>;
  /** Switches the UI language at once and remembers it. */
  setLang(lang: Lang): Promise<void>;
  /** Switches the currency at once and remembers it. */
  setCurrency(currency: CurrencyCode): Promise<void>;
}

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

  async init(db) {
    set({ db });
    const prefs = await repo.prefs(db);
    set({
      lang: isLang(prefs.lang) ? prefs.lang : deviceLang(),
      currency: isCurrency(prefs.currency) ? prefs.currency : DEFAULT_CURRENCY,
    });
    await get().reload();
    set({ ready: true });
  },

  async setMonth(month) {
    set({ month });
    const db = need(get().db);
    set({ records: await repo.recordsForMonth(db, month) });
  },

  async reload() {
    const db = need(get().db);
    const [categories, records, overrides, goal, savedAllTime] = await Promise.all([
      repo.categories(db),
      repo.recordsForMonth(db, get().month),
      repo.overrides(db),
      repo.goal(db),
      repo.savedAllTime(db),
    ]);
    set({ categories, records, overrides, goal, savedAllTime });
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
    await repo.insertCategory(db, { id, kind, name, color, keywords: '', sort: maxSort + 1, isOther: false });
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
}));

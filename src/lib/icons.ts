/**
 * Category icons, in the order the picker shows them. The drawings are in
 * components/categoryGlyphs.ts; this list is what the database and backups may hold.
 */
export const CATEGORY_ICONS = [
  'tag', 'cart', 'bag', 'fork', 'cup', 'home', 'building', 'bolt', 'phone', 'car',
  'bus', 'plane', 'pill', 'heart', 'card', 'coins', 'wallet', 'briefcase', 'laptop', 'gift',
  'book', 'shirt', 'baby', 'paw', 'dumbbell', 'gamepad', 'ticket', 'music', 'wrench', 'dots',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** The neutral icon a category starts with when the user creates it. */
export const DEFAULT_ICON: CategoryIcon = 'tag';

/** Icons of the built-in categories (db/seed.ts), set by database version 5. */
export const BUILT_IN_ICONS: Record<string, CategoryIcon> = {
  e_rent: 'home',
  e_mort: 'building',
  e_inst: 'card',
  e_groc: 'cart',
  e_health: 'pill',
  e_bills: 'bolt',
  e_food: 'fork',
  e_trans: 'car',
  e_other: 'dots',
  i_salary: 'briefcase',
  i_free: 'laptop',
  i_side: 'coins',
  i_gift: 'gift',
  i_other: 'dots',
};

export const isCategoryIcon = (v: unknown): v is CategoryIcon =>
  typeof v === 'string' && (CATEGORY_ICONS as readonly string[]).includes(v);

/** What a category without a known icon shows: a built-in one its own, any other the neutral one. */
export const defaultIcon = (id: string): CategoryIcon =>
  Object.prototype.hasOwnProperty.call(BUILT_IN_ICONS, id) ? BUILT_IN_ICONS[id] : DEFAULT_ICON;

/** The stored icon when it is one this version draws, otherwise the default for that category. */
export const iconOrDefault = (icon: unknown, id: string): CategoryIcon => (isCategoryIcon(icon) ? icon : defaultIcon(id));

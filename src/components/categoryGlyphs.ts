import type { CategoryIcon } from '@/lib/icons';

/** One icon's strokes in a 24×24 box: a path and round shapes, all drawn by `Icon` with its stroke. */
export interface Glyph {
  d?: string;
  /** cx, cy, r */
  circles?: readonly (readonly [number, number, number])[];
}

/**
 * Category icons, in the style of the app's other icons (Icon.tsx): 24×24, stroke 2, round caps
 * and joins, no fill. "tag" is the app's own tag icon, so it isn't drawn here again.
 */
const GLYPHS: Record<Exclude<CategoryIcon, 'tag'>, Glyph> = {
  cart: { d: 'M3 4h2.2l2.1 10h10.4l2.1-7H5.8', circles: [[9, 18.5, 1.5], [16.5, 18.5, 1.5]] },
  bag: { d: 'M5.5 8h13l-1 12.5h-11zM9 8V6.5a3 3 0 0 1 6 0V8' },
  fork: { d: 'M7 3.5V8a2 2 0 0 0 4 0V3.5M9 3.5V21M17 21V3.5c-2 1-3 3.5-3 6.5V13h3' },
  cup: { d: 'M5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5V6M12.5 3.5V6' },
  home: { d: 'M4 10.5 12 4l8 6.5M6 9v11h12V9M10 20v-5.5h4V20' },
  building: { d: 'M5 20.5V4.5h10v16M15 9.5h4v11M3 20.5h18M8.5 8h3M8.5 11.5h3M8.5 15h3' },
  bolt: { d: 'M13 3 5 13.5h6.5L11 21l8-10.5h-6.5z' },
  phone: { d: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 17.5h2' },
  car: {
    d: 'M4.5 17v-4.5l2-5.3A1.5 1.5 0 0 1 7.9 6.2h8.2a1.5 1.5 0 0 1 1.4 1l2 5.3V17zM4.5 12.5h15M6.5 17v2.5H9V17M15 17v2.5h2.5V17M8 14.8h.01M16 14.8h.01',
  },
  bus: { d: 'M6.5 3.5h11A1.5 1.5 0 0 1 19 5v12.5H5V5a1.5 1.5 0 0 1 1.5-1.5zM5 11h14M7 17.5V20h2.5v-2.5M14.5 17.5V20H17v-2.5M8 14.5h.01M16 14.5h.01' },
  plane: { d: 'M12 3c.9 0 1.5.8 1.5 2v4.5l7 4v2l-7-2v4l2 1.5V21l-3.5-1-3.5 1v-2l2-1.5v-4l-7 2v-2l7-4V5c0-1.2.6-2 1.5-2z' },
  // A capsule at 45°, split in the middle
  pill: { d: 'M11.29 17.65 17.65 11.29A3.5 3.5 0 0 0 12.71 6.35L6.35 12.71A3.5 3.5 0 0 0 11.29 17.65zM9.53 9.53l4.94 4.94' },
  heart: { d: 'M12 19.5C7 16 4 12.8 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3c0 3.5-3 6.7-8 10.2z' },
  card: { d: 'M4 6h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 6zM2.5 10h19M6.5 14.5h3' },
  // A coin in front of another
  coins: { d: 'M15.43 8.57A6 6 0 1 1 8.57 15.43', circles: [[9.5, 9.5, 6]] },
  wallet: {
    d: 'M5.5 6.5h13A1.5 1.5 0 0 1 20 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V8a1.5 1.5 0 0 1 1.5-1.5zM20 11.5h-4.5a2 2 0 0 0 0 4H20M6.5 6.5l9-3 1 3',
  },
  briefcase: {
    d: 'M4.5 7.5h15A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V9a1.5 1.5 0 0 1 1.5-1.5zM9 7.5v-2A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18',
  },
  laptop: { d: 'M5.5 4.5h13A1.5 1.5 0 0 1 20 6v10H4V6a1.5 1.5 0 0 1 1.5-1.5zM4 16l-1.5 3.5h19L20 16' },
  gift: { d: 'M4 8.5h16V12H4zM5.5 12v8.5h13V12M12 8.5v12M12 8.5S11 4 8.5 4a2.25 2.25 0 0 0 0 4.5M12 8.5S13 4 15.5 4a2.25 2.25 0 0 1 0 4.5' },
  book: { d: 'M12 6.5C10.5 5 8 4.5 3.5 4.5v14c4.5 0 7 .5 8.5 2 1.5-1.5 4-2 8.5-2v-14c-4.5 0-7 .5-8.5 2zM12 6.5v14' },
  shirt: { d: 'M8.5 3.5 4 6l-1.5 4.5 3.5 1.2v8.8h12v-8.8l3.5-1.2L20 6l-4.5-2.5c-.5 1.5-2 2.5-3.5 2.5s-3-1-3.5-2.5z' },
  // A pram: hood, basket, handle and wheels
  baby: { d: 'M4 11h14a7 5 0 0 1-14 0zM11 11V4A7 7 0 0 0 4 11M18 11l1-4.5h2', circles: [[7.5, 19, 1.5], [15.5, 19, 1.5]] },
  paw: {
    d: 'M12 12.5c-2.5 0-5 3-5 5.5 0 1.5 1.2 2.5 2.6 2.5.9 0 1.5-.5 2.4-.5s1.5.5 2.4.5c1.4 0 2.6-1 2.6-2.5 0-2.5-2.5-5.5-5-5.5z',
    circles: [[5, 10.5, 1.5], [9, 6, 1.5], [15, 6, 1.5], [19, 10.5, 1.5]],
  },
  dumbbell: { d: 'M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10' },
  gamepad: {
    d: 'M7.5 7h9a4.5 4.5 0 0 1 4.4 5.4l-.9 4.5a2.3 2.3 0 0 1-4 1L14.5 16h-5L7 17.9a2.3 2.3 0 0 1-4-1l-.9-4.5A4.5 4.5 0 0 1 7.5 7zM7.5 10v3.5M5.75 11.75h3.5M15.5 11h.01M17.5 13h.01',
  },
  ticket: { d: 'M4 6.5h16V10a2 2 0 0 0 0 4v3.5H4V14a2 2 0 0 0 0-4zM14.5 8v1.5M14.5 11.25v1.5M14.5 14.5V16' },
  music: { d: 'M9 18V5.5l11-2V16M9 9.5l11-2', circles: [[6.5, 18, 2.5], [17.5, 16, 2.5]] },
  // An open-ended spanner, head top right
  wrench: {
    d: 'M20.05 6.43 17.09 9.38 14.62 6.91 17.57 3.95A5 5 0 0 0 10.95 10.57L5.07 16.45A1.75 1.75 0 0 0 7.55 18.93L13.43 13.05A5 5 0 0 0 20.05 6.43z',
  },
  dots: { circles: [[5.5, 12, 0.9], [12, 12, 0.9], [18.5, 12, 0.9]] },
};

/** The drawing for a category icon; undefined for "tag" and every other name `Icon` draws itself. */
export const categoryGlyph = (name: string): Glyph | undefined =>
  Object.prototype.hasOwnProperty.call(GLYPHS, name) ? GLYPHS[name as keyof typeof GLYPHS] : undefined;

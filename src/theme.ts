import { useColorScheme } from 'react-native';
import { inkOn } from '@/lib/color';

/** Brand colours carried over from the web page: deep green field, lime-white, coral. */
export const brand = {
  green: '#00463c',
  greenDark: '#00352d',
  lime: '#e6f5c8',
  coral: '#ff6f59',
  incomeOnGreen: '#bff0a8',
  expenseOnGreen: '#ffb3a6',
  savingOnGreen: '#a9d8ff',
};

const light = {
  bg: '#ffffff',
  card: '#f3f7f5',
  ink: '#10201d',
  muted: '#5b6d69',
  line: '#e1e9e6',
  accent: brand.green,
  onAccent: '#ffffff',
  /** Active tab, header buttons and links */
  tint: brand.green,
  income: '#2f8a3e',
  expense: '#c8442f',
  saving: '#1f6fb2',
  danger: '#d23f2a',
};

const dark: typeof light = {
  bg: '#0c1614',
  card: '#14221f',
  ink: '#e8f1ee',
  muted: '#93a8a3',
  line: '#24332f',
  // Dark enough for white text to pass WCAG AA (5.2:1); '#2d8f78' was 3.9:1.
  accent: '#247a66',
  onAccent: '#ffffff',
  tint: '#8fdc7e',
  income: '#8fdc7e',
  expense: '#ff9a88',
  saving: '#8cc8ff',
  danger: '#ff7a66',
};

export type Theme = typeof light & { dark: boolean };

/**
 * Both palettes, for native colours that switch on their own, such as `DynamicColorIOS` on a
 * Liquid Glass bar, which turns dark over dark content even in light mode.
 */
export const palette = { light, dark };

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? { ...dark, dark: true } : { ...light, dark: false };
}

/** Ink for an icon drawn on a category's colour: deep green on the light palette colours, white on dark ones. */
export const onColor = (bg: string) => inkOn(bg, brand.greenDark, '#ffffff');

export const font = {
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700' as const },
  body: { fontSize: 16 },
  small: { fontSize: 13 },
};

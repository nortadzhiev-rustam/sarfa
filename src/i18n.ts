import { getLocales } from 'expo-localization';
import { i18n, type I18n } from '@/lib/i18n';
import type { Lang } from '@/lib/lang';
import { useData } from '@/store/useData';

/**
 * UI strings and formatters for the language and currency picked in Настройки. Components
 * re-render when either changes, so a switch applies to the whole app at once.
 */
export function useI18n(): I18n {
  const lang = useData((s) => s.lang);
  const currency = useData((s) => s.currency);
  return i18n(lang, currency);
}

/** The device's region, so native pickers keep local conventions such as the first weekday. */
const region = getLocales()[0]?.regionCode;
const FALLBACK_REGION: Record<Lang, string> = { ru: 'RU', tg: 'TJ', uz: 'UZ', en: 'US' };

/** Locale for native date pickers: the app language in the device's region, e.g. "en_TJ". */
export const nativeLocale = (lang: Lang) => `${lang}_${region ?? FALLBACK_REGION[lang]}`;

import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { DynamicColorIOS, Platform } from 'react-native';
import { useI18n } from '@/i18n';
import { useTabBar } from '@/store/useTabBar';
import { palette, useTheme } from '@/theme';

const liquidGlass = isLiquidGlassAvailable();

/**
 * The selected-tab colour on iOS. It follows the bar's own light or dark look, so it stays light
 * green on the dark bar over the summary band; a plain hex would stay dark green there.
 */
const tintIOS = Platform.OS === 'ios' ? DynamicColorIOS({ light: palette.light.tint, dark: palette.dark.tint }) : undefined;

/**
 * System tab bar: Liquid Glass on iOS 26+ (it shrinks while scrolling down), UITabBar on older iOS,
 * Material 3 navigation bar on Android. Icons are SF Symbols on iOS and Material Symbols on Android.
 */
export default function TabLayout() {
  const t = useTheme();
  const { s } = useI18n();
  const pathname = usePathname();
  const overDark = useTabBar((s) => s.overDark);
  // iOS picks unselected colours itself so they stay legible on glass; Android needs ours for dark mode.
  const android = Platform.OS === 'android';
  // The glass keeps its light look over the deep-green band, leaving dark labels on dark green, so the
  // bar is set dark while the band is behind it. Elsewhere it follows the system appearance.
  const darkBar = liquidGlass && pathname === '/' && overDark;
  return (
    <NativeTabs
      tintColor={tintIOS ?? t.tint}
      iconColor={android ? { default: t.muted, selected: t.tint } : undefined}
      labelStyle={android ? { default: { color: t.muted }, selected: { color: t.tint } } : undefined}
      // Only without glass (iOS 18 and earlier, Android, web); on iOS 26+ it would tint the glass.
      backgroundColor={liquidGlass ? undefined : t.bg}
      indicatorColor={t.card}
      minimizeBehavior="onScrollDown"
      unstable_nativeProps={liquidGlass ? { colorScheme: darkBar ? 'dark' : 'inherit' } : undefined}
    >
      <NativeTabs.Trigger name="index" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.pie', selected: 'chart.pie.fill' }} md="donut_large" />
        <NativeTabs.Trigger.Label>{s.tabs.overview}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="records" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'list.bullet.rectangle', selected: 'list.bullet.rectangle.fill' }} md="list" />
        <NativeTabs.Trigger.Label>{s.tabs.records}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="categories" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'tag', selected: 'tag.fill' }} md="sell" />
        <NativeTabs.Trigger.Label>{s.tabs.categories}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

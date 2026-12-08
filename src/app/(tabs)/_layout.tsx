import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useTheme } from '@/theme';

/**
 * System tab bar: Liquid Glass on iOS 26+ (it shrinks while scrolling down), UITabBar on older iOS,
 * Material 3 navigation bar on Android. Icons are SF Symbols on iOS and Material Symbols on Android.
 */
export default function TabLayout() {
  const t = useTheme();
  // iOS picks unselected colours itself so they stay legible on glass; Android needs ours for dark mode.
  const android = Platform.OS === 'android';
  return (
    <NativeTabs
      tintColor={t.tint}
      iconColor={android ? { default: t.muted, selected: t.tint } : undefined}
      labelStyle={android ? { default: { color: t.muted }, selected: { color: t.tint } } : undefined}
      // Used by iOS 18 and earlier, Android and web; iOS 26 draws the glass bar itself.
      backgroundColor={t.bg}
      indicatorColor={t.card}
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="index" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.pie', selected: 'chart.pie.fill' }} md="donut_large" />
        <NativeTabs.Trigger.Label>Обзор</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="records" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'list.bullet.rectangle', selected: 'list.bullet.rectangle.fill' }} md="list" />
        <NativeTabs.Trigger.Label>Записи</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="categories" contentStyle={{ backgroundColor: t.bg }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'tag', selected: 'tag.fill' }} md="sell" />
        <NativeTabs.Trigger.Label>Категории</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

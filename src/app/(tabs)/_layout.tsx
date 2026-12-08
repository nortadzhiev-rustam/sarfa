import { Tabs } from 'expo-router';
import { Icon } from '@/components/Icon';
import { useTheme } from '@/theme';

export default function TabLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.dark ? '#8fdc7e' : t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Обзор', tabBarIcon: ({ color }) => <Icon name="chart" color={color} /> }}
      />
      <Tabs.Screen
        name="records"
        options={{ title: 'Записи', tabBarIcon: ({ color }) => <Icon name="list" color={color} /> }}
      />
      <Tabs.Screen
        name="categories"
        options={{ title: 'Категории', tabBarIcon: ({ color }) => <Icon name="tag" color={color} /> }}
      />
    </Tabs>
  );
}

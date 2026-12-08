import { router, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { HeaderButton } from '@/components/ui';
import { migrate } from '@/db/migrate';
import { useI18n } from '@/i18n';
import { useData } from '@/store/useData';
import { useTheme, type Theme } from '@/theme';

// Keep the brand splash (app.json) up until the first data load, then fade into the green summary band.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 250, fade: true });

/** Hands the opened database to the store and waits for the first load. */
function DataGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const ready = useData((s) => s.ready);
  const init = useData((s) => s.init);
  const t = useTheme();

  useEffect(() => {
    init(db);
  }, [db, init]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) {
    // The native splash still covers this; only web, which has no splash, shows the spinner.
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  return <>{children}</>;
}

/** Navigation theme in the app's palette, so native tab and header chrome matches the screens. */
function useNavigationTheme(t: Theme) {
  return useMemo(() => {
    const base = t.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: t.tint, background: t.bg, card: t.bg, text: t.ink, border: t.line },
    };
  }, [t.dark, t.tint, t.bg, t.ink, t.line]);
}

export default function RootLayout() {
  const t = useTheme();
  const { s } = useI18n();
  const navTheme = useNavigationTheme(t);
  // Modals get an explicit "Отмена": swiping a sheet down is not discoverable, and Android shows
  // the modal full screen. Settings apply as they're picked, so that one gets "Готово" instead.
  const modal = {
    presentation: 'modal' as const,
    headerLeft: () => <HeaderButton label={s.common.cancel} onPress={() => router.back()} />,
  };
  return (
    <ThemeProvider value={navTheme}>
      <SQLiteProvider databaseName="sarfa.db" onInit={migrate}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <DataGate>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: t.bg },
              headerTintColor: t.ink,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: t.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="add" options={{ ...modal, title: s.titles.add }} />
            <Stack.Screen name="import" options={{ ...modal, title: s.titles.note }} />
            <Stack.Screen name="goal" options={{ ...modal, title: s.titles.goal }} />
            <Stack.Screen
              name="settings"
              options={{
                presentation: 'modal',
                title: s.titles.settings,
                headerRight: () => <HeaderButton label={s.common.done} bold onPress={() => router.back()} />,
              }}
            />
          </Stack>
        </DataGate>
      </SQLiteProvider>
    </ThemeProvider>
  );
}

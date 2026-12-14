import { router, Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { LockGate } from '@/components/LockGate';
import { HeaderButton } from '@/components/ui';
import { migrate } from '@/db/migrate';
import { useI18n } from '@/i18n';
import { useData } from '@/store/useData';
import { usePro } from '@/store/usePro';
import { useTheme, type Theme } from '@/theme';

// Keep the brand splash (app.json) up until the first data load, then fade into the green summary band.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 250, fade: true });

const liquidGlass = isLiquidGlassAvailable();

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
    if (!ready) return;
    SplashScreen.hide();
    // Finishes purchases left open (Google refunds unacknowledged ones) and picks up Pro
    // bought on another phone.
    usePro.getState().connect();
    // A new day can bring repeating records due while the app waited in the background.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') useData.getState().runRecurring().catch(() => {});
    });
    return () => sub.remove();
  }, [ready]);

  if (!ready) {
    // The native splash still covers this; only web, which has no splash, shows the spinner.
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  return (
    <>
      {children}
      <LockGate />
    </>
  );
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
  // Sheets with nothing to save close with "Готово".
  const doneModal = {
    presentation: 'modal' as const,
    headerRight: () => <HeaderButton label={s.common.done} bold onPress={() => router.back()} />,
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
            <Stack.Screen name="settings" options={{ ...doneModal, title: s.titles.settings }} />
            <Stack.Screen name="pro" options={{ ...doneModal, title: '' }} />
            <Stack.Screen name="recurring" options={{ ...doneModal, title: s.recurring.title }} />
            {/* A category's month, from Обзор: a sheet that pulls up to full height. A clear
                background lets iOS 26 show the sheet's Liquid Glass. */}
            <Stack.Screen
              name="category"
              options={{
                presentation: 'formSheet',
                headerShown: false,
                sheetGrabberVisible: true,
                sheetAllowedDetents: [0.6, 1],
                contentStyle: { backgroundColor: liquidGlass ? 'transparent' : t.bg },
              }}
            />
          </Stack>
        </DataGate>
      </SQLiteProvider>
    </ThemeProvider>
  );
}

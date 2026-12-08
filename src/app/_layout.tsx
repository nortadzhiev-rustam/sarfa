import { router, Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { HeaderButton } from '@/components/ui';
import { migrate } from '@/db/migrate';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

/** Hands the opened database to the store and waits for the first load. */
function DataGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const ready = useData((s) => s.ready);
  const init = useData((s) => s.init);
  const t = useTheme();

  useEffect(() => {
    init(db);
  }, [db, init]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  return <>{children}</>;
}

/**
 * Modals get an explicit "Отмена": swiping a sheet down is not discoverable, and
 * Android shows the modal full screen.
 */
const modal = {
  presentation: 'modal' as const,
  headerLeft: () => <HeaderButton label="Отмена" onPress={() => router.back()} />,
};

export default function RootLayout() {
  const t = useTheme();
  return (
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
          <Stack.Screen name="add" options={{ ...modal, title: 'Новая запись' }} />
          <Stack.Screen name="import" options={{ ...modal, title: 'Вставить заметку' }} />
          <Stack.Screen name="goal" options={{ ...modal, title: 'Цель накоплений' }} />
        </Stack>
      </DataGate>
    </SQLiteProvider>
  );
}

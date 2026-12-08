import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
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
          <Stack.Screen name="add" options={{ presentation: 'modal', title: 'Новая запись' }} />
          <Stack.Screen name="import" options={{ presentation: 'modal', title: 'Вставить заметку' }} />
          <Stack.Screen name="goal" options={{ presentation: 'modal', title: 'Цель накоплений' }} />
        </Stack>
      </DataGate>
    </SQLiteProvider>
  );
}

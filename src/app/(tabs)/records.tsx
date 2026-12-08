import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '@/components/Fab';
import { Dot, EmptyState, MonthSwitcher, Segmented } from '@/components/ui';
import { dayLabel, money } from '@/lib/format';
import type { MoneyRecord, RecordKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

type Filter = 'all' | RecordKind;

const SIGN: Record<RecordKind, string> = { income: '+', expense: '−', saving: '→ ' };

const EMPTY_TITLE: Record<Filter, string> = {
  all: 'В этом месяце записей нет',
  expense: 'В этом месяце расходов нет',
  income: 'В этом месяце доходов нет',
  saving: 'В этом месяце накоплений нет',
};

export default function RecordsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const records = useData((s) => s.records);
  const categories = useData((s) => s.categories);
  const [filter, setFilter] = useState<Filter>('all');

  const sections = useMemo(() => {
    const list = filter === 'all' ? records : records.filter((r) => r.kind === filter);
    const byDay = new Map<string, MoneyRecord[]>();
    for (const r of list) byDay.set(r.date, [...(byDay.get(r.date) ?? []), r]);
    return [...byDay.entries()].map(([date, data]) => {
      // "Все" shows the day's net; a single type shows its plain sum with the same sign as its rows.
      const total =
        filter === 'all'
          ? data.reduce((s, r) => s + (r.kind === 'income' ? r.amount : -r.amount), 0)
          : data.reduce((s, r) => s + r.amount, 0);
      const sign = filter === 'all' ? (total > 0 ? '+' : '') : SIGN[filter];
      return { title: dayLabel(date), totalText: sign + money(total), data };
    });
  }, [records, filter]);

  const colorOf = (r: MoneyRecord) =>
    r.kind === 'saving' ? t.saving : (categories.find((c) => c.id === r.categoryId)?.color ?? t.muted);
  const catName = (r: MoneyRecord) =>
    r.kind === 'saving' ? 'Накопления' : (categories.find((c) => c.id === r.categoryId)?.name ?? 'Прочее');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.head}>
        <MonthSwitcher />
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Все' },
            { value: 'expense', label: 'Расходы' },
            { value: 'income', label: 'Доходы' },
            { value: 'saving', label: 'Накопления' },
          ]}
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(r) => String(r.id)}
        // iOS: scrolls clear of the glass tab bar, which floats over the screen.
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110 }}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <EmptyState
            icon="list"
            title={EMPTY_TITLE[filter]}
            text="Добавьте запись или вставьте заметку со списком трат."
            action={{
              label: 'Добавить',
              onPress: () => router.push(filter === 'all' ? '/add' : { pathname: '/add', params: { kind: filter } }),
            }}
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.dayHead}>
            <Text style={[styles.day, { color: t.ink }]}>{section.title}</Text>
            <Text style={{ color: t.muted, fontVariant: ['tabular-nums'] }}>{section.totalText}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const sign = SIGN[item.kind];
          const color = item.kind === 'income' ? t.income : item.kind === 'saving' ? t.saving : t.ink;
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/add', params: { id: String(item.id) } })}
              style={({ pressed }) => [styles.row, { borderColor: t.line, opacity: pressed ? 0.6 : 1 }]}
              accessibilityRole="button"
              accessibilityHint="Открыть запись"
            >
              <Dot color={colorOf(item)} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 16 }} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>{catName(item)}</Text>
              </View>
              <Text style={[styles.amt, { color }]}>
                {sign}
                {money(item.amount)}
              </Text>
            </Pressable>
          );
        }}
      />
      <Fab kind={filter === 'all' ? undefined : filter} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { padding: 16, gap: 12, alignItems: 'center' },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 18, paddingBottom: 6 },
  day: { fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  amt: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});

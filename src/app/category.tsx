import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/i18n';
import { recordsOfCategory, summarize } from '@/lib/summary';
import { useData } from '@/store/useData';
import { onColor, useTheme } from '@/theme';

/**
 * The sheet a category on Обзор opens: its total for the month on screen, its share of the
 * month's expenses or income, its budget (Pro) and its records, which open for editing.
 */
export default function CategorySheet() {
  const t = useTheme();
  const { s, money, fmt, monthLabel, dayLabel, categoryName } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const records = useData((st) => st.records);
  const categories = useData((st) => st.categories);
  const month = useData((st) => st.month);
  const pro = useData((st) => st.pro);
  const category = categories.find((c) => c.id === id);
  const list = useMemo(() => recordsOfCategory(records, categories, id), [records, categories, id]);
  const summary = useMemo(() => summarize(records, categories), [records, categories]);

  // The category was deleted while the sheet was open.
  useEffect(() => {
    if (!category) router.back();
  }, [category]);
  if (!category) return null;

  const income = category.kind === 'income';
  const total = list.reduce((sum, r) => sum + r.amount, 0);
  const kindTotal = income ? summary.income : summary.expense;
  const share = kindTotal > 0 ? total / kindTotal : 0;
  const pct = share > 0 && share < 0.01 ? '<1' : String(Math.round(share * 100));
  const budget = pro && !income && category.budget > 0 ? category.budget : 0;
  const over = budget > 0 && total > budget;

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.head}>
        <View style={[styles.swatch, { backgroundColor: category.color }]}>
          <Icon name={category.icon} size={22} color={onColor(category.color)} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: t.ink }]} numberOfLines={2} accessibilityRole="header">
            {categoryName(category)}
          </Text>
          <Text style={{ color: t.muted, fontSize: 15 }}>
            {monthLabel(month)} · {s.recordCount(list.length)}
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[styles.total, { color: income ? t.income : t.ink }]} numberOfLines={1} adjustsFontSizeToFit>
          {income && total > 0 ? '+' : ''}
          {money(total)}
        </Text>
        <Text style={{ color: t.muted, fontSize: 15 }}>{s.categorySheet.share[category.kind](pct)}</Text>
        <View style={[styles.bar, { backgroundColor: t.line }]}>
          <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: category.color }} />
        </View>
      </View>

      {budget > 0 && (
        <View style={[styles.card, styles.budget, { backgroundColor: t.card, borderColor: t.line }]}>
          <View style={styles.budgetTop}>
            <Text style={{ flex: 1, color: t.ink, fontSize: 16, fontWeight: '600' }}>{s.budgets.title}</Text>
            <Text style={{ color: t.ink, fontSize: 15, fontVariant: ['tabular-nums'] }}>
              {s.budgets.spent(fmt(total), money(budget))}
            </Text>
          </View>
          <View style={[styles.bar, { backgroundColor: t.line }]}>
            <View
              style={{
                width: `${Math.min(1, total / budget) * 100}%`,
                height: '100%',
                backgroundColor: over ? t.danger : category.color,
              }}
            />
          </View>
          <Text style={{ color: over ? t.danger : t.muted, fontSize: 13, fontWeight: over ? '600' : '400' }}>
            {over ? s.budgets.over(money(total - budget)) : s.budgets.left(money(budget - total))}
          </Text>
        </View>
      )}

      {list.length === 0 ? (
        <Text style={{ color: t.muted, fontSize: 15 }}>{s.categorySheet.empty}</Text>
      ) : (
        <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
          {list.map((r, i) => (
            <Pressable
              key={r.id}
              onPress={() => router.push({ pathname: '/add', params: { id: String(r.id) } })}
              style={({ pressed }) => [
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line },
                { opacity: pressed ? 0.6 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityHint={s.records.openHint}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 16 }} numberOfLines={1}>
                  {r.label}
                </Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>{dayLabel(r.date)}</Text>
              </View>
              <Text style={[styles.amount, { color: income ? t.income : t.ink }]}>
                {income ? '+' : ''}
                {money(r.amount)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 28, paddingBottom: 40, gap: 20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  swatch: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700' },
  total: { fontSize: 36, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  card: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  budget: { paddingVertical: 12, gap: 8 },
  budgetTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  amount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});

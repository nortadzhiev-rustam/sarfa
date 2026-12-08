import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Donut } from '@/components/Donut';
import { Fab } from '@/components/Fab';
import { Icon } from '@/components/Icon';
import { Button, Card, Dot, MonthSwitcher } from '@/components/ui';
import { fmt, money, plural } from '@/lib/format';
import { summarize } from '@/lib/summary';
import { useData } from '@/store/useData';
import { useTabBar } from '@/store/useTabBar';
import { brand, useTheme } from '@/theme';

/** Height of the floating tab bar's middle above the bottom edge of the screen. */
const TAB_BAR_MIDDLE = 60;

export default function SummaryScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const records = useData((s) => s.records);
  const categories = useData((s) => s.categories);
  const goal = useData((s) => s.goal);
  const savedAllTime = useData((s) => s.savedAllTime);
  const s = useMemo(() => summarize(records, categories), [records, categories]);

  const hasIncome = s.income > 0;
  const negative = hasIncome && s.balance < 0;
  const balanceNote = !hasIncome
    ? 'Добавьте доходы, чтобы увидеть остаток'
    : negative
      ? 'Расходы и накопления больше доходов'
      : `Потрачено ${Math.round((s.expense / s.income) * 100)}%, отложено ${Math.round((s.saving / s.income) * 100)}% дохода`;

  const goalPct = goal.amount > 0 ? Math.min(1, savedAllTime / goal.amount) : 0;
  const heroBg = t.dark ? brand.greenDark : brand.green;
  // On iOS the scroll view is inset by the safe area (status bar above, glass tab bar below);
  // elsewhere the band clears the status bar itself and NativeTabs keeps content above the tab bar.
  const heroTop = Platform.OS === 'ios' ? 8 : insets.top + 8;

  // Tells the tab layout whether the green band is behind the glass tab bar, so it can darken the bar.
  const { height } = useWindowDimensions();
  const setBarOverDark = useTabBar((st) => st.setOverDark);
  const bandBottom = useRef(0);
  const scrollY = useRef(0);
  const reportBar = () => setBarOverDark(bandBottom.current - scrollY.current > height - TAB_BAR_MIDDLE);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {/* Green behind the top half, so pulling the list down shows green, not a white gap. */}
      <View style={[styles.backdrop, { backgroundColor: heroBg }]} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        scrollEventThrottle={32}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
          reportBar();
        }}
      >
        {/* Green summary band */}
        <View
          style={[styles.hero, { paddingTop: heroTop, backgroundColor: heroBg }]}
          onLayout={(e) => {
            bandBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
            reportBar();
          }}
        >
          <MonthSwitcher color={brand.lime} />

          <Text style={styles.balLabel}>Остаток</Text>
          <Text
            style={[styles.balance, negative && { color: brand.coral }, !hasIncome && styles.balanceEmpty]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {hasIncome || records.length === 0 ? money(s.balance) : '—'}
          </Text>
          <Text style={styles.balNote}>{balanceNote}</Text>

          <View style={styles.totals}>
            <Total label="Доходы" value={s.income} color={brand.incomeOnGreen} />
            <Total label="Расходы" value={s.expense} color={brand.expenseOnGreen} />
            <Total label="Накопления" value={s.saving} color={brand.savingOnGreen} />
          </View>

          {s.expenseByCategory.length === 0 ? (
            <View style={styles.heroEmpty}>
              <Icon name="chart" size={28} color={brand.lime} />
              <Text style={styles.empty}>В этом месяце расходов пока нет</Text>
              <Text style={styles.emptyHint}>Нажмите «+», чтобы добавить первую запись</Text>
            </View>
          ) : (
            <View style={styles.donutWrap}>
              <Donut
                size={200}
                track="rgba(255,255,255,0.12)"
                slices={s.expenseByCategory.map((c) => ({ key: c.category.id, value: c.sum, color: c.category.color }))}
                center={fmt(s.expense)}
                caption="расходы, смн"
                centerColor="#fff"
                captionColor={brand.lime}
              />
            </View>
          )}

          {s.expenseByCategory.map((c, i) => (
            <View
              key={c.category.id}
              style={[styles.catRow, i === s.expenseByCategory.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={styles.catTop}>
                <Dot color={c.category.color} size={13} />
                <Text style={styles.catName} numberOfLines={1}>
                  {c.category.name} <Text style={styles.catCount}>· {c.count}</Text>
                </Text>
                <Text style={styles.catSum}>{money(c.sum)}</Text>
                <Text style={styles.catPct}>{c.share < 0.01 ? '<1' : Math.round(c.share * 100)}%</Text>
              </View>
              <View style={styles.bar}>
                <View style={{ width: `${c.share * 100}%`, height: '100%', backgroundColor: c.category.color }} />
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.body, { backgroundColor: t.bg }]}>
          <Button label="Вставить заметку" icon="paste" kind="ghost" onPress={() => router.push('/import')} />

          <Card>
            <Text style={[styles.h2, { color: t.ink }]}>Доходы</Text>
            {s.incomeByCategory.length === 0 ? (
              <Text style={{ color: t.muted, marginTop: 6 }}>Доходов за этот месяц нет</Text>
            ) : (
              s.incomeByCategory.map((c, i) => (
                <View
                  key={c.category.id}
                  style={[styles.incRow, { borderColor: t.line }, i === s.incomeByCategory.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 }]}
                >
                  <Dot color={c.category.color} />
                  <Text style={{ flex: 1, color: t.ink, fontSize: 16 }} numberOfLines={1}>
                    {c.category.name}
                  </Text>
                  <Text style={{ color: t.income, fontWeight: '600', fontSize: 16 }}>+{money(c.sum)}</Text>
                </View>
              ))
            )}
          </Card>

          <Pressable onPress={() => router.push('/goal')} accessibilityRole="button" accessibilityLabel="Изменить цель накоплений">
            <Card>
              <View style={styles.goalHead}>
                <Icon name="target" color={t.saving} />
                <Text style={[styles.h2, { color: t.ink, flex: 1 }]} numberOfLines={1}>
                  {goal.name || 'Цель накоплений'}
                </Text>
                <Icon name="right" size={20} color={t.muted} />
              </View>
              {goal.amount > 0 ? (
                <>
                  <View style={[styles.goalBar, { backgroundColor: t.line }]}>
                    <View style={{ width: `${goalPct * 100}%`, height: '100%', backgroundColor: t.saving, borderRadius: 6 }} />
                  </View>
                  <Text style={{ color: t.ink, fontSize: 16 }}>
                    {savedAllTime >= goal.amount
                      ? `Цель достигнута: ${money(savedAllTime)}`
                      : `${fmt(savedAllTime)} из ${money(goal.amount)} · осталось ${money(goal.amount - savedAllTime)}`}
                  </Text>
                  <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>Считаются все накопления, не только за этот месяц</Text>
                </>
              ) : (
                <Text style={{ color: t.muted, marginTop: 6 }}>
                  Отложено всего {money(savedAllTime)}. Нажмите, чтобы задать цель.
                </Text>
              )}
            </Card>
          </Pressable>

          <Text style={{ color: t.muted, textAlign: 'center', fontSize: 13 }}>
            {records.length} {plural(records.length, 'запись', 'записи', 'записей')} в этом месяце · данные хранятся на телефоне
          </Text>
        </View>
      </ScrollView>
      <Fab />
    </View>
  );
}

function Total({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.totLabel}>{label}</Text>
      <Text style={[styles.totValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {fmt(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%' },
  hero: { paddingHorizontal: 20, paddingBottom: 24, alignItems: 'stretch' },
  balLabel: { color: brand.lime, fontSize: 15, marginTop: 14 },
  balance: { color: '#fff', fontSize: 46, fontWeight: '700', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  balanceEmpty: { opacity: 0.4 },
  heroEmpty: { alignItems: 'center', gap: 6, paddingTop: 28, paddingBottom: 4 },
  emptyHint: { color: brand.lime, opacity: 0.7, fontSize: 14, textAlign: 'center' },
  balNote: { color: brand.lime, opacity: 0.8, fontSize: 14, marginTop: 2 },
  totals: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.25)',
  },
  totLabel: { color: brand.lime, fontSize: 13 },
  totValue: { fontSize: 21, fontWeight: '700', fontVariant: ['tabular-nums'] },
  donutWrap: { alignItems: 'center', marginVertical: 22 },
  empty: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center', marginTop: 4 },
  catRow: { paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.16)' },
  catTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catName: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '500' },
  catCount: { color: brand.lime, opacity: 0.75, fontSize: 13, fontWeight: '400' },
  catSum: { color: '#fff', fontWeight: '600', fontSize: 16, fontVariant: ['tabular-nums'] },
  catPct: { color: brand.lime, width: 40, textAlign: 'right', fontVariant: ['tabular-nums'] },
  bar: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginTop: 7, marginLeft: 23 },
  // paddingBottom keeps the last card clear of the floating "+".
  body: { flexGrow: 1, padding: 16, paddingBottom: 110, gap: 14 },
  h2: { fontSize: 19, fontWeight: '700' },
  incRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalBar: { height: 12, borderRadius: 6, overflow: 'hidden', marginTop: 14, marginBottom: 8 },
});

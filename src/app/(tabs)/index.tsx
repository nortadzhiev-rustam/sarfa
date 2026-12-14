import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Donut } from '@/components/Donut';
import { Fab } from '@/components/Fab';
import { Icon } from '@/components/Icon';
import { Button, Card, Dot, MonthSwitcher } from '@/components/ui';
import { useI18n } from '@/i18n';
import { budgetLines, summarize, type BudgetLine } from '@/lib/summary';
import { pickReceiptPhoto, SCAN_AVAILABLE } from '@/services/receipt';
import { useData } from '@/store/useData';
import { useTabBar } from '@/store/useTabBar';
import { brand, useTheme } from '@/theme';

/** Height of the floating tab bar's middle above the bottom edge of the screen. */
const TAB_BAR_MIDDLE = 60;

export default function SummaryScreen() {
  const t = useTheme();
  const { s: str, fmt, money, symbol, categoryName } = useI18n();
  const insets = useSafeAreaInsets();
  const records = useData((s) => s.records);
  const categories = useData((s) => s.categories);
  const goal = useData((s) => s.goal);
  const savedAllTime = useData((s) => s.savedAllTime);
  const pro = useData((st) => st.pro);
  const s = useMemo(() => summarize(records, categories), [records, categories]);
  const budgets = useMemo(
    () => (pro ? budgetLines(s.expenseByCategory, categories) : []),
    [pro, s.expenseByCategory, categories],
  );

  const openCategory = (id: string) => router.push({ pathname: '/category', params: { id } });

  /** Pro: photographs a receipt and opens the add form, which reads it. */
  async function scanReceipt() {
    if (!pro) {
      router.push('/pro');
      return;
    }
    const uri = await pickReceiptPhoto();
    if (uri) router.push({ pathname: '/add', params: { receipt: uri } });
  }

  const hasIncome = s.income > 0;
  const negative = hasIncome && s.balance < 0;
  const balanceNote = !hasIncome
    ? str.overview.addIncome
    : negative
      ? str.overview.overspent
      : str.overview.spentSaved(Math.round((s.expense / s.income) * 100), Math.round((s.saving / s.income) * 100));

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
  // Android draws the status bar over the band itself, so its icons go light while the band is
  // behind them (iOS already keeps them legible there). Leaving the tab unmounts the override.
  const focused = useIsFocused();
  const [bandUnderStatus, setBandUnderStatus] = useState(true);
  const reportBar = () => {
    setBarOverDark(bandBottom.current - scrollY.current > height - TAB_BAR_MIDDLE);
    const under = bandBottom.current === 0 || scrollY.current < bandBottom.current - insets.top;
    if (under !== bandUnderStatus) setBandUnderStatus(under);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {Platform.OS === 'android' && focused && bandUnderStatus && <StatusBar style="light" />}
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
          <View style={styles.topRow}>
            <View style={styles.topSide} />
            <View style={{ flex: 1 }}>
              <MonthSwitcher color={brand.lime} />
            </View>
            <View style={styles.topSide}>
              <Pressable
                onPress={() => router.push('/settings')}
                hitSlop={6}
                style={({ pressed }) => [styles.gear, { opacity: pressed ? 0.6 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel={str.titles.settings}
              >
                <Icon name="settings" size={22} color={brand.lime} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.balLabel}>{str.overview.balance}</Text>
          <Text
            style={[styles.balance, negative && { color: brand.coral }, !hasIncome && styles.balanceEmpty]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {hasIncome || records.length === 0 ? money(s.balance) : '—'}
          </Text>
          <Text style={styles.balNote}>{balanceNote}</Text>

          <View style={styles.totals}>
            <Total label={str.kinds.income} value={fmt(s.income)} color={brand.incomeOnGreen} />
            <Total label={str.kinds.expense} value={fmt(s.expense)} color={brand.expenseOnGreen} />
            <Total label={str.kinds.saving} value={fmt(s.saving)} color={brand.savingOnGreen} />
          </View>

          {s.expenseByCategory.length === 0 ? (
            <View style={styles.heroEmpty}>
              <Icon name="chart" size={28} color={brand.lime} />
              <Text style={styles.empty}>{str.overview.noExpenses}</Text>
              <Text style={styles.emptyHint}>{str.overview.addFirst}</Text>
            </View>
          ) : (
            <View style={styles.donutWrap}>
              <Donut
                size={200}
                track="rgba(255,255,255,0.12)"
                slices={s.expenseByCategory.map((c) => ({ key: c.category.id, value: c.sum, color: c.category.color, icon: c.category.icon }))}
                center={fmt(s.expense)}
                caption={str.overview.donutCaption(symbol)}
                centerColor="#fff"
                captionColor={brand.lime}
              />
            </View>
          )}

          {s.expenseByCategory.map((c, i) => (
            <Pressable
              key={c.category.id}
              onPress={() => openCategory(c.category.id)}
              style={({ pressed }) => [
                styles.catRow,
                i === s.expenseByCategory.length - 1 && { borderBottomWidth: 0 },
                { opacity: pressed ? 0.6 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityHint={str.categorySheet.openHint}
            >
              <View style={styles.catTop}>
                <Dot color={c.category.color} size={13} />
                <Text style={styles.catName} numberOfLines={1}>
                  {categoryName(c.category)} <Text style={styles.catCount}>· {c.count}</Text>
                </Text>
                <Text style={styles.catSum}>{money(c.sum)}</Text>
                <Text style={styles.catPct}>{c.share < 0.01 ? '<1' : Math.round(c.share * 100)}%</Text>
              </View>
              <View style={styles.bar}>
                <View style={{ width: `${c.share * 100}%`, height: '100%', backgroundColor: c.category.color }} />
              </View>
            </Pressable>
          ))}
        </View>

        <View style={[styles.body, { backgroundColor: t.bg }]}>
          <Button label={str.titles.note} icon="paste" kind="ghost" onPress={() => router.push('/import')} />
          {SCAN_AVAILABLE && <Button label={str.scan.button} icon="camera" kind="ghost" badge={!pro} onPress={scanReceipt} />}

          {budgets.length > 0 && (
            <Card>
              <Text style={[styles.h2, { color: t.ink }]}>{str.budgets.title}</Text>
              {budgets.map((b, i) => (
                <Budget key={b.category.id} line={b} first={i === 0} />
              ))}
            </Card>
          )}

          <Card>
            <Text style={[styles.h2, { color: t.ink }]}>{str.kinds.income}</Text>
            {s.incomeByCategory.length === 0 ? (
              <Text style={{ color: t.muted, marginTop: 6 }}>{str.overview.noIncome}</Text>
            ) : (
              s.incomeByCategory.map((c, i) => (
                <Pressable
                  key={c.category.id}
                  onPress={() => openCategory(c.category.id)}
                  style={({ pressed }) => [
                    styles.incRow,
                    { borderColor: t.line, opacity: pressed ? 0.6 : 1 },
                    i === s.incomeByCategory.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
                  ]}
                  accessibilityRole="button"
                  accessibilityHint={str.categorySheet.openHint}
                >
                  <Dot color={c.category.color} />
                  <Text style={{ flex: 1, color: t.ink, fontSize: 16 }} numberOfLines={1}>
                    {categoryName(c.category)}
                  </Text>
                  <Text style={{ color: t.income, fontWeight: '600', fontSize: 16 }}>+{money(c.sum)}</Text>
                </Pressable>
              ))
            )}
          </Card>

          <Pressable onPress={() => router.push('/goal')} accessibilityRole="button" accessibilityLabel={str.overview.editGoal}>
            <Card>
              <View style={styles.goalHead}>
                <Icon name="target" color={t.saving} />
                <Text style={[styles.h2, { color: t.ink, flex: 1 }]} numberOfLines={1}>
                  {goal.name || str.titles.goal}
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
                      ? str.overview.goalReached(money(savedAllTime))
                      : str.overview.goalProgress(fmt(savedAllTime), money(goal.amount), money(goal.amount - savedAllTime))}
                  </Text>
                  <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>{str.overview.goalAllTime}</Text>
                </>
              ) : (
                <Text style={{ color: t.muted, marginTop: 6 }}>{str.overview.goalUnset(money(savedAllTime))}</Text>
              )}
            </Card>
          </Pressable>

          <Text style={{ color: t.muted, textAlign: 'center', fontSize: 13 }}>
            {str.overview.footer(records.length)}
          </Text>
        </View>
      </ScrollView>
      <Fab />
    </View>
  );
}

/** One category's monthly limit: spent of budget, a bar that turns red when over, and what's left. */
function Budget({ line: b, first }: { line: BudgetLine; first: boolean }) {
  const t = useTheme();
  const { s, fmt, money, categoryName } = useI18n();
  const over = b.left < 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/category', params: { id: b.category.id } })}
      style={({ pressed }) => [
        styles.budRow,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line },
        { opacity: pressed ? 0.6 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityHint={s.categorySheet.openHint}
    >
      <View style={styles.budTop}>
        <Dot color={b.category.color} />
        <Text style={{ flex: 1, color: t.ink, fontSize: 16 }} numberOfLines={1}>
          {categoryName(b.category)}
        </Text>
        <Text style={{ color: t.ink, fontSize: 15, fontVariant: ['tabular-nums'] }}>{s.budgets.spent(fmt(b.spent), money(b.budget))}</Text>
      </View>
      <View style={[styles.budBar, { backgroundColor: t.line }]}>
        <View
          style={{ width: `${Math.min(1, b.ratio) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: over ? t.danger : b.category.color }}
        />
      </View>
      <Text style={{ color: over ? t.danger : t.muted, fontSize: 13, fontWeight: over ? '600' : '400' }}>
        {over ? s.budgets.over(money(-b.left)) : s.budgets.left(money(b.left))}
      </Text>
    </Pressable>
  );
}

function Total({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.totLabel}>{label}</Text>
      <Text style={[styles.totValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%' },
  hero: { paddingHorizontal: 20, paddingBottom: 24, alignItems: 'stretch' },
  // Month switcher centred, the settings gear on the right; the empty left side keeps it centred.
  topRow: { flexDirection: 'row', alignItems: 'center' },
  topSide: { width: 44, alignItems: 'flex-end' },
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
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
  // The donut brings its own room for the category icons around it.
  donutWrap: { alignItems: 'center', marginVertical: 6 },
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
  budRow: { paddingVertical: 10, gap: 6 },
  budTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  budBar: { height: 6, borderRadius: 3, overflow: 'hidden', marginLeft: 22 },
});

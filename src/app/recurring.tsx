import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Dot, EmptyState } from '@/components/ui';
import { useI18n } from '@/i18n';
import type { RecurringRule } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

/** Повторяющиеся записи (Pro): what Sarfa adds every month; tap one to stop it. */
export default function RecurringScreen() {
  const t = useTheme();
  const { s } = useI18n();
  const rules = useData((st) => st.recurring);

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={rules}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10, flexGrow: 1 }}
      ListHeaderComponent={
        rules.length ? <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>{s.recurring.help}</Text> : undefined
      }
      ListEmptyComponent={<EmptyState icon="repeat" title={s.recurring.empty} text={s.recurring.emptyText} />}
      ListFooterComponent={
        rules.length ? <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18 }}>{s.recurring.shortMonths}</Text> : undefined
      }
      renderItem={({ item }) => <Rule rule={item} />}
    />
  );
}

function Rule({ rule }: { rule: RecurringRule }) {
  const t = useTheme();
  const { s, money, categoryName } = useI18n();
  const categories = useData((st) => st.categories);
  const remove = useData((st) => st.deleteRecurring);
  const category =
    rule.kind === 'saving'
      ? null
      : (categories.find((c) => c.id === rule.categoryId) ?? categories.find((c) => c.kind === rule.kind && c.isOther));
  const color = rule.kind === 'income' ? t.income : rule.kind === 'saving' ? t.saving : t.expense;
  const amount = (rule.kind === 'income' ? '+' : '') + money(rule.amount);
  const what = category ? categoryName(category) : s.kind.saving;

  function confirmStop() {
    Alert.alert(s.recurring.stopTitle, `${rule.label} — ${money(rule.amount)}\n${s.recurring.stopText}`, [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.recurring.stop, style: 'destructive', onPress: () => remove(rule.id) },
    ]);
  }

  return (
    <Pressable
      onPress={confirmStop}
      style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderColor: t.line, opacity: pressed ? 0.7 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={`${rule.label}, ${amount}, ${what}, ${s.recurring.every(rule.day)}`}
      accessibilityHint={s.recurring.stopTitle}
    >
      {category ? <Dot color={category.color} /> : <Icon name="repeat" size={16} color={t.saving} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.label, { color: t.ink }]} numberOfLines={1}>
          {rule.label}
        </Text>
        <Text style={{ color: t.muted, fontSize: 13 }} numberOfLines={1}>
          {what} · {s.recurring.every(rule.day)}
        </Text>
      </View>
      <Text style={[styles.amount, { color }]}>{amount}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, minHeight: 60 },
  label: { fontSize: 16, fontWeight: '500' },
  amount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});

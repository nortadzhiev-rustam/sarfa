import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Button } from '@/components/ui';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/format';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function GoalScreen() {
  const t = useTheme();
  const { s, money, amountInput, symbol } = useI18n();
  const goal = useData((st) => st.goal);
  const saved = useData((st) => st.savedAllTime);
  const setGoal = useData((st) => st.setGoal);
  const [name, setName] = useState(goal.name);
  const [amountText, setAmountText] = useState(goal.amount ? amountInput(goal.amount) : '');
  const amount = amountText.trim() ? parseAmount(amountText) : 0;
  const valid = Number.isFinite(amount) && amount >= 0;

  async function save() {
    if (!valid) return;
    await setGoal({ name: name.trim(), amount });
    router.back();
  }

  function confirmRemove() {
    Alert.alert(s.goal.removeTitle, s.goal.removeText, [
      { text: s.common.cancel, style: 'cancel' },
      {
        text: s.goal.remove,
        style: 'destructive',
        onPress: async () => {
          await setGoal({ name: '', amount: 0 });
          router.back();
        },
      },
    ]);
  }

  const input = [styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }];
  return (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" style={{ backgroundColor: t.bg }}>
      <Text style={{ color: t.muted, fontSize: 15 }}>{s.goal.savedSoFar(money(saved))}</Text>
      <Text style={[styles.label, { color: t.muted }]}>{s.goal.name}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={s.goal.namePlaceholder}
        placeholderTextColor={t.muted}
        style={input}
        accessibilityLabel={s.goal.name}
      />
      <Text style={[styles.label, { color: t.muted }]}>{s.goal.amount(symbol)}</Text>
      <TextInput
        value={amountText}
        onChangeText={setAmountText}
        placeholder="0"
        placeholderTextColor={t.muted}
        keyboardType="decimal-pad"
        style={input}
        accessibilityLabel={s.goal.amount(symbol)}
      />
      {!valid && <Text style={{ color: t.danger }}>{s.goal.invalid}</Text>}
      <Button label={s.common.save} icon="check" onPress={save} disabled={!valid} style={{ marginTop: 8 }} />
      {goal.amount > 0 && <Button label={s.goal.removeGoal} icon="trash" kind="danger" onPress={confirmRemove} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 8, paddingBottom: 40 },
  label: { fontSize: 14, marginTop: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 50, fontSize: 17 },
});

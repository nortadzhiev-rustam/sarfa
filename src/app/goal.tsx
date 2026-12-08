import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Button } from '@/components/ui';
import { fmt, money, parseAmount } from '@/lib/format';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function GoalScreen() {
  const t = useTheme();
  const goal = useData((s) => s.goal);
  const saved = useData((s) => s.savedAllTime);
  const setGoal = useData((s) => s.setGoal);
  const [name, setName] = useState(goal.name);
  const [amountText, setAmountText] = useState(goal.amount ? fmt(goal.amount).replace(/ /g, ' ') : '');
  const amount = amountText.trim() ? parseAmount(amountText) : 0;
  const valid = Number.isFinite(amount) && amount >= 0;

  async function save() {
    if (!valid) return;
    await setGoal({ name: name.trim(), amount });
    router.back();
  }

  function confirmRemove() {
    Alert.alert('Убрать цель?', 'Накопления останутся, пропадут только название и сумма цели.', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Убрать',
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
      <Text style={{ color: t.muted, fontSize: 15 }}>Сейчас отложено всего {money(saved)}.</Text>
      <Text style={[styles.label, { color: t.muted }]}>Цель</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Например, ноутбук" placeholderTextColor={t.muted} style={input} />
      <Text style={[styles.label, { color: t.muted }]}>Сумма цели, смн</Text>
      <TextInput
        value={amountText}
        onChangeText={setAmountText}
        placeholder="0"
        placeholderTextColor={t.muted}
        keyboardType="decimal-pad"
        style={input}
      />
      {!valid && <Text style={{ color: t.danger }}>Введите сумму числом</Text>}
      <Button label="Сохранить" icon="check" onPress={save} disabled={!valid} style={{ marginTop: 8 }} />
      {goal.amount > 0 && <Button label="Убрать цель" icon="trash" kind="danger" onPress={confirmRemove} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 8, paddingBottom: 40 },
  label: { fontSize: 14, marginTop: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 50, fontSize: 17 },
});

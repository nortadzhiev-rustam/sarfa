import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Dot, Segmented } from '@/components/ui';
import { addDays, dayLabel, money, plural, today } from '@/lib/format';
import { parseNote } from '@/lib/parse';
import type { RecordKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function ImportScreen() {
  const t = useTheme();
  const categories = useData((s) => s.categories);
  const guess = useData((s) => s.guess);
  const addRecords = useData((s) => s.addRecords);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<RecordKind>('expense');
  const [date, setDate] = useState(today());

  const parsed = useMemo(() => parseNote(text, kind), [text, kind]);
  const rows = parsed.items.map((i) => ({
    ...i,
    categoryId: i.kind === 'saving' ? null : guess(i.label, i.kind),
  }));
  const total = rows.reduce((s, r) => s + (r.kind === 'income' ? r.amount : -r.amount), 0);

  async function paste() {
    const s = await Clipboard.getStringAsync();
    if (s) setText(s);
  }

  async function save() {
    await addRecords(rows.map((r) => ({ kind: r.kind, amount: r.amount, label: r.label, categoryId: r.categoryId, date })));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  }

  const cat = (id: string | null) => categories.find((c) => c.id === id);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={{ color: t.muted, fontSize: 15 }}>
          Каждая строка — «сумма смн - описание». Строки «Доходы», «Накопления» или «Расходы» переключают тип для строк под ними.
        </Text>

        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: t.muted }]}>Тип строк без заголовка</Text>
          <Segmented
            options={[
              { value: 'expense', label: 'Расходы' },
              { value: 'income', label: 'Доходы' },
              { value: 'saving', label: 'Накопления' },
            ]}
            value={kind}
            onChange={setKind}
            colors={{ expense: t.expense, income: t.income, saving: t.saving }}
          />
        </View>

        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder={'150 смн - телефон фактура\n88 смн - маркет\n58 смн - такси'}
          placeholderTextColor={t.muted}
          style={[styles.area, { color: t.ink, borderColor: t.line, backgroundColor: t.card }]}
          textAlignVertical="top"
          accessibilityLabel="Текст заметки"
        />
        <Button label="Вставить из буфера" icon="paste" kind="ghost" onPress={paste} />

        <View style={[styles.dateRow, { borderColor: t.line, backgroundColor: t.card }]}>
          <Pressable onPress={() => setDate(addDays(date, -1))} style={styles.dateBtn} accessibilityLabel="На день раньше">
            <Icon name="left" color={t.ink} />
          </Pressable>
          <Text style={{ color: t.ink, fontSize: 16, flex: 1, textAlign: 'center' }}>
            Дата всех записей: <Text style={{ fontWeight: '700' }}>{dayLabel(date)}</Text>
          </Text>
          <Pressable
            onPress={() => date < today() && setDate(addDays(date, 1))}
            style={[styles.dateBtn, { opacity: date < today() ? 1 : 0.3 }]}
            accessibilityLabel="На день позже"
          >
            <Icon name="right" color={t.ink} />
          </Pressable>
        </View>

        {rows.length > 0 && (
          <View>
            <Text style={[styles.h, { color: t.ink }]}>
              {rows.length} {plural(rows.length, 'запись', 'записи', 'записей')} · {total > 0 ? '+' : ''}
              {money(total)}
            </Text>
            {rows.map((r, i) => {
              const c = cat(r.categoryId);
              return (
                <View key={i} style={[styles.row, { borderColor: t.line }]}>
                  <Dot color={r.kind === 'saving' ? t.saving : (c?.color ?? t.muted)} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.ink, fontSize: 16 }} numberOfLines={1}>
                      {r.label}
                    </Text>
                    <Text style={{ color: t.muted, fontSize: 13 }}>{r.kind === 'saving' ? 'Накопления' : c?.name}</Text>
                  </View>
                  <Text style={{ color: r.kind === 'income' ? t.income : r.kind === 'saving' ? t.saving : t.ink, fontWeight: '600' }}>
                    {money(r.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
        {parsed.skipped.length > 0 && (
          <Text style={{ color: t.danger, fontSize: 14 }}>Не распознано: {parsed.skipped.join(' · ')}</Text>
        )}

        <Button
          label={rows.length ? `Добавить ${rows.length} ${plural(rows.length, 'запись', 'записи', 'записей')}` : 'Добавить'}
          icon="check"
          onPress={save}
          disabled={!rows.length}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 40 },
  area: { borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 180, fontSize: 16, lineHeight: 24 },
  dateRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, minHeight: 50 },
  dateBtn: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  h: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  label: { fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});

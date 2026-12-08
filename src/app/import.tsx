import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DateField } from '@/components/DateField';
import { Button, Dot, Segmented } from '@/components/ui';
import { useI18n } from '@/i18n';
import { today } from '@/lib/format';
import { parseNote } from '@/lib/parse';
import type { RecordKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function ImportScreen() {
  const t = useTheme();
  const { s, currency, money, withSymbol, categoryName } = useI18n();
  const categories = useData((st) => st.categories);
  const guess = useData((st) => st.guess);
  const addRecords = useData((st) => st.addRecords);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<RecordKind>('expense');
  const [date, setDate] = useState(today());

  const parsed = useMemo(() => parseNote(text, kind, currency), [text, kind, currency]);
  const rows = parsed.items.map((i) => ({
    ...i,
    label: i.label || s.common.noDescription,
    categoryId: i.kind === 'saving' ? null : guess(i.label, i.kind),
  }));
  // "сумма смн - описание", "$amount - description"…
  const pattern = `${withSymbol(s.note.amountWord)} - ${s.note.descriptionWord}`;
  const placeholder = ['150', '88', '58'].map((n, i) => `${withSymbol(n)} - ${s.note.examples[i]}`).join('\n');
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
        <Text style={{ color: t.muted, fontSize: 15 }}>{s.note.hint(pattern)}</Text>

        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: t.muted }]}>{s.note.defaultKind}</Text>
          <Segmented
            options={[
              { value: 'expense', label: s.kinds.expense },
              { value: 'income', label: s.kinds.income },
              { value: 'saving', label: s.kinds.saving },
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
          // Notes are amounts and abbreviations ("смн"): autocorrect would rewrite them.
          autoCorrect={false}
          spellCheck={false}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          style={[styles.area, { color: t.ink, borderColor: t.line, backgroundColor: t.card }]}
          textAlignVertical="top"
          accessibilityLabel={s.note.noteText}
        />
        <Button label={s.note.paste} icon="paste" kind="ghost" onPress={paste} />

        <DateField value={date} onChange={setDate} prefix={s.note.dateAll} />

        {rows.length > 0 && (
          <View>
            <Text style={[styles.h, { color: t.ink }]}>
              {s.recordCount(rows.length)} · {total > 0 ? '+' : ''}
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
                    <Text style={{ color: t.muted, fontSize: 13 }}>
                      {r.kind === 'saving' ? s.kinds.saving : c ? categoryName(c) : ''}
                    </Text>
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
          <Text style={{ color: t.danger, fontSize: 14 }}>{s.note.notRecognized(parsed.skipped.join(' · '))}</Text>
        )}

        <Button
          label={rows.length ? s.note.addCount(rows.length) : s.common.add}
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

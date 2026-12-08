import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Dot, HeaderButton, Segmented } from '@/components/ui';
import { repo } from '@/db/repo';
import { addDays, dayLabel, fmt, parseAmount, today } from '@/lib/format';
import { parseLine } from '@/lib/parse';
import type { RecordKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

const KINDS: { value: RecordKind; label: string }[] = [
  { value: 'expense', label: 'Расход' },
  { value: 'income', label: 'Доход' },
  { value: 'saving', label: 'Накопление' },
];

export default function AddScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const db = useData((s) => s.db);
  const categories = useData((s) => s.categories);
  const guess = useData((s) => s.guess);
  const saveRecord = useData((s) => s.saveRecord);
  const deleteRecord = useData((s) => s.deleteRecord);

  const initialKind = KINDS.some((k) => k.value === params.kind) ? (params.kind as RecordKind) : 'expense';
  const [kind, setKind] = useState<RecordKind>(initialKind);
  const [amountText, setAmountText] = useState('');
  const [label, setLabel] = useState('');
  const [date, setDate] = useState(today());
  /** null = follow the automatic guess */
  const [manualCat, setManualCat] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(editId == null);
  const labelRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Load the record when editing.
  useEffect(() => {
    if (editId == null || !db) return;
    repo.record(db, editId).then((r) => {
      if (!r) {
        router.back();
        return;
      }
      setKind(r.kind);
      setAmountText(fmt(r.amount).replace(/ /g, ' '));
      setLabel(r.label);
      setDate(r.date);
      setManualCat(r.categoryId);
      setLoaded(true);
    });
  }, [editId, db]);

  const amount = parseAmount(amountText);
  const catKind = kind === 'saving' ? null : kind;
  const kindCats = useMemo(() => categories.filter((c) => c.kind === catKind), [categories, catKind]);
  const autoCat = catKind && label.trim() ? guess(label, catKind) : (kindCats.find((c) => c.isOther)?.id ?? null);
  const categoryId = catKind ? (manualCat && kindCats.some((c) => c.id === manualCat) ? manualCat : autoCat) : null;
  const valid = Number.isFinite(amount) && amount > 0;

  /** Typing "150 такси" in the description fills both fields. */
  function onLabelChange(text: string) {
    const p = !amountText && /^\d/.test(text) ? parseLine(text) : null;
    if (p && /\D/.test(text.trim())) {
      setAmountText(String(p.amount).replace('.', ','));
      setLabel(p.label);
    } else setLabel(text);
  }

  async function save() {
    if (!valid) return;
    const item = { kind, amount, label: label.trim() || 'без описания', categoryId, date };
    await saveRecord(editId, item, manualCat != null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  }

  function remove() {
    if (editId == null) return;
    Alert.alert('Удалить запись?', `${label} — ${amountText} смн`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteRecord(editId);
          router.back();
        },
      },
    ]);
  }

  if (!loaded) return null;

  const accent = kind === 'income' ? t.income : kind === 'saving' ? t.saving : t.expense;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: editId == null ? 'Новая запись' : 'Запись',
          // Reachable while the number pad covers the button at the bottom.
          headerRight: () => <HeaderButton label="Готово" bold disabled={!valid} onPress={save} />,
        }}
      />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Segmented
          options={KINDS}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setManualCat(null);
          }}
          colors={{ expense: t.expense, income: t.income, saving: t.saving }}
        />

        {/* Neutral line until there is an amount: a red line on an empty field reads as an error. */}
        <View style={[styles.amountBox, { borderColor: valid ? accent : t.line }]}>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            placeholder="0"
            placeholderTextColor={t.muted}
            keyboardType="decimal-pad"
            autoFocus={editId == null}
            returnKeyType="next"
            onSubmitEditing={() => labelRef.current?.focus()}
            style={[styles.amount, { color: t.ink }]}
            accessibilityLabel="Сумма"
          />
          <Text style={[styles.cur, { color: t.muted }]}>смн</Text>
        </View>

        <View>
          <Text style={[styles.label, { color: t.muted }]}>Описание</Text>
          <TextInput
            ref={labelRef}
            value={label}
            onChangeText={onLabelChange}
            placeholder={kind === 'income' ? 'Например, зарплата' : kind === 'saving' ? 'Например, на ноутбук' : 'Например, маркет'}
            placeholderTextColor={t.muted}
            returnKeyType="done"
            onSubmitEditing={save}
            style={[styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }]}
            accessibilityLabel="Описание"
          />
        </View>

        {catKind && (
          <View>
            <Text style={[styles.label, { color: t.muted }]}>
              Категория{manualCat == null ? ' · выбрана автоматически' : ''}
            </Text>
            <View style={styles.chips}>
              {kindCats.map((c) => {
                const on = c.id === categoryId;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setManualCat(c.id)}
                    style={[
                      styles.chip,
                      { borderColor: on ? c.color : t.line, backgroundColor: on ? c.color + '33' : 'transparent' },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                  >
                    <Dot color={c.color} size={10} />
                    <Text style={{ color: t.ink, fontWeight: on ? '700' : '400' }}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            {manualCat != null && label.trim() !== '' && (
              <Text style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>
                Выбор запомнится для «{label.trim()}».
              </Text>
            )}
          </View>
        )}

        <View>
          <Text style={[styles.label, { color: t.muted }]}>Дата</Text>
          <View style={[styles.dateRow, { borderColor: t.line, backgroundColor: t.card }]}>
            <Pressable onPress={() => setDate(addDays(date, -1))} style={styles.dateBtn} accessibilityLabel="На день раньше">
              <Icon name="left" color={t.ink} />
            </Pressable>
            <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'center' }}>{dayLabel(date)}</Text>
            <Pressable
              onPress={() => date < today() && setDate(addDays(date, 1))}
              style={[styles.dateBtn, { opacity: date < today() ? 1 : 0.3 }]}
              accessibilityLabel="На день позже"
            >
              <Icon name="right" color={t.ink} />
            </Pressable>
          </View>
          {date !== today() && (
            <Pressable onPress={() => setDate(today())} hitSlop={8}>
              <Text style={{ color: t.accent, marginTop: 8, fontWeight: '600' }}>Вернуть на сегодня</Text>
            </Pressable>
          )}
        </View>

        <Button label={editId == null ? 'Сохранить' : 'Сохранить изменения'} icon="check" onPress={save} disabled={!valid} />
        {editId != null && <Button label="Удалить запись" icon="trash" kind="danger" onPress={remove} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 18, paddingBottom: 40 },
  amountBox: { flexDirection: 'row', alignItems: 'baseline', borderBottomWidth: 2, paddingBottom: 4 },
  amount: { flex: 1, fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: 4 },
  cur: { fontSize: 20, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 50, fontSize: 17 },
  label: { fontSize: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, minHeight: 40 },
  dateRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, minHeight: 50 },
  dateBtn: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
});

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
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DateField } from '@/components/DateField';
import { Icon } from '@/components/Icon';
import { Button, Dot, HeaderButton, ProBadge, Segmented } from '@/components/ui';
import { repo } from '@/db/repo';
import { useI18n } from '@/i18n';
import { parseAmount, today } from '@/lib/format';
import { parseLine } from '@/lib/parse';
import type { RecordKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

const KINDS: RecordKind[] = ['expense', 'income', 'saving'];

export default function AddScreen() {
  const t = useTheme();
  const { s, currency, money, amountInput, symbol, symbolBefore, categoryName } = useI18n();
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const db = useData((st) => st.db);
  const categories = useData((st) => st.categories);
  const guess = useData((st) => st.guess);
  const saveRecord = useData((st) => st.saveRecord);
  const deleteRecord = useData((st) => st.deleteRecord);
  const pro = useData((st) => st.pro);
  const addRecurring = useData((st) => st.addRecurring);
  /** Repeat this new record every month (Pro) */
  const [repeat, setRepeat] = useState(false);

  const initialKind = KINDS.includes(params.kind as RecordKind) ? (params.kind as RecordKind) : 'expense';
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
      setAmountText(amountInput(r.amount));
      setLabel(r.label);
      setDate(r.date);
      setManualCat(r.categoryId);
      setLoaded(true);
    });
    // Loads once per record: switching language while editing keeps what has been typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, db]);

  const amount = parseAmount(amountText);
  const catKind = kind === 'saving' ? null : kind;
  const kindCats = useMemo(() => categories.filter((c) => c.kind === catKind), [categories, catKind]);
  const autoCat = catKind && label.trim() ? guess(label, catKind) : (kindCats.find((c) => c.isOther)?.id ?? null);
  const categoryId = catKind ? (manualCat && kindCats.some((c) => c.id === manualCat) ? manualCat : autoCat) : null;
  const valid = Number.isFinite(amount) && amount > 0;

  /**
   * Typing "150 такси" in the description fills both fields. It waits for a character that can't
   * belong to the number, so "12.50 кофе" isn't split at the "." into 12 and "50 кофе".
   */
  function onLabelChange(text: string) {
    const p = !amountText && /^\d/.test(text) ? parseLine(text, currency) : null;
    if (p && /[^\d\s.,]/.test(text)) {
      setAmountText(amountInput(p.amount));
      setLabel(p.label);
    } else setLabel(text);
  }

  async function save() {
    if (!valid) return;
    const item = { kind, amount, label: label.trim() || s.common.noDescription, categoryId, date };
    await saveRecord(editId, item, manualCat != null);
    if (editId == null && pro && repeat) await addRecurring(item);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  }

  function remove() {
    if (editId == null) return;
    Alert.alert(s.add.deleteTitle, `${label.trim() || s.common.noDescription} — ${valid ? money(amount) : amountText}`, [
      { text: s.common.cancel, style: 'cancel' },
      {
        text: s.common.delete,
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
          title: editId == null ? s.titles.add : s.titles.edit,
          // Reachable while the number pad covers the button at the bottom.
          headerRight: () => <HeaderButton label={s.common.done} bold disabled={!valid} onPress={save} />,
        }}
      />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Segmented
          options={KINDS.map((k) => ({ value: k, label: s.kind[k] }))}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setManualCat(null);
          }}
          colors={{ expense: t.expense, income: t.income, saving: t.saving }}
        />

        {/* Neutral line until there is an amount: a red line on an empty field reads as an error. */}
        <View style={[styles.amountBox, symbolBefore && styles.amountBoxPrefixed, { borderColor: valid ? accent : t.line }]}>
          {symbolBefore && <Text style={[styles.cur, styles.curBefore, { color: t.muted }]}>{symbol}</Text>}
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
            accessibilityLabel={s.add.amount}
          />
          {!symbolBefore && <Text style={[styles.cur, { color: t.muted }]}>{symbol}</Text>}
        </View>

        <View>
          <Text style={[styles.label, { color: t.muted }]}>{s.add.description}</Text>
          <TextInput
            ref={labelRef}
            value={label}
            onChangeText={onLabelChange}
            placeholder={s.add.placeholder[kind]}
            placeholderTextColor={t.muted}
            // Short labels like "бозор" or "такси" pick the category by keyword: autocorrect would
            // rewrite them, and Android's spell checker underlines anything outside its dictionary.
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="done"
            onSubmitEditing={save}
            style={[styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }]}
            accessibilityLabel={s.add.description}
          />
        </View>

        {catKind && (
          <View>
            <Text style={[styles.label, { color: t.muted }]}>
              {s.add.category}
              {manualCat == null ? s.add.autoPicked : ''}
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
                    <Text style={{ color: t.ink, fontWeight: on ? '700' : '400' }}>{categoryName(c)}</Text>
                  </Pressable>
                );
              })}
            </View>
            {manualCat != null && label.trim() !== '' && (
              <Text style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>
                {s.add.remembered(label.trim())}
              </Text>
            )}
          </View>
        )}

        <View>
          <Text style={[styles.label, { color: t.muted }]}>{s.add.date}</Text>
          <DateField value={date} onChange={setDate} />
          {date !== today() && (
            <Pressable onPress={() => setDate(today())} hitSlop={8}>
              <Text style={{ color: t.accent, marginTop: 8, fontWeight: '600' }}>{s.add.backToToday}</Text>
            </Pressable>
          )}
        </View>

        {editId == null &&
          (pro ? (
            <View style={[styles.repeat, { borderColor: t.line, backgroundColor: t.card }]}>
              <Icon name="repeat" size={20} color={t.muted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontSize: 16 }}>{s.recurring.toggle}</Text>
                {repeat && (
                  <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>
                    {s.recurring.toggleNote(Number(date.slice(8, 10)))}
                  </Text>
                )}
              </View>
              <Switch
                value={repeat}
                onValueChange={setRepeat}
                trackColor={{ true: t.accent }}
                accessibilityLabel={s.recurring.toggle}
              />
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/pro')}
              style={({ pressed }) => [styles.repeat, { borderColor: t.line, backgroundColor: t.card, opacity: pressed ? 0.7 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`${s.recurring.toggle}, ${s.pro.title}`}
            >
              <Icon name="repeat" size={20} color={t.muted} />
              <Text style={{ flex: 1, color: t.ink, fontSize: 16 }}>{s.recurring.toggle}</Text>
              <ProBadge />
            </Pressable>
          ))}

        <Button label={editId == null ? s.common.save : s.add.saveChanges} icon="check" onPress={save} disabled={!valid} />
        {editId != null && <Button label={s.add.deleteRecord} icon="trash" kind="danger" onPress={remove} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 18, paddingBottom: 40 },
  amountBox: { flexDirection: 'row', alignItems: 'baseline', borderBottomWidth: 2, paddingBottom: 4 },
  amount: { flex: 1, fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: 4 },
  cur: { fontSize: 20, fontWeight: '600' },
  // An empty TextInput reports no usable baseline, so with "$" first the row aligns to the bottom
  // instead, and the sign is lifted onto the number's baseline.
  amountBoxPrefixed: { alignItems: 'flex-end' },
  // "$" before the number, as English writes it
  curBefore: { marginRight: 4, marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 50, fontSize: 17 },
  label: { fontSize: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, minHeight: 40 },
  repeat: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 54, paddingVertical: 8 },
});

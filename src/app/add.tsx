import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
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
import { discardPhoto, pickReceiptPhoto, readReceipt, SCAN_AVAILABLE } from '@/services/receipt';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

const KINDS: RecordKind[] = ['expense', 'income', 'saving'];

export default function AddScreen() {
  const t = useTheme();
  const { s, currency, money, amountInput, symbol, symbolBefore, categoryName } = useI18n();
  /** `receipt`: a receipt photo Обзор took, read here into the form */
  const params = useLocalSearchParams<{ id?: string; kind?: string; receipt?: string }>();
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

  /** A receipt photo taken on Обзор, read as the form opens */
  const [firstPhoto] = useState(editId == null && params.receipt ? params.receipt : null);
  /** The receipt photo (Pro) being read or read; deleted when the form closes */
  const [photo, setPhoto] = useState(firstPhoto);
  const [reading, setReading] = useState(firstPhoto != null);
  /** What the receipt gave: the description it filled in, its category, and whether it had a total */
  const [scanned, setScanned] = useState<{ label: string; categoryId: string; amountFound: boolean } | null>(null);
  const photoRef = useRef(firstPhoto);
  /** The description as typed now, for a receipt that names no shop */
  const labelNow = useRef(label);
  useEffect(() => {
    labelNow.current = label;
  }, [label]);

  useEffect(() => () => {
    if (photoRef.current) discardPhoto(photoRef.current);
  }, []);

  /** Shows a new receipt photo and reads it. */
  function readPhoto(uri: string) {
    if (photoRef.current && photoRef.current !== uri) discardPhoto(photoRef.current);
    photoRef.current = uri;
    setPhoto(uri);
    setScanned(null);
    setReading(true);
    fill(uri);
  }

  /** Reads the receipt in the photo and fills the form with it: an expense, to check and save. */
  async function fill(uri: string) {
    try {
      const r = await readReceipt(uri);
      if (photoRef.current !== uri) return;
      const nextLabel = r.label || labelNow.current;
      setKind('expense');
      setManualCat(null);
      if (r.amount != null) setAmountText(amountInput(r.amount));
      setLabel(nextLabel);
      if (r.date) setDate(r.date);
      setScanned({ label: nextLabel, categoryId: r.categoryId, amountFound: r.amount != null });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      // Shown under the photo: the receipt couldn't be read.
    } finally {
      if (photoRef.current === uri) setReading(false);
    }
  }

  async function scan() {
    if (!pro) {
      router.push('/pro');
      return;
    }
    Keyboard.dismiss();
    const uri = await pickReceiptPhoto();
    if (uri) readPhoto(uri);
  }

  useEffect(() => {
    if (firstPhoto) fill(firstPhoto);
    // Once: the photo comes with the screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
  // The receipt's category holds while the description is the one it filled in.
  const scannedCat =
    scanned && catKind === 'expense' && label === scanned.label && kindCats.some((c) => c.id === scanned.categoryId)
      ? scanned.categoryId
      : null;
  const autoCat =
    scannedCat ?? (catKind && label.trim() ? guess(label, catKind) : (kindCats.find((c) => c.isOther)?.id ?? null));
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
    // A category read from a receipt is remembered for the shop, like one picked by hand.
    await saveRecord(editId, item, manualCat != null || (scannedCat != null && label.trim() !== ''));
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

        {editId == null &&
          SCAN_AVAILABLE &&
          (photo ? (
            <View style={[styles.repeat, { borderColor: t.line, backgroundColor: t.card }]}>
              <Image source={{ uri: photo }} style={[styles.thumb, { backgroundColor: t.line }]} accessibilityLabel={s.scan.photo} />
              <View style={{ flex: 1, gap: 6 }}>
                {reading ? (
                  <View style={styles.reading}>
                    <ActivityIndicator color={t.accent} />
                    <Text style={{ color: t.ink, fontSize: 15 }}>{s.scan.reading}</Text>
                  </View>
                ) : (
                  <Text style={{ color: scanned?.amountFound ? t.muted : t.danger, fontSize: 14, lineHeight: 19 }}>
                    {!scanned ? s.scan.failedText : scanned.amountFound ? s.scan.check : s.scan.noAmount}
                  </Text>
                )}
                {!reading && (
                  <Pressable onPress={scan} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
                    <Text style={{ color: t.accent, fontWeight: '600' }}>{s.scan.another}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ) : (
            kind === 'expense' && (
              <Pressable
                onPress={scan}
                style={({ pressed }) => [styles.repeat, { borderColor: t.line, backgroundColor: t.card, opacity: pressed ? 0.7 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel={pro ? s.scan.button : `${s.scan.button}, ${s.pro.title}`}
              >
                <Icon name="camera" size={20} color={t.muted} />
                <Text style={{ flex: 1, color: t.ink, fontSize: 16 }}>{s.scan.button}</Text>
                {!pro && <ProBadge />}
              </Pressable>
            )
          ))}

        {/* Neutral line until there is an amount: a red line on an empty field reads as an error. */}
        <View style={[styles.amountBox, symbolBefore && styles.amountBoxPrefixed, { borderColor: valid ? accent : t.line }]}>
          {symbolBefore && <Text style={[styles.cur, styles.curBefore, { color: t.muted }]}>{symbol}</Text>}
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            placeholder="0"
            placeholderTextColor={t.muted}
            keyboardType="decimal-pad"
            // Not over a receipt being read: the filled form should show, not the number pad.
            autoFocus={editId == null && !firstPhoto}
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
  thumb: { width: 44, height: 60, borderRadius: 6 },
  reading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

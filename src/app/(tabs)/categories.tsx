import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Button, ProBadge, Segmented } from '@/components/ui';
import { PALETTE } from '@/db/seed';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/format';
import { CATEGORY_ICONS } from '@/lib/icons';
import type { Category, CategoryKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { onColor, useTheme } from '@/theme';

export default function CategoriesScreen() {
  const t = useTheme();
  const { s, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<CategoryKind>('expense');
  const categories = useData((st) => st.categories);
  const addCategory = useData((st) => st.addCategory);
  const [openLook, setOpenLook] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  // Built-ins first, newest last, "Прочее" at the bottom.
  const list = categories.filter((c) => c.kind === kind).sort((a, b) => Number(a.isOther) - Number(b.isOther) || a.sort - b.sort);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        // iOS: scrolls clear of the glass tab bar, which floats over the screen.
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <Text style={[styles.title, { color: t.ink }]}>{s.tabs.categories}</Text>
            <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>{s.categories.help}</Text>
            <Segmented
              options={[
                { value: 'expense', label: s.kinds.expense },
                { value: 'income', label: s.kinds.income },
              ]}
              value={kind}
              onChange={setKind}
            />
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <CategoryRow
            // The name field is uncontrolled: remount it when the language changes the shown name.
            key={`${item.id}:${lang}`}
            category={item}
            lookOpen={openLook === item.id}
            onToggleLook={() => setOpenLook(openLook === item.id ? null : item.id)}
            autoFocus={focusId === item.id}
          />
        )}
        ListFooterComponent={
          <Button
            label={s.categories.add}
            icon="plus"
            kind="ghost"
            style={{ marginTop: 16, borderStyle: 'dashed' }}
            onPress={async () => setFocusId(await addCategory(kind, s.categories.newName))}
          />
        }
      />
    </View>
  );
}

function CategoryRow({
  category: c,
  lookOpen,
  onToggleLook,
  autoFocus,
}: {
  category: Category;
  /** The colour and icon choices are showing */
  lookOpen: boolean;
  onToggleLook: () => void;
  autoFocus: boolean;
}) {
  const t = useTheme();
  const { s, categoryName } = useI18n();
  const update = useData((st) => st.updateCategory);
  const remove = useData((st) => st.deleteCategory);
  const name = categoryName(c);
  const ink = onColor(c.color);

  function confirmDelete() {
    Alert.alert(s.categories.deleteTitle(name), s.categories.deleteText, [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.common.delete, style: 'destructive', onPress: () => remove(c.id) },
    ]);
  }

  // Fields sit on the page colour inside a tinted card, like a grouped form.
  const input: TextStyle[] = [styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.bg }];

  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <View style={styles.top}>
        <Pressable
          onPress={onToggleLook}
          style={({ pressed }) => [
            styles.swatchBtn,
            { borderColor: lookOpen ? t.ink : t.line, backgroundColor: t.bg, opacity: pressed ? 0.7 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={s.categories.lookButton(name)}
          accessibilityHint={s.categories.lookHint}
          accessibilityState={{ expanded: lookOpen }}
        >
          {/* The icon on its colour, as Обзор's donut shows it */}
          <View style={[styles.swatch, { backgroundColor: c.color }]}>
            <Icon name={c.icon} size={17} color={ink} />
          </View>
          <Icon name="down" size={14} color={t.muted} />
        </Pressable>
        {c.isOther ? (
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.ink, fontSize: 17, fontWeight: '600' }}>{name}</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>{s.categories.otherText}</Text>
          </View>
        ) : (
          <>
            <TextInput
              defaultValue={name}
              onChangeText={(text) => update(c.id, { name: text.trim() ? text : s.categories.untitled })}
              autoFocus={autoFocus}
              selectTextOnFocus={autoFocus}
              style={[input, { flex: 1, fontWeight: '600', fontSize: 17 }]}
              accessibilityLabel={s.categories.name}
            />
            <Pressable onPress={confirmDelete} style={styles.del} accessibilityRole="button" accessibilityLabel={s.categories.deleteButton(name)}>
              <Icon name="trash" size={22} color={t.muted} />
            </Pressable>
          </>
        )}
      </View>

      {!c.isOther && (
        <>
          <Text style={[styles.kwLabel, { color: t.muted }]}>{s.categories.keywords}</Text>
          <TextInput
            defaultValue={c.keywords}
            onChangeText={(keywords) => update(c.id, { keywords })}
            placeholder={s.categories.keywordsPlaceholder}
            placeholderTextColor={t.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[input, { fontSize: 15 }]}
            accessibilityLabel={s.categories.keywordsOf(name)}
          />
        </>
      )}

      {c.kind === 'expense' && <BudgetField category={c} name={name} input={input} />}

      {lookOpen && (
        <>
          <Text style={[styles.kwLabel, { color: t.muted }]}>{s.categories.colorLabel}</Text>
          <View style={styles.palette}>
            {PALETTE.map((p) => (
              <Pressable
                key={p}
                onPress={() => update(c.id, { color: p })}
                style={styles.palCell}
                accessibilityRole="radio"
                accessibilityState={{ selected: p === c.color }}
                accessibilityLabel={s.categories.color(p)}
              >
                <View style={[styles.pal, { backgroundColor: p, borderColor: p === c.color ? t.ink : 'transparent' }]}>
                  {p === c.color && <Icon name="check" size={16} color="#fff" />}
                </View>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.kwLabel, { color: t.muted }]}>{s.categories.iconLabel}</Text>
          <View style={styles.palette}>
            {CATEGORY_ICONS.map((icon) => {
              const on = icon === c.icon;
              return (
                <Pressable
                  key={icon}
                  onPress={() => update(c.id, { icon })}
                  style={({ pressed }) => [styles.palCell, { opacity: pressed ? 0.6 : 1 }]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={s.categories.icons[icon]}
                >
                  {/* The chosen one sits on the category's colour, as on Обзор */}
                  <View style={[styles.pal, on ? { backgroundColor: c.color, borderColor: t.ink } : { borderColor: 'transparent' }]}>
                    <Icon name={icon} size={20} color={on ? ink : t.ink} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

/** Monthly limit for an expense category (Pro). Empty means no limit. */
function BudgetField({ category: c, name, input }: { category: Category; name: string; input: TextStyle[] }) {
  const t = useTheme();
  const { s, symbol, amountInput } = useI18n();
  const pro = useData((st) => st.pro);
  const update = useData((st) => st.updateCategory);
  const label = s.budgets.label(symbol);

  if (!pro) {
    return (
      <Pressable
        onPress={() => router.push('/pro')}
        style={({ pressed }) => [styles.budgetLocked, { opacity: pressed ? 0.6 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${s.pro.title}`}
      >
        <Icon name="gauge" size={18} color={t.muted} />
        <Text style={{ flex: 1, color: t.muted, fontSize: 14 }}>{label}</Text>
        <ProBadge />
      </Pressable>
    );
  }
  return (
    <>
      <Text style={[styles.kwLabel, { color: t.muted }]}>{label}</Text>
      <TextInput
        defaultValue={c.budget > 0 ? amountInput(c.budget) : ''}
        onChangeText={(text) => {
          const budget = text.trim() ? parseAmount(text) : 0;
          // Half-typed amounts ("1 2") keep the last valid limit until they parse.
          if (Number.isFinite(budget) && budget >= 0) update(c.id, { budget });
        }}
        placeholder={s.budgets.placeholder}
        placeholderTextColor={t.muted}
        keyboardType="decimal-pad"
        style={[...input, { fontSize: 15 }]}
        accessibilityLabel={`${label}: ${name}`}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  budgetLocked: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, minHeight: 36 },
  card: { borderRadius: 16, borderWidth: 1, padding: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 44,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  swatch: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  kwLabel: { fontSize: 13, marginTop: 10, marginBottom: 6, marginLeft: 2 },
  del: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  // 8 columns: the 15 colours sit in two even rows instead of 7 + 7 + 1, the 30 icons in four.
  palette: { flexDirection: 'row', flexWrap: 'wrap' },
  palCell: { width: '12.5%', height: 44, alignItems: 'center', justifyContent: 'center' },
  pal: { width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});

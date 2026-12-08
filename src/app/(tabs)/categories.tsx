import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Button, Segmented } from '@/components/ui';
import { PALETTE } from '@/db/seed';
import { useI18n } from '@/i18n';
import type { Category, CategoryKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function CategoriesScreen() {
  const t = useTheme();
  const { s, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<CategoryKind>('expense');
  const categories = useData((st) => st.categories);
  const addCategory = useData((st) => st.addCategory);
  const [openColor, setOpenColor] = useState<string | null>(null);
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
            colorOpen={openColor === item.id}
            onToggleColor={() => setOpenColor(openColor === item.id ? null : item.id)}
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
  colorOpen,
  onToggleColor,
  autoFocus,
}: {
  category: Category;
  colorOpen: boolean;
  onToggleColor: () => void;
  autoFocus: boolean;
}) {
  const t = useTheme();
  const { s, categoryName } = useI18n();
  const update = useData((st) => st.updateCategory);
  const remove = useData((st) => st.deleteCategory);
  const name = categoryName(c);

  function confirmDelete() {
    Alert.alert(s.categories.deleteTitle(name), s.categories.deleteText, [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.common.delete, style: 'destructive', onPress: () => remove(c.id) },
    ]);
  }

  // Fields sit on the page colour inside a tinted card, like a grouped form.
  const input = [styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.bg }];

  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <View style={styles.top}>
        <Pressable
          onPress={onToggleColor}
          style={({ pressed }) => [
            styles.swatchBtn,
            { borderColor: colorOpen ? t.ink : t.line, backgroundColor: t.bg, opacity: pressed ? 0.7 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={s.categories.colorButton(name)}
          accessibilityHint={s.categories.colorHint}
          accessibilityState={{ expanded: colorOpen }}
        >
          <View style={[styles.swatch, { backgroundColor: c.color }]} />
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

      {colorOpen && (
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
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
  swatch: { width: 24, height: 24, borderRadius: 12 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  kwLabel: { fontSize: 13, marginTop: 10, marginBottom: 6, marginLeft: 2 },
  del: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  // 8 columns: the 15 colours sit in two even rows instead of 7 + 7 + 1.
  palette: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  palCell: { width: '12.5%', height: 44, alignItems: 'center', justifyContent: 'center' },
  pal: { width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});

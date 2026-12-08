import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Button, Segmented } from '@/components/ui';
import { PALETTE } from '@/db/seed';
import type { Category, CategoryKind } from '@/lib/types';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

export default function CategoriesScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<CategoryKind>('expense');
  const categories = useData((s) => s.categories);
  const addCategory = useData((s) => s.addCategory);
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
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <Text style={[styles.title, { color: t.ink }]}>Категории</Text>
            <Text style={{ color: t.muted, fontSize: 15 }}>
              Ключевые слова — через запятую, достаточно начала слова: «рассроч» найдёт «рассрочка». При совпадении
              нескольких побеждает самое длинное слово.
            </Text>
            <Segmented
              options={[
                { value: 'expense', label: 'Расходы' },
                { value: 'income', label: 'Доходы' },
              ]}
              value={kind}
              onChange={setKind}
            />
          </View>
        }
        renderItem={({ item }) => (
          <CategoryRow
            category={item}
            colorOpen={openColor === item.id}
            onToggleColor={() => setOpenColor(openColor === item.id ? null : item.id)}
            autoFocus={focusId === item.id}
          />
        )}
        ListFooterComponent={
          <Button
            label="Добавить категорию"
            icon="plus"
            kind="ghost"
            style={{ marginTop: 16, borderStyle: 'dashed' }}
            onPress={async () => setFocusId(await addCategory(kind))}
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
  const update = useData((s) => s.updateCategory);
  const remove = useData((s) => s.deleteCategory);

  function confirmDelete() {
    Alert.alert(`Удалить «${c.name}»?`, 'Записи этой категории перейдут в «Прочее».', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => remove(c.id) },
    ]);
  }

  const input = [styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }];

  return (
    <View style={[styles.row, { borderColor: t.line }]}>
      <View style={styles.top}>
        <Pressable
          onPress={onToggleColor}
          style={[styles.swatch, { backgroundColor: c.color, borderColor: t.line }]}
          accessibilityRole="button"
          accessibilityLabel={`Цвет категории ${c.name}`}
        />
        {c.isOther ? (
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.ink, fontSize: 17, fontWeight: '600' }}>Прочее</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>Всё, что не подошло под другие категории</Text>
          </View>
        ) : (
          <>
            <TextInput
              defaultValue={c.name}
              onChangeText={(name) => update(c.id, { name: name.trim() ? name : 'Без названия' })}
              autoFocus={autoFocus}
              selectTextOnFocus={autoFocus}
              style={[input, { flex: 1, fontWeight: '600' }]}
              accessibilityLabel="Название категории"
            />
            <Pressable onPress={confirmDelete} style={styles.del} accessibilityRole="button" accessibilityLabel={`Удалить ${c.name}`}>
              <Icon name="trash" size={22} color={t.muted} />
            </Pressable>
          </>
        )}
      </View>

      {!c.isOther && (
        <TextInput
          defaultValue={c.keywords}
          onChangeText={(keywords) => update(c.id, { keywords })}
          placeholder="ключевые, слова"
          placeholderTextColor={t.muted}
          autoCapitalize="none"
          style={[input, { marginTop: 8, fontSize: 15 }]}
          accessibilityLabel={`Ключевые слова: ${c.name}`}
        />
      )}

      {colorOpen && (
        <View style={styles.palette}>
          {PALETTE.map((p) => (
            <Pressable
              key={p}
              onPress={() => update(c.id, { color: p })}
              style={[styles.pal, { backgroundColor: p, borderColor: p === c.color ? t.ink : 'transparent' }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: p === c.color }}
              accessibilityLabel={`Цвет ${p}`}
            >
              {p === c.color && <Icon name="check" size={18} color="#fff" />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: { width: 44, height: 44, borderRadius: 12, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  del: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  pal: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});

import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { addMonths, monthLabel } from '@/lib/format';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

/** Segmented control: a row of options with one selected. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  colors,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  colors?: Partial<Record<T, string>>;
}) {
  const t = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        const bg = on ? (colors?.[o.value] ?? t.accent) : 'transparent';
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segItem, { backgroundColor: bg }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.segText, { color: on ? '#fff' : t.ink }]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.accent : 'transparent';
  const fg = kind === 'primary' ? t.onAccent : kind === 'danger' ? t.danger : t.ink;
  const border = kind === 'primary' ? t.accent : kind === 'danger' ? t.danger : t.line;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Floating "+" that opens the add form. */
export function Fab({ kind }: { kind?: string }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => router.push(kind ? { pathname: '/add', params: { kind } } : '/add')}
      accessibilityRole="button"
      accessibilityLabel="Добавить запись"
      style={({ pressed }) => [styles.fab, { backgroundColor: t.accent, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      <Icon name="plus" size={28} color="#fff" />
    </Pressable>
  );
}

export function MonthSwitcher({ color }: { color?: string }) {
  const t = useTheme();
  const month = useData((s) => s.month);
  const setMonth = useData((s) => s.setMonth);
  const c = color ?? t.ink;
  return (
    <View style={styles.month}>
      <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10} style={styles.monthBtn} accessibilityLabel="Предыдущий месяц">
        <Icon name="left" color={c} />
      </Pressable>
      <Text style={[styles.monthText, { color: c }]}>{monthLabel(month)}</Text>
      <Pressable onPress={() => setMonth(addMonths(month, 1))} hitSlop={10} style={styles.monthBtn} accessibilityLabel="Следующий месяц">
        <Icon name="right" color={c} />
      </Pressable>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>;
}

export function Dot({ color, size = 12 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color }} />;
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segText: { fontSize: 15, fontWeight: '600' },
  btn: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontSize: 16, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  month: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  monthBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontSize: 17, fontWeight: '600', minWidth: 130, textAlign: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
});

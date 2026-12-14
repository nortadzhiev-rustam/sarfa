import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useI18n } from '@/i18n';
import { addMonths } from '@/lib/format';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

/** Segmented control: native Liquid Glass picker on iOS 26+, drawn elsewhere (see Segmented.ios.tsx). */
export { Segmented } from './Segmented';

export function Button({
  label,
  onPress,
  icon,
  kind = 'primary',
  disabled,
  badge,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  /** Shows the "PRO" pill after the label, for a feature that needs Sarfa Pro */
  badge?: boolean;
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
      {badge && <ProBadge />}
    </Pressable>
  );
}

/** Text button for a stack header, such as "Отмена" or "Сохранить" on a modal. */
export function HeaderButton({
  label,
  onPress,
  bold,
  disabled,
}: {
  label: string;
  onPress: () => void;
  bold?: boolean;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({ opacity: disabled ? 0.4 : pressed ? 0.6 : 1, paddingHorizontal: 6 })}
    >
      <Text style={{ color: t.tint, fontSize: 17, fontWeight: bold ? '600' : '400' }}>{label}</Text>
    </Pressable>
  );
}

/** Centered icon, message and optional action for screens with nothing to show. */
export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
}) {
  const t = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: t.card, borderColor: t.line }]}>
        <Icon name={icon} size={28} color={t.muted} />
      </View>
      <Text style={[styles.emptyTitle, { color: t.ink }]}>{title}</Text>
      {text ? <Text style={[styles.emptyText, { color: t.muted }]}>{text}</Text> : null}
      {action && <Button label={action.label} icon="plus" onPress={action.onPress} style={{ marginTop: 8, alignSelf: 'center' }} />}
    </View>
  );
}

export function MonthSwitcher({ color }: { color?: string }) {
  const t = useTheme();
  const { s, monthLabel } = useI18n();
  const month = useData((st) => st.month);
  const setMonth = useData((st) => st.setMonth);
  const c = color ?? t.ink;
  return (
    <View style={styles.month}>
      <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10} style={styles.monthBtn} accessibilityLabel={s.month.previous}>
        <Icon name="left" color={c} />
      </Pressable>
      <Text style={[styles.monthText, { color: c }]}>{monthLabel(month)}</Text>
      <Pressable onPress={() => setMonth(addMonths(month, 1))} hitSlop={10} style={styles.monthBtn} accessibilityLabel={s.month.next}>
        <Icon name="right" color={c} />
      </Pressable>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>;
}

/** Small "PRO" pill on features that need Sarfa Pro. */
export function ProBadge() {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <View style={[styles.badge, { backgroundColor: t.dark ? t.tint : t.accent }]}>
      <Text style={[styles.badgeText, { color: t.dark ? t.bg : t.onAccent }]}>{s.pro.badge}</Text>
    </View>
  );
}

export function Dot({ color, size = 12 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color }} />;
}

const styles = StyleSheet.create({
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
  empty: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 48, gap: 6 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  emptyText: { fontSize: 15, textAlign: 'center', lineHeight: 21 },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  monthBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontSize: 17, fontWeight: '600', minWidth: 130, textAlign: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
});

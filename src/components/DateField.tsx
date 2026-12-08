import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { addDays, today } from '@/lib/format';
import { useTheme } from '@/theme';
import { DatePickerSheet } from './DatePickerSheet';
import { Icon } from './Icon';

/**
 * Date row for the add and paste forms: ‹ › step one day, tapping the label opens a calendar.
 * Never goes past today. `value` is a local YYYY-MM-DD key.
 */
export function DateField({
  value,
  onChange,
  prefix,
}: {
  value: string;
  onChange: (key: string) => void;
  /** Shown before the date, e.g. "Дата всех записей"; the date is then bold. */
  prefix?: string;
}) {
  const t = useTheme();
  const { s, dayLabel } = useI18n();
  const [open, setOpen] = useState(false);
  const label = dayLabel(value);
  const canGoLater = value < today();

  return (
    <View style={[styles.row, { borderColor: t.line, backgroundColor: t.card }]}>
      <Pressable onPress={() => onChange(addDays(value, -1))} style={styles.step} accessibilityLabel={s.dateField.earlier}>
        <Icon name="left" color={t.ink} />
      </Pressable>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={Platform.OS === 'web'}
        style={({ pressed }) => [styles.label, { opacity: pressed ? 0.55 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={`${prefix ?? s.dateField.date}: ${label}`}
        accessibilityHint={s.dateField.calendarHint}
      >
        {Platform.OS !== 'web' && <Icon name="calendar" size={18} color={t.muted} />}
        {prefix ? (
          <Text style={[styles.text, { color: t.ink }]}>
            {/* No-break spaces keep "28 ноября, сб" together when the row wraps. */}
            {prefix}: <Text style={{ fontWeight: '700' }}>{label.replace(/ /g, ' ')}</Text>
          </Text>
        ) : (
          <Text style={[styles.text, { color: t.ink, fontWeight: '600' }]}>{label}</Text>
        )}
      </Pressable>
      <Pressable
        onPress={() => canGoLater && onChange(addDays(value, 1))}
        style={[styles.step, { opacity: canGoLater ? 1 : 0.3 }]}
        accessibilityLabel={s.dateField.later}
        accessibilityState={{ disabled: !canGoLater }}
      >
        <Icon name="right" color={t.ink} />
      </Pressable>
      <DatePickerSheet visible={open} value={value} onChange={onChange} onClose={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, minHeight: 50 },
  step: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  label: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  text: { fontSize: 16, textAlign: 'center', flexShrink: 1 },
});

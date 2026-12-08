import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useI18n } from '@/i18n';
import { endOfDay, fromDateKey, notAfterToday, toDateKey, today } from '@/lib/format';
import { useTheme } from '@/theme';

export type DatePickerSheetProps = {
  /** Whether the picker is open. */
  visible: boolean;
  /** The selected day, as a local YYYY-MM-DD key. */
  value: string;
  /** Called with the picked day as a local YYYY-MM-DD key, never later than today. */
  onChange: (key: string) => void;
  onClose: () => void;
};

/**
 * Android: the Material 3 date dialog. It opens when it mounts, so it is only rendered while open.
 * Web gets nothing from @expo/ui here; the ‹ › arrows still work there.
 * iOS lives in DatePickerSheet.ios.tsx.
 */
export function DatePickerSheet({ visible, value, onChange, onClose }: DatePickerSheetProps) {
  const t = useTheme();
  const { s } = useI18n();
  if (!visible) return null;
  return (
    <DateTimePicker
      mode="date"
      presentation="dialog"
      value={fromDateKey(value)}
      maximumDate={endOfDay(today())}
      accentColor={t.accent}
      themeVariant={t.dark ? 'dark' : 'light'}
      positiveButton={{ label: s.common.done }}
      onValueChange={(_, picked) => {
        onClose();
        onChange(notAfterToday(toDateKey(picked)));
      }}
      onDismiss={onClose}
      style={{ position: 'absolute' }}
    />
  );
}

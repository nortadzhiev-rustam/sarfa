import { BottomSheet } from '@expo/ui';
import { Button, DatePicker, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, controlSize, datePickerStyle, environment, font, frame, tint } from '@expo/ui/swift-ui/modifiers';
import { endOfDay, fromDateKey, notAfterToday, toDateKey, today } from '@/lib/format';
import { useTheme } from '@/theme';
import type { DatePickerSheetProps } from './DatePickerSheet';

/**
 * iOS: the SwiftUI calendar in a native sheet. A tapped day applies at once; "Готово" or a swipe
 * down closes the sheet. Days after today are greyed out by the picker's range.
 */
export function DatePickerSheet({ visible, value, onChange, onClose }: DatePickerSheetProps) {
  const t = useTheme();
  return (
    <BottomSheet isPresented={visible} onDismiss={onClose} containerColor={t.bg} contentPadding={{ top: 24, left: 16, right: 16, bottom: 8 }}>
      <VStack spacing={12}>
        <DatePicker
          selection={fromDateKey(value)}
          range={{ end: endOfDay(today()) }}
          displayedComponents={['date']}
          onDateChange={(picked) => onChange(notAfterToday(toDateKey(picked)))}
          modifiers={[datePickerStyle('graphical'), tint(t.accent), environment('locale', 'ru_RU')]}
        />
        <Button onPress={onClose} modifiers={[buttonStyle('borderedProminent'), controlSize('large'), tint(t.accent)]}>
          <Text modifiers={[frame({ maxWidth: Infinity }), font({ weight: 'semibold' })]}>Готово</Text>
        </Button>
      </VStack>
    </BottomSheet>
  );
}

import { BottomSheet } from '@expo/ui';
import { Button, DatePicker, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, controlSize, datePickerStyle, environment, font, frame, tint } from '@expo/ui/swift-ui/modifiers';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { nativeLocale, useI18n } from '@/i18n';
import { endOfDay, fromDateKey, notAfterToday, toDateKey, today } from '@/lib/format';
import { useTheme } from '@/theme';
import type { DatePickerSheetProps } from './DatePickerSheet';

const liquidGlass = isLiquidGlassAvailable();

/**
 * iOS: the SwiftUI calendar in a native sheet. A tapped day applies at once; "Готово" or a swipe
 * down closes the sheet. Days after today are greyed out by the picker's range.
 *
 * On iOS 26+ the sheet keeps the system Liquid Glass background (a container colour would paint over
 * it) and "Готово" is a prominent glass button. Older iOS gets the page colour and a filled button.
 */
export function DatePickerSheet({ visible, value, onChange, onClose }: DatePickerSheetProps) {
  const t = useTheme();
  const { s, lang } = useI18n();
  return (
    <BottomSheet
      isPresented={visible}
      onDismiss={onClose}
      containerColor={liquidGlass ? undefined : t.bg}
      contentPadding={{ top: 24, left: 16, right: 16, bottom: 8 }}
    >
      <VStack spacing={12}>
        <DatePicker
          selection={fromDateKey(value)}
          range={{ end: endOfDay(today()) }}
          displayedComponents={['date']}
          onDateChange={(picked) => onChange(notAfterToday(toDateKey(picked)))}
          modifiers={[datePickerStyle('graphical'), tint(t.accent), environment('locale', nativeLocale(lang))]}
        />
        <Button
          onPress={onClose}
          modifiers={[buttonStyle(liquidGlass ? 'glassProminent' : 'borderedProminent'), controlSize('large'), tint(t.accent)]}
        >
          <Text modifiers={[frame({ maxWidth: Infinity }), font({ weight: 'semibold' })]}>{s.common.done}</Text>
        </Button>
      </VStack>
    </BottomSheet>
  );
}

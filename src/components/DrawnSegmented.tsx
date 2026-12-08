import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';

export type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** Colour of the selected segment per option, e.g. red for expenses; the accent otherwise. */
  colors?: Partial<Record<T, string>>;
};

/**
 * Segmented control drawn in React Native: a row of options with one selected, filled in the
 * accent or the option's own colour. Used where the native Liquid Glass picker is not available.
 */
export function DrawnSegmented<T extends string>({ options, value, onChange, colors }: SegmentedProps<T>) {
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
            <Text
              style={[styles.segText, { color: on ? '#fff' : t.ink }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segText: { fontSize: 15, fontWeight: '600' },
});

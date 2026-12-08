import { Host } from '@expo/ui';
import { Picker, Text } from '@expo/ui/swift-ui';
import { controlSize, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet } from 'react-native';
import { DrawnSegmented, type SegmentedProps } from './DrawnSegmented';

const liquidGlass = isLiquidGlassAvailable();

/**
 * iOS 26+: the native SwiftUI segmented picker, with its Liquid Glass selection. The system draws the
 * selected segment itself, so `colors` (red for expenses and so on) only applies to the drawn control
 * that older iOS keeps.
 */
export function Segmented<T extends string>(props: SegmentedProps<T>) {
  if (!liquidGlass) return <DrawnSegmented {...props} />;
  const { options, value, onChange } = props;
  return (
    <Host matchContents={{ vertical: true }} style={styles.host}>
      <Picker<T> selection={value} onSelectionChange={onChange} modifiers={[pickerStyle('segmented'), controlSize('large')]}>
        {options.map((o) => (
          <Text key={o.value} modifiers={[tag(o.value)]}>
            {o.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}

const styles = StyleSheet.create({
  // Full width, like the drawn control, even inside a centred header.
  host: { alignSelf: 'stretch' },
});

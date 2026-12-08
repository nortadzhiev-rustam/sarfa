import { Host } from '@expo/ui';
import { Button, Image } from '@expo/ui/swift-ui';
import { accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, environment, frame, tint } from '@expo/ui/swift-ui/modifiers';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';
import { useI18n } from '@/i18n';
import { brand } from '@/theme';
import { FabCircle, openAddForm, type FabProps } from './FabCircle';

const liquidGlass = isLiquidGlassAvailable();

/**
 * iOS: tab screens run under the tab bar, so the "+" sits in a native safe-area view, whose bottom
 * inset includes the tab bar, and stays just above it. On iOS 26+ it is a SwiftUI Liquid Glass button
 * tinted lime; older iOS keeps the drawn lime circle.
 */
export function Fab({ kind }: FabProps) {
  const { s } = useI18n();
  const onPress = () => openAddForm(kind);
  return (
    <SafeAreaView edges={{ bottom: true }} style={styles.area} pointerEvents="box-none">
      <View style={styles.slot} pointerEvents="box-none">
        {liquidGlass ? (
          <Host matchContents>
            <Button
              onPress={onPress}
              modifiers={[
                buttonStyle('glassProminent'),
                buttonBorderShape('circle'),
                controlSize('extraLarge'),
                tint(brand.lime),
                // Always the light glass, so the lime stays vivid in dark mode and while the tab bar
                // is dark over the summary band (the dark look washes it out to pale cream).
                environment('colorScheme', 'light'),
                accessibilityLabel(s.fab),
              ]}
            >
              <Image systemName="plus" size={24} color={brand.green} modifiers={[frame({ width: 32, height: 32 })]} />
            </Button>
          </Host>
        ) : (
          <FabCircle onPress={onPress} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'flex-end' },
  slot: { marginRight: 20, marginBottom: 16 },
});

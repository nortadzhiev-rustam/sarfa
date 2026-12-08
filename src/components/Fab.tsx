import { StyleSheet, View } from 'react-native';
import { FabCircle, openAddForm, type FabProps } from './FabCircle';

/**
 * Android and web: the lime "+" in the bottom-right corner. NativeTabs already keeps tab content
 * above the Android navigation bar, so a fixed offset is enough. iOS lives in Fab.ios.tsx.
 */
export function Fab({ kind }: FabProps) {
  return (
    <View style={styles.slot} pointerEvents="box-none">
      <FabCircle onPress={() => openAddForm(kind)} />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', right: 20, bottom: 20 },
});

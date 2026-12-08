import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useI18n } from '@/i18n';
import { brand } from '@/theme';
import { Icon } from './Icon';

export type FabProps = {
  /** Record type to preselect in the add form, e.g. the Записи filter. */
  kind?: string;
};

/** Opens the add form, preselecting `kind` when given. */
export function openAddForm(kind?: string) {
  router.push(kind ? { pathname: '/add', params: { kind } } : '/add');
}

/**
 * The "+" drawn in React Native: lime on deep green, like the brand, so it stays visible over the
 * green summary band as well as over plain screens. Used where Liquid Glass is not available.
 */
export function FabCircle({ onPress }: { onPress: () => void }) {
  const { s } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={s.fab}
      style={({ pressed }) => [styles.fab, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      <Icon name="plus" size={28} color={brand.green} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.lime,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,70,60,0.25)',
    shadowColor: '#00261f',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { authenticate, LOCK_AVAILABLE } from '@/services/lock';
import { useData } from '@/store/useData';
import { brand } from '@/theme';
import { Icon } from './Icon';

/**
 * Locks again after the app was away this long. Short trips (the share sheet, a file picker,
 * which on Android leaves the app) don't ask again.
 */
const GRACE_MS = 30_000;

/**
 * Covers the app with a lock screen (Pro) when it opens and when it comes back after
 * `GRACE_MS`, until Face ID, a fingerprint or the passcode unlocks it. A `Modal`, so it also
 * covers sheets that are open, such as Новая запись.
 */
export function LockGate() {
  const { s } = useI18n();
  const enabled = useData((st) => st.pro && st.lock) && LOCK_AVAILABLE;
  // Mounted once the data is loaded, so this already knows whether to start locked.
  const [locked, setLocked] = useState(enabled);
  // Turning the lock off (or losing Pro) lifts the cover at once.
  const visible = locked && enabled;
  const enabledRef = useRef(enabled);
  const visibleRef = useRef(visible);
  const asking = useRef(false);
  const leftAt = useRef<number | null>(null);
  useEffect(() => {
    enabledRef.current = enabled;
    visibleRef.current = visible;
  });

  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    try {
      if (await authenticate(s.lock.prompt)) setLocked(false);
    } finally {
      asking.current = false;
    }
  }, [s.lock.prompt]);

  useEffect(() => {
    // Only 'background' counts as leaving: the Face ID sheet itself makes the app 'inactive'.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt.current = Date.now();
      } else if (state === 'active') {
        const away = leftAt.current == null ? 0 : Date.now() - leftAt.current;
        leftAt.current = null;
        if (enabledRef.current && away >= GRACE_MS) setLocked(true);
        else if (visibleRef.current) unlock();
      }
    });
    return () => sub.remove();
  }, [unlock]);

  // Ask as soon as the cover appears.
  useEffect(() => {
    if (visible) unlock();
  }, [visible, unlock]);

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={styles.screen}>
        <View style={styles.badge}>
          <Icon name="lock" size={34} color={brand.green} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {s.lock.locked}
        </Text>
        <Pressable
          onPress={unlock}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={styles.buttonText}>{s.lock.unlock}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: brand.green, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 32 },
  badge: { width: 76, height: 76, borderRadius: 38, backgroundColor: brand.lime, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  button: { marginTop: 10, minHeight: 50, borderRadius: 14, paddingHorizontal: 28, backgroundColor: brand.lime, justifyContent: 'center' },
  buttonText: { color: brand.green, fontSize: 17, fontWeight: '700' },
});

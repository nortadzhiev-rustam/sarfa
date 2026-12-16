import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Button } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useData } from '@/store/useData';
import { STORE_AVAILABLE, usePro } from '@/store/usePro';
import { brand, useTheme } from '@/theme';

const FEATURES: { key: 'budgets' | 'scan' | 'backup' | 'recurring' | 'lock'; icon: IconName }[] = [
  { key: 'budgets', icon: 'gauge' },
  { key: 'scan', icon: 'receipt' },
  { key: 'recurring', icon: 'repeat' },
  { key: 'backup', icon: 'share' },
  { key: 'lock', icon: 'lock' },
];

/** Сарфа Pro: what it adds, the one-time purchase and "Restore purchase". */
export default function ProScreen() {
  const t = useTheme();
  const { s } = useI18n();
  const pro = useData((st) => st.pro);
  const setPro = useData((st) => st.setPro);
  const price = usePro((st) => st.price);
  const buying = usePro((st) => st.buying);
  const pending = usePro((st) => st.pending);
  const connect = usePro((st) => st.connect);
  const buy = usePro((st) => st.buy);
  const restore = usePro((st) => st.restore);
  /** The store answered (or failed to) since this screen opened */
  const [asked, setAsked] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Retries the store when opened, in case the app started offline.
  useEffect(() => {
    connect().finally(() => setAsked(true));
  }, [connect]);

  async function onRestore() {
    setRestoring(true);
    const result = await restore();
    setRestoring(false);
    if (result === 'restored') Alert.alert(s.pro.restored, s.pro.restoredText);
    else if (result === 'none') Alert.alert(s.pro.notFound, s.pro.notFoundText);
    else if (result === 'failed') Alert.alert(s.pro.error, s.pro.restoreFailed);
  }

  const note = !STORE_AVAILABLE
    ? s.pro.unavailable
    : pending
      ? s.pro.pending
      : !price
        ? asked
          ? s.pro.noPrice
          : s.pro.loadingPrice
        : null;

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.body}>
      <View style={styles.head}>
        <View style={[styles.mark, { backgroundColor: t.dark ? brand.greenDark : brand.green }]}>
          <Icon name="star" size={34} color={brand.lime} />
        </View>
        <Text style={[styles.title, { color: t.ink }]} accessibilityRole="header">
          {s.pro.title}
        </Text>
        <Text style={[styles.tagline, { color: t.muted }]}>{pro ? s.pro.thanks : s.pro.tagline}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
        {FEATURES.map(({ key, icon }, i) => (
          <View key={key} style={[styles.feature, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
            <View style={[styles.featureIcon, { backgroundColor: t.bg }]}>
              <Icon name={icon} size={22} color={t.tint} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.featureTitle, { color: t.ink }]}>{s.pro.features[key].title}</Text>
              <Text style={[styles.featureText, { color: t.muted }]}>{s.pro.features[key].text}</Text>
            </View>
            {pro && <Icon name="check" size={20} color={t.tint} />}
          </View>
        ))}
      </View>

      {!pro && (
        <View style={{ gap: 12 }}>
          <Button
            label={price ? s.pro.buy(price) : s.pro.buyNoPrice}
            icon="star"
            onPress={buy}
            // No price yet still lets Buy try: it asks the store again and says what went wrong.
            disabled={!STORE_AVAILABLE || buying}
          />
          {buying && <ActivityIndicator color={t.accent} />}
          {note && <Text style={[styles.note, { color: t.muted }]}>{note}</Text>}
          {STORE_AVAILABLE && (
            <Pressable onPress={onRestore} disabled={restoring} hitSlop={8} accessibilityRole="button" style={styles.restore}>
              <Text style={{ color: t.tint, fontSize: 16, fontWeight: '600', opacity: restoring ? 0.5 : 1 }}>
                {s.pro.restore}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      <Text style={[styles.note, { color: t.muted }]}>{s.pro.storeNote}</Text>

      {__DEV__ && (
        // Development builds only: try the Pro features without a store purchase.
        <Pressable onPress={() => setPro(!pro)} accessibilityRole="switch" accessibilityState={{ checked: pro }} style={styles.restore}>
          <Text style={{ color: t.muted, fontSize: 13 }}>
            {s.pro.devToggle}: {pro ? 'on' : 'off'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 48, gap: 20 },
  head: { alignItems: 'center', gap: 10, marginTop: 8 },
  mark: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  card: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  featureIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 16, fontWeight: '600' },
  featureText: { fontSize: 14, lineHeight: 19 },
  note: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  restore: { alignSelf: 'center', paddingVertical: 6 },
});

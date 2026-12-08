import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { CURRENCIES, currencySymbol } from '@/lib/currency';
import { LANG_NAMES, LANGS } from '@/lib/lang';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';
import { Icon } from './Icon';

/**
 * Android and web: language and currency as grouped radio rows in the app's card style.
 * A choice applies at once. iOS lives in SettingsForm.ios.tsx (a native SwiftUI form).
 */
export function SettingsForm() {
  const t = useTheme();
  const { s, lang, currency } = useI18n();
  const setLang = useData((st) => st.setLang);
  const setCurrency = useData((st) => st.setCurrency);
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.body}>
      <Group title={s.settings.language}>
        {LANGS.map((l, i) => (
          <Choice key={l} label={LANG_NAMES[l]} selected={l === lang} first={i === 0} onPress={() => setLang(l)} />
        ))}
      </Group>
      <Group title={s.settings.currency} footer={s.settings.currencyNote}>
        {CURRENCIES.map((c, i) => (
          <Choice
            key={c}
            label={s.settings.currencyNames[c]}
            detail={currencySymbol(c, lang)}
            selected={c === currency}
            first={i === 0}
            onPress={() => setCurrency(c)}
          />
        ))}
      </Group>
    </ScrollView>
  );
}

function Group({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View>
      <Text style={[styles.title, { color: t.muted }]} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="radiogroup">
        {children}
      </View>
      {footer ? <Text style={[styles.footer, { color: t.muted }]}>{footer}</Text> : null}
    </View>
  );
}

function Choice({
  label,
  detail,
  selected,
  first,
  onPress,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  first: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line },
        { opacity: pressed ? 0.6 : 1 },
      ]}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
    >
      <Text style={[styles.label, { color: t.ink }]} numberOfLines={1}>
        {label}
      </Text>
      {detail ? <Text style={[styles.detail, { color: t.muted }]}>{detail}</Text> : null}
      <View style={styles.check}>{selected && <Icon name="check" size={20} color={t.tint} />}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 24, paddingBottom: 40 },
  title: { fontSize: 13, fontWeight: '600', marginLeft: 4, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 16 },
  label: { flex: 1, fontSize: 17 },
  detail: { fontSize: 17 },
  check: { width: 22, alignItems: 'flex-end' },
  footer: { fontSize: 13, lineHeight: 18, marginTop: 8, marginHorizontal: 4 },
});

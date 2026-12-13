import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useProSettings } from '@/hooks/useProSettings';
import { useI18n } from '@/i18n';
import { CURRENCIES, currencySymbol } from '@/lib/currency';
import { LANG_NAMES, LANGS } from '@/lib/lang';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { ProBadge } from './ui';

/**
 * Android and web: Pro, the app lock and data rows, then language and currency as grouped radio
 * rows in the app's card style. A choice applies at once. iOS lives in SettingsForm.ios.tsx
 * (a native SwiftUI form).
 */
export function SettingsForm() {
  const t = useTheme();
  const { s, lang, currency } = useI18n();
  const setLang = useData((st) => st.setLang);
  const setCurrency = useData((st) => st.setCurrency);
  const p = useProSettings();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.body}>
      <Group>
        <Action icon="star" label={s.pro.title} detail={p.proDetail} onPress={p.openPro} first />
        <Action icon="repeat" label={s.recurring.title} locked={!p.pro} onPress={p.openRecurring} />
      </Group>
      {p.lockAvailable && (
        <Group title={s.lock.section} footer={s.lock.note}>
          {p.pro ? (
            <View style={styles.row}>
              <Icon name="lock" size={20} color={t.muted} />
              <Text style={[styles.label, { color: t.ink }]}>{s.lock.toggle}</Text>
              <Switch value={p.lock} onValueChange={(on) => void p.setLock(on)} trackColor={{ true: t.accent }} accessibilityLabel={s.lock.toggle} />
            </View>
          ) : (
            <Action icon="lock" label={s.lock.toggle} locked onPress={p.openPro} first />
          )}
        </Group>
      )}
      {p.filesAvailable && (
        <Group title={s.data.section} footer={s.data.note}>
          <Action icon="list" label={s.data.exportCsv} locked={!p.pro} onPress={p.exportCsv} first />
          <Action icon="share" label={s.data.backup} locked={!p.pro} onPress={p.saveBackup} />
          <Action icon="download" label={s.data.restore} onPress={p.restore} />
        </Group>
      )}
      <Group title={s.settings.language} radio>
        {LANGS.map((l, i) => (
          <Choice key={l} label={LANG_NAMES[l]} selected={l === lang} first={i === 0} onPress={() => setLang(l)} />
        ))}
      </Group>
      <Group title={s.settings.currency} footer={s.settings.currencyNote} radio>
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

function Group({
  title,
  footer,
  radio,
  children,
}: {
  title?: string;
  footer?: string;
  /** The rows are one choice, like the language */
  radio?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View>
      {title ? (
        <Text style={[styles.title, { color: t.muted }]} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View
        style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}
        accessibilityRole={radio ? 'radiogroup' : undefined}
      >
        {children}
      </View>
      {footer ? <Text style={[styles.footer, { color: t.muted }]}>{footer}</Text> : null}
    </View>
  );
}

/** A row that opens a screen or runs something; `locked` shows the Pro badge instead of the arrow. */
function Action({
  icon,
  label,
  detail,
  locked,
  first,
  onPress,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  locked?: boolean;
  first?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line },
        { opacity: pressed ? 0.6 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={[label, detail, locked ? s.pro.title : null].filter(Boolean).join(', ')}
    >
      <Icon name={icon} size={20} color={t.muted} />
      <Text style={[styles.label, { color: t.ink }]} numberOfLines={1}>
        {label}
      </Text>
      {detail ? <Text style={[styles.detail, { color: t.muted }]}>{detail}</Text> : null}
      {locked ? <ProBadge /> : <Icon name="right" size={18} color={t.muted} />}
    </Pressable>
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

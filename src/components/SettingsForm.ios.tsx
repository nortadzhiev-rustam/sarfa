import { Host } from '@expo/ui';
import { Button, Form, HStack, Image, Section, Spacer, Text, Toggle } from '@expo/ui/swift-ui';
import {
  accessibilityAddTraits,
  accessibilityHidden,
  background,
  clipShape,
  font,
  foregroundStyle,
  listRowBackground,
  opacity,
  padding,
  scrollContentBackground,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';
import { useProSettings } from '@/hooks/useProSettings';
import { useI18n } from '@/i18n';
import { CURRENCIES, currencySymbol } from '@/lib/currency';
import { LANG_NAMES, LANGS } from '@/lib/lang';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

/**
 * iOS: a native SwiftUI form like a Settings screen: Pro, the app lock and data rows, then one
 * row per language and currency with a checkmark on the chosen one. Rows use the app's card
 * colour on the page colour, like the app's other forms (an inline Picker would draw the system
 * grey rows instead). A choice applies at once.
 */
export function SettingsForm() {
  const t = useTheme();
  const { s, lang, currency } = useI18n();
  const setLang = useData((st) => st.setLang);
  const setCurrency = useData((st) => st.setCurrency);
  const p = useProSettings();
  // A refused Face ID leaves the lock off; a new key resets the native switch to match.
  const [lockKey, setLockKey] = useState(0);
  return (
    <Host style={{ flex: 1 }}>
      <Form modifiers={[scrollContentBackground('hidden'), background(t.bg)]}>
        <Section>
          <Row icon="star.fill" label={s.pro.title} detail={p.proDetail} onPress={p.openPro} />
          <Row icon="repeat" label={s.recurring.title} locked={!p.pro} onPress={p.openRecurring} />
        </Section>
        {p.lockAvailable && (
          <Section title={s.lock.section} footer={<Text>{s.lock.note}</Text>}>
            {p.pro ? (
              <Toggle
                key={lockKey}
                isOn={p.lock}
                label={s.lock.toggle}
                systemImage="lock.fill"
                onIsOnChange={async (on) => {
                  if ((await p.setLock(on)) !== on) setLockKey((k) => k + 1);
                }}
                modifiers={[listRowBackground(t.card), tint(t.accent), foregroundStyle(t.ink)]}
              />
            ) : (
              <Row icon="lock.fill" label={s.lock.toggle} locked onPress={p.openPro} />
            )}
          </Section>
        )}
        <Section title={s.data.section} footer={<Text>{s.data.note}</Text>}>
          <Row icon="tablecells" label={s.data.exportCsv} locked={!p.pro} onPress={p.exportCsv} />
          <Row icon="square.and.arrow.up" label={s.data.backup} locked={!p.pro} onPress={p.saveBackup} />
          <Row icon="arrow.down.doc" label={s.data.restore} onPress={p.restore} />
        </Section>
        <Section title={s.settings.language}>
          {LANGS.map((l) => (
            <Choice key={l} label={LANG_NAMES[l]} selected={l === lang} onPress={() => setLang(l)} />
          ))}
        </Section>
        <Section title={s.settings.currency} footer={<Text>{s.settings.currencyNote}</Text>}>
          {CURRENCIES.map((c) => (
            <Choice
              key={c}
              label={s.settings.currencyNames[c]}
              detail={currencySymbol(c, lang)}
              selected={c === currency}
              onPress={() => setCurrency(c)}
            />
          ))}
        </Section>
      </Form>
    </Host>
  );
}

/** A row that opens a screen or runs something; `locked` shows the Pro badge instead of the arrow. */
function Row({
  icon,
  label,
  detail,
  locked,
  onPress,
}: {
  icon: SFSymbol;
  label: string;
  detail?: string;
  locked?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <Button onPress={onPress} modifiers={[listRowBackground(t.card)]}>
      <HStack spacing={12}>
        <Image systemName={icon} size={17} color={t.tint} modifiers={[accessibilityHidden(true)]} />
        <Text modifiers={[foregroundStyle(t.ink)]}>{label}</Text>
        <Spacer />
        {detail ? <Text modifiers={[foregroundStyle(t.muted)]}>{detail}</Text> : null}
        {locked ? (
          <Text
            modifiers={[
              font({ size: 11, weight: 'heavy' }),
              foregroundStyle(t.dark ? t.bg : t.onAccent),
              padding({ horizontal: 6, vertical: 2 }),
              background(t.dark ? t.tint : t.accent),
              clipShape('roundedRectangle', 5),
            ]}
          >
            {s.pro.badge}
          </Text>
        ) : (
          <Image systemName="chevron.right" size={13} color={t.muted} modifiers={[accessibilityHidden(true)]} />
        )}
      </HStack>
    </Button>
  );
}

function Choice({
  label,
  detail,
  selected,
  onPress,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Button
      onPress={onPress}
      modifiers={[listRowBackground(t.card), ...(selected ? [accessibilityAddTraits(['isSelected'])] : [])]}
    >
      <HStack spacing={10}>
        <Text modifiers={[foregroundStyle(t.ink)]}>{label}</Text>
        <Spacer />
        {detail ? <Text modifiers={[foregroundStyle(t.muted)]}>{detail}</Text> : null}
        {/* Always laid out, so the symbols stay in one column; only the chosen row shows it. */}
        <Image
          systemName="checkmark"
          size={17}
          color={t.tint}
          modifiers={[opacity(selected ? 1 : 0), accessibilityHidden(true)]}
        />
      </HStack>
    </Button>
  );
}

import { Host } from '@expo/ui';
import { Button, Form, HStack, Image, Section, Spacer, Text } from '@expo/ui/swift-ui';
import {
  accessibilityAddTraits,
  accessibilityHidden,
  background,
  foregroundStyle,
  listRowBackground,
  opacity,
  scrollContentBackground,
} from '@expo/ui/swift-ui/modifiers';
import { useI18n } from '@/i18n';
import { CURRENCIES, currencySymbol } from '@/lib/currency';
import { LANG_NAMES, LANGS } from '@/lib/lang';
import { useData } from '@/store/useData';
import { useTheme } from '@/theme';

/**
 * iOS: a native SwiftUI form with one row per option and a checkmark on the chosen one, like a
 * Settings screen. Rows use the app's card colour on the page colour, like the app's other forms
 * (an inline Picker would draw the system grey rows instead). A choice applies at once.
 */
export function SettingsForm() {
  const t = useTheme();
  const { s, lang, currency } = useI18n();
  const setLang = useData((st) => st.setLang);
  const setCurrency = useData((st) => st.setCurrency);
  return (
    <Host style={{ flex: 1 }}>
      <Form modifiers={[scrollContentBackground('hidden'), background(t.bg)]}>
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

# Сарфа

Offline expense, income and savings tracker for iPhone and Android, grown out of the "Доходы и расходы" web page. Expo SDK 58, Expo Router, TypeScript.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. Everything the app uses (expo-sqlite, react-native-svg, expo-clipboard, expo-haptics, @expo/ui, expo-glass-effect, expo-splash-screen, expo-localization) is bundled in Expo Go, so no development build is needed yet. Expo Go shows its own loading screen, though: to see the app's splash, use a development or release build.

## iOS 26 Liquid Glass

- **Tab bar**: `NativeTabs` (system tab bar). On iOS 26+ it is the floating Liquid Glass bar and shrinks while scrolling down; older iOS gets the classic tab bar and Android a Material 3 navigation bar. Icons are SF Symbols on iOS and Material Symbols on Android. The glass keeps its light look over Обзор's deep-green band, so the screen reports when the band is behind the bar (`store/useTabBar.ts`) and the layout turns the bar dark there, keeping its labels light.
- **"+" button**: on iOS 26+ an `@expo/ui` SwiftUI button with the prominent glass style, tinted lime, kept just above the tab bar. Older iOS, Android and web draw the lime circle.
- **Date sheet**: the `@expo/ui` sheet keeps the system glass background on iOS 26+, and "Готово" is a prominent glass button.
- **Segmented controls** (type and filter switches): on iOS 26+ the native SwiftUI segmented picker with its glass selection. The system draws the selected segment, so the per-type colours (red expenses, green income, blue savings) only show on the drawn control that older iOS, Android and web keep.
- Tab screens run under the floating tab bar on iOS, so each tab's list uses `contentInsetAdjustmentBehavior="automatic"` to scroll clear of it.

The splash is the brand donut on deep green (`#00463c`, `#00352d` in dark mode). It stays up until the first data load and then fades into the summary band. Its source is `assets/splash-icon.svg`.

```bash
npm run typecheck   # tsc --noEmit
npm test            # parser, categoriser, summary, plural and money-format tests (node --test)
```

## What it does

- **Обзор**: month switcher, "Остаток" (income − expenses − savings), totals, expense donut by category, income by source, savings goal.
- **Записи**: the month's records grouped by day, filter by type; tap to edit or delete.
- **Категории**: add, rename, recolour and delete expense and income categories and edit their keywords. Deleting moves records to "Прочее".
- **+ (add)**: amount, description, auto-picked category (tap another to override; the choice is remembered for that description), date. Typing "150 такси" into the description fills both fields.
- **Вставить заметку**: paste a Notes list like `150 смн - телефон фактура`. Heading lines "Доходы", "Накопления" and "Расходы" (or the same words in Tajik, Uzbek or English) switch the type of the lines below them. "смн" is always understood, and so are the selected currency's sign and code (`$12.5 - coffee`, `150 ₽ такси`).
- **Настройки** (gear on Обзор): app language (Русский, Тоҷикӣ, Oʻzbekcha, English) and currency (TJS, RUB, USD, EUR, UZS). Both apply at once and are kept in `settings`. Changing the currency relabels amounts; nothing is converted. Until a language is picked, the app follows the device language, falling back to Russian.

## Languages and currencies

- UI strings live in `src/lib/strings/` (`ru.ts` is the reference; `tg.ts`, `uz.ts` and `en.ts` are typed against it, so a missing key fails `tsc`). Screens read them with `useI18n()` from `src/i18n.ts`, which also gives `money()`, `fmt()`, `dayLabel()` and `monthLabel()` bound to the current language and currency.
- Plurals follow CLDR (`pluralCategory` in `src/lib/lang.ts`): Russian one/few/many, the others one/other. Tajik and Uzbek keep the noun singular after a number ("5 сабт", "5 ta yozuv").
- Amounts: Russian, Tajik and Uzbek write "1 234,5 смн" / "1 234,5 $"; English writes "$1,234.50" and "1,234.50 TJS" (`src/lib/currency.ts`, `src/lib/format.ts`). Dates and month names come from a small CLDR table, so nothing depends on Hermes' Intl data.
- Built-in categories show in the app language until renamed; "Прочее" always does. Their keywords cover Russian, Tajik, English and Uzbek words (`db/seed.ts`); database version 2 appends the English and Uzbek ones to existing installs without touching keywords the user edited. Uzbek oʻ/gʻ match however the apostrophe is typed.
- The Tajik and Uzbek text was written without a native speaker and is worth a proofread.

## Layout

```
src/
  app/                 Expo Router screens
    _layout.tsx        SQLiteProvider + store bootstrap + stack (modals: add, import, goal, settings)
    (tabs)/            index (Обзор), records, categories
    add.tsx import.tsx goal.tsx settings.tsx
  db/                  migrate.ts (PRAGMA user_version migrations), repo.ts (queries), seed.ts
  store/useData.ts     Zustand store: current month, records, categories, overrides, goal, language, currency
  i18n.ts              useI18n(): strings and formatters for the current language and currency
  lib/                 parse.ts (note parser + categoriser), summary.ts, format.ts (no Intl dependency),
                       lang.ts (languages, plural rules), currency.ts, i18n.ts, strings/ (ru, tg, uz, en)
  components/          Donut (react-native-svg), Icon, ui (Segmented, Button, MonthSwitcher, Card),
                       Fab (.ios: glass button), DateField + DatePickerSheet (.ios: glass sheet),
                       Segmented (.ios: native glass picker; DrawnSegmented elsewhere),
                       SettingsForm (.ios: native SwiftUI form)
```

Data lives in `sarfa.db` on the device. Tables: `records`, `categories`, `overrides` (remembered manual category choices), `settings` (savings goal, language, currency).

## Categorising rules

1. A category you picked by hand for the same description wins.
2. Otherwise, the longest matching keyword wins; on a tie the newer category wins.
3. Nothing matched → "Прочее".

## Releasing to the App Store

EAS project `@rustamnortadzhiev/sarfa` (`eas.json`, `app.json` → `extra.eas.projectId`). The app ships for iPhone only and declares no non-exempt encryption.

```bash
npx eas-cli@latest build -p ios --profile production --auto-submit   # build in the cloud and upload to App Store Connect
npx eas-cli@latest metadata:push                                     # listing from store.config.json, after the first upload
```

The first build asks you to sign in with your Apple ID (and creates the App Store Connect app "Сарфа: расходы и доходы", primary language Russian). Build numbers increase on EAS automatically.

- **Listing**: `store.config.json` (Russian and English): name, subtitle, description, keywords, categories, age rating, privacy and support URLs. Screenshots are in `store/screenshots/{ru,en-US}` (6.9″, 1320×2868, no alpha). Check it with `npx eas-cli@latest metadata:lint`.
- **Privacy**: `PRIVACY.md` (linked as the privacy policy URL). In App Store Connect → App Privacy, choose "Data Not Collected".
- **Fill in App Store Connect yourself**: App Review contact (name, email, phone) and pricing/availability. Review note to paste: "Сарфа works fully offline: no account, no sign-in, no network. Tap + to add a record, or «Вставить заметку» / “Paste a note” on the overview to paste a list such as “150 - taxi”. The gear on the overview opens Settings (language and currency)."
- **Icon**: source `assets/icon.svg`; `assets/icon.png` (opaque) and `assets/icon-dark.png` (transparent) are the iOS light and dark icons.
- **Header and search-results artwork** (iOS 27 product page): `store/creative/{ru,en-US}/header.png` (3840×1646) and `search-results.png` (3840×2560), opaque PNG. Text and key art stay inside Apple's art safe area. Source `store/creative/creative.html`; regenerate with `store/creative/render.sh` (needs Google Chrome). `eas metadata` doesn't upload these, so add them in App Store Connect → the version's Product Page Information → Header and Search Results.

## Releasing to Google Play

Package `tj.sarfa.app`. Production builds are Android App Bundles; EAS keeps the upload keystore and raises `versionCode` on every build.

```bash
npx eas-cli@latest build -p android --profile production   # AAB in the cloud
npx eas-cli@latest submit -p android --latest                # after the first manual upload (see below)
```

- **First release is manual**: create the app in Play Console (default language Russian, free app), then upload the first `.aab` from the EAS build page yourself. Google only accepts API uploads for an app that already has one.
- **After that**, `eas submit` uploads to the **internal** track as a **draft** (`eas.json`); promote it in Play Console. It needs a Google service account key with Play Console access: add it with `npx eas-cli@latest credentials -p android` (stored on EAS, not in the repo).
- **Listing**: `store/google-play/{ru-RU,en-US}/` in fastlane's layout: `title.txt`, `short_description.txt`, `full_description.txt`, and `images/` with `icon.png` (512×512), `featureGraphic.png` (1024×500, rendered by `store/creative/render.sh`) and `phoneScreenshots/` (1280×2560, 2:1, no alpha, from the Android emulator).
- **Fill in Play Console yourself**: Data safety → no data collected or shared; Content rating questionnaire (no objectionable content); Target audience 18+ or 13+ (not designed for children); Ads → no; App access → all features available without an account; privacy policy URL: `https://github.com/nortadzhiev-rustam/sarfa/blob/master/PRIVACY.md`.

## Next steps worth considering

- Export/backup (CSV via expo-sharing, or a JSON backup file).
- Sync to a backend once you want the data on more than one device.
- App icon in the brand green (#00463c), using the splash donut; `assets/icon.png` is still the Expo template icon.

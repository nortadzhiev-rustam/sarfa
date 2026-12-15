# Сарфа

Offline expense, income and savings tracker for iPhone and Android, grown out of the "Доходы и расходы" web page. Expo SDK 58, Expo Router, TypeScript.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. Everything runs there except buying Pro and scanning receipts: `expo-iap` and the app's own receipt reader (`modules/receipt-reader`) aren't in Expo Go, so the Pro screen says purchases need the store version, the "Сканировать чек" buttons are hidden (and Face ID falls back to the passcode). To buy in the store sandbox, run a development build with `npm run ios` / `npm run android`. In any development build, a "Pro in the development build" switch at the bottom of the Pro screen turns the Pro features on without a purchase; release builds don't have it. Expo Go shows its own loading screen, though: to see the app's splash, use a development or release build.

## iOS 26 Liquid Glass

- **Tab bar**: `NativeTabs` (system tab bar). On iOS 26+ it is the floating Liquid Glass bar and shrinks while scrolling down; older iOS gets the classic tab bar and Android a Material 3 navigation bar. Icons are SF Symbols on iOS and Material Symbols on Android. The glass keeps its light look over Обзор's deep-green band, so the screen reports when the band is behind the bar (`store/useTabBar.ts`) and the layout turns the bar dark there, keeping its labels light.
- **"+" button**: on iOS 26+ an `@expo/ui` SwiftUI button with the prominent glass style, tinted lime, kept just above the tab bar. Older iOS, Android and web draw the lime circle.
- **Date sheet**: the `@expo/ui` sheet keeps the system glass background on iOS 26+, and "Готово" is a prominent glass button.
- **Segmented controls** (type and filter switches): on iOS 26+ the native SwiftUI segmented picker with its glass selection. The system draws the selected segment, so the per-type colours (red expenses, green income, blue savings) only show on the drawn control that older iOS, Android and web keep.
- Tab screens run under the floating tab bar on iOS, so each tab's list uses `contentInsetAdjustmentBehavior="automatic"` to scroll clear of it.

The splash is the brand donut on deep green (`#00463c`, `#00352d` in dark mode). It stays up until the first data load and then fades into the summary band. Its source is `assets/splash-icon.svg`.

```bash
npm run typecheck   # tsc --noEmit
npm test            # parser, categoriser, receipt reader, summary, plural, money-format, budget, repeating-record, CSV, backup and donut-icon tests (node --test)
```

## What it does

- **Обзор**: month switcher, "Остаток" (income − expenses − savings), totals, expense donut by category, income by source, savings goal. A short line runs from the middle of each slice to a small circle with the category's icon, both in its colour. Icons of neighbouring slices move apart so they don't overlap; slices under 2% get none, and when too many crowd together the smallest give way (`lib/donut.ts`).
- **Записи**: the month's records grouped by day, filter by type; tap to edit or delete.
- **Категории**: add, rename, recolour and delete expense and income categories, pick their icons and edit their keywords. The button left of the name shows the icon on its colour and opens the colour and icon choices. Built-in categories come with icons (a cart for "Продукты", a car for "Транспорт"…); new ones start with a neutral tag. Deleting moves records to "Прочее".
- **+ (add)**: amount, description, auto-picked category (tap another to override; the choice is remembered for that description), date. Typing "150 такси" into the description fills both fields.
- **Вставить заметку**: paste a Notes list like `150 смн - телефон фактура`. Heading lines "Доходы", "Накопления" and "Расходы" (or the same words in Tajik, Uzbek or English) switch the type of the lines below them. "смн" is always understood, and so are the selected currency's sign and code (`$12.5 - coffee`, `150 ₽ такси`).
- **Настройки** (gear on Обзор): app language (Русский, Тоҷикӣ, Oʻzbekcha, English) and currency (TJS, RUB, USD, EUR, UZS). Both apply at once and are kept in `settings`. Changing the currency relabels amounts; nothing is converted. Until a language is picked, the app follows the device language, falling back to Russian.

## Сарфа Pro

Everything above stays free. Pro is a one-time in-app purchase (product id `sarfa_pro`, no subscription) that adds:

- **Budgets**: a monthly limit per expense category (Категории). Обзор gets a "Бюджеты" card with spent of limit, what's left, and a red bar when over.
- **Repeating records**: "Повторять каждый месяц" on a new record. The record is added again on the same day every month (the last day in shorter months), including months the app wasn't opened. Listed and stopped in Настройки → Повторяющиеся записи.
- **Export and backup** (Настройки → Данные): all records as CSV (semicolons and decimal comma for ru/tg/uz Excel, commas for English, UTF-8 with BOM), and a JSON backup of everything, category icons included (copies made before icons restore with the default ones). "Восстановить из копии" is free, so a backup can always come back; it replaces all data after a confirmation. Pro and the lock aren't in backups: Pro comes back with "Restore purchase".
- **Receipt scanning**: "Сканировать чек" on Обзор, and at the top of a new expense. Photograph a receipt or pick a photo of one; the add form fills in the total, the shop's name as the description, the date printed on it and a category, to check and save. A category read from a receipt is remembered for that shop, like one picked by hand. See "Reading receipts" below.
- **App lock** (Настройки → Защита): Face ID, Touch ID, a fingerprint or the passcode when the app opens and when it returns after 30 seconds away. Turning it on asks once, so nobody locks themselves out.

How it works: `src/store/usePro.ts` talks to the App Store and Google Play through `expo-iap`. It connects at launch, finishes purchases left open (Google refunds unacknowledged ones after three days), picks up Pro bought on another phone, and handles pending payments. Pro is then remembered in `settings` (`pro = 1`), so it works offline. Nothing goes to a server of ours, so a refund doesn't turn Pro off. Expect a few people to keep Pro after refunding: the price of having no server.

### Selling it

- **App Store Connect**: sign the Paid Apps agreement and add banking and tax (Business → Agreements). Create an in-app purchase: type **Non-Consumable**, product id `sarfa_pro`, a price, display names and descriptions in Russian and English, and a review screenshot of the Pro screen: `store/iap-review/sarfa-pro-en-US.png` (or `sarfa-pro-ru.png`; 6.9″, 1320×2868, no alpha). They were taken in the simulator with the price filled in by hand, since the sandbox returns no price while the product is still *Missing Metadata*. Attach it to the next app version when you submit. Use per-country prices for Tajikistan, Uzbekistan and Russia. Join the App Store Small Business Program for a 15% commission.
- **Play Console**: set up a payments profile (merchant account), then Monetize → Products → In-app products → create `sarfa_pro` (one-time), with a price and translations. Play only shows it once a build with the billing library is on a testing track. Add license testers (Settings → License testing) to buy without being charged.
- **Review note** (the in-app purchase's Review Information): add "Sarfa Pro is a one-time, non-consumable purchase (sarfa_pro), not a subscription, and needs no account. Open it from Settings (gear icon on Overview) → Sarfa Pro, or tap any feature marked PRO, such as “Scan a receipt” on Overview. It unlocks budgets, receipt scanning, repeating records, CSV export and backup, and Face ID lock. Receipts are read on the device; the photo is not uploaded or kept. Restore purchase is on the same screen."

### Reading receipts

Everything happens on the phone: no server, no upload, and the photo is deleted from the cache when the add form closes. Camera and photo access use `expo-image-picker` (the microphone permission is turned off in `app.json`).

- **Text**: a local Expo module, `modules/receipt-reader`, returns each line of text with its box. iOS uses Apple's Vision (`VNRecognizeTextRequest`, Russian and English, in the app language's order). Android uses ML Kit's bundled Latin model (`com.google.mlkit:text-recognition`, about 4 MB, works offline and without Google Play services). ML Kit has no Cyrillic model, so on Android Russian and Tajik words may not come through: amounts and dates do, and without a readable "Итого" the largest amount with kopecks is taken.
- **Reading** (`src/lib/receipt.ts`, tested in `receipt.test.ts`): lines are put back into rows (a label and its amount far to the right come back as two lines). The total is the last row naming it ("Итого", "К оплате", "Ҳамагӣ", "Jami", "Total"), ahead of card or cash rows; change, item counts, subtotals, tax and discounts are skipped. The shop is the first header row that isn't a title, address or id, without "ООО", "MChJ", "ҶДММ" or quotes. The date is the first day-first date that isn't in the future or more than two years back.
- **Category**: a choice remembered for the shop wins, then a keyword of four letters or more in the shop's name ("кафе", "аптек"); otherwise every row votes with its own keywords, so "АЗС" and "АИ-95" outvote the "газ" in "Газпромнефть". Database version 4 adds words receipts print to the built-in categories (fuel, groceries, pharmacies, cafés, and Tajik shop words such as "дорухона" or "мағоза"), appended like the version 2 keywords.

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
    _layout.tsx        SQLiteProvider + store bootstrap + lock + stack (modals: add, import, goal, settings, pro, recurring)
                       (add also reads a scanned receipt into the form)
    (tabs)/            index (Обзор), records, categories
    add.tsx import.tsx goal.tsx settings.tsx pro.tsx recurring.tsx
  db/                  migrate.ts (PRAGMA user_version migrations), repo.ts (queries), seed.ts
  store/useData.ts     Zustand store: current month, records, categories, overrides, goal, language, currency,
                       Pro, lock, repeating records
  store/usePro.ts      The Pro purchase through expo-iap: price, buy, restore, finishing transactions
  services/            data.ts (CSV export, backup, restore: file system, share sheet, document picker),
                       lock.ts (Face ID / fingerprint / passcode), receipt.ts (receipt photo: camera or library,
                       reading it, deleting it)
  hooks/               useProSettings (the Pro and data rows both settings forms share)
  i18n.ts              useI18n(): strings and formatters for the current language and currency
  lib/                 parse.ts (note parser + categoriser), receipt.ts (total, shop, date and category of a receipt),
                       summary.ts (+ budgets), format.ts (no Intl dependency),
                       recurring.ts (due dates), backup.ts (CSV, backup file format and checks),
                       icons.ts (category icon names, built-in defaults), donut.ts (where the donut's icons go),
                       color.ts (icon ink on a category colour),
                       lang.ts (languages, plural rules), currency.ts, i18n.ts, strings/ (ru, tg, uz, en)
  components/          Donut (react-native-svg, with the category icons around it), Icon (+ categoryGlyphs: the
                       category icons, 24×24 strokes like the rest), ui (Segmented, Button, MonthSwitcher, Card, ProBadge),
                       Fab (.ios: glass button), DateField + DatePickerSheet (.ios: glass sheet),
                       Segmented (.ios: native glass picker; DrawnSegmented elsewhere),
                       SettingsForm (.ios: native SwiftUI form), LockGate (the lock screen)
modules/
  receipt-reader/      Local Expo module: on-device text recognition (Swift + Vision, Kotlin + ML Kit)
```

Data lives in `sarfa.db` on the device. Tables: `records`, `categories` (with `budget`, 0 = none, and `icon`; database version 5 added it and gave the built-in categories theirs), `overrides` (remembered manual category choices), `recurring` (repeating records: day of month and the last month filled), `settings` (savings goal, language, currency, `pro`, `lock`).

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
- **Fill in App Store Connect yourself**: App Review contact (name, email, phone) and pricing/availability. Review note to paste: "Сарфа works fully offline: no account, no sign-in, no network except the App Store for the Pro purchase. Tap + to add a record, or «Вставить заметку» / “Paste a note” on the overview to paste a list such as “150 - taxi”. The gear on the overview opens Settings (Сарфа Pro, app lock, export and backup, language and currency)." Add the Pro note from "Selling it" above.
- **Icon**: source `assets/icon.svg`; `assets/icon.png` (opaque) and `assets/icon-dark.png` (transparent) are the iOS light and dark icons.
- **Header and search-results artwork** (iOS 27 product page): `store/creative/{ru,en-US}/header.png` (3840×1646) and `search-results.png` (3840×2560), opaque PNG. Text and key art stay inside Apple's art safe area. Source `store/creative/creative.html`; regenerate with `store/creative/render.sh` (needs Google Chrome). `eas metadata` doesn't upload these, so add them in App Store Connect → the version's Product Page Information → Header and Search Results.
- **Promo video** (social, not an App Store preview): `store/promo/{en-US,ru}/sarfa-promo.mp4`, 1080×1920, about 34 s, real Simulator footage with titles and original music. How it's made and re-rendered: `store/promo/README.md`.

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

- Sync to a backend once you want the data on more than one device.
- App icon in the brand green (#00463c), using the splash donut; `assets/icon.png` is still the Expo template icon.

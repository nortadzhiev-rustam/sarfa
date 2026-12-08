# Сарфа

Offline expense, income and savings tracker for iPhone and Android, grown out of the "Доходы и расходы" web page. Expo SDK 58, Expo Router, TypeScript.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. Everything the app uses (expo-sqlite, react-native-svg, expo-clipboard, expo-haptics, @expo/ui, expo-glass-effect, expo-splash-screen) is bundled in Expo Go, so no development build is needed yet. Expo Go shows its own loading screen, though: to see the app's splash, use a development or release build.

## iOS 26 Liquid Glass

- **Tab bar**: `NativeTabs` (system tab bar). On iOS 26+ it is the floating Liquid Glass bar and shrinks while scrolling down; older iOS gets the classic tab bar and Android a Material 3 navigation bar. Icons are SF Symbols on iOS and Material Symbols on Android. The glass keeps its light look over Обзор's deep-green band, so the screen reports when the band is behind the bar (`store/useTabBar.ts`) and the layout turns the bar dark there, keeping its labels light.
- **"+" button**: on iOS 26+ an `@expo/ui` SwiftUI button with the prominent glass style, tinted lime, kept just above the tab bar. Older iOS, Android and web draw the lime circle.
- **Date sheet**: the `@expo/ui` sheet keeps the system glass background on iOS 26+, and "Готово" is a prominent glass button.
- **Segmented controls** (type and filter switches): on iOS 26+ the native SwiftUI segmented picker with its glass selection. The system draws the selected segment, so the per-type colours (red expenses, green income, blue savings) only show on the drawn control that older iOS, Android and web keep.
- Tab screens run under the floating tab bar on iOS, so each tab's list uses `contentInsetAdjustmentBehavior="automatic"` to scroll clear of it.

The splash is the brand donut on deep green (`#00463c`, `#00352d` in dark mode). It stays up until the first data load and then fades into the summary band. Its source is `assets/splash-icon.svg`.

```bash
npm run typecheck   # tsc --noEmit
npm test            # parser, categoriser and summary tests (node --test)
```

## What it does

- **Обзор**: month switcher, "Остаток" (income − expenses − savings), totals, expense donut by category, income by source, savings goal.
- **Записи**: the month's records grouped by day, filter by type; tap to edit or delete.
- **Категории**: add, rename, recolour and delete expense and income categories and edit their keywords. Deleting moves records to "Прочее".
- **+ (add)**: amount, description, auto-picked category (tap another to override; the choice is remembered for that description), date. Typing "150 такси" into the description fills both fields.
- **Вставить заметку**: paste a Notes list like `150 смн - телефон фактура`. Heading lines "Доходы", "Накопления" and "Расходы" switch the type of the lines below them.

## Layout

```
src/
  app/                 Expo Router screens
    _layout.tsx        SQLiteProvider + store bootstrap + stack (modals: add, import, goal)
    (tabs)/            index (Обзор), records, categories
    add.tsx import.tsx goal.tsx
  db/                  migrate.ts (PRAGMA user_version migrations), repo.ts (queries), seed.ts
  store/useData.ts     Zustand store: current month, records, categories, overrides, goal
  lib/                 parse.ts (note parser + categoriser), summary.ts, format.ts (no Intl dependency)
  components/          Donut (react-native-svg), Icon, ui (Segmented, Button, MonthSwitcher, Card),
                       Fab (.ios: glass button), DateField + DatePickerSheet (.ios: glass sheet),
                       Segmented (.ios: native glass picker; DrawnSegmented elsewhere)
```

Data lives in `sarfa.db` on the device. Tables: `records`, `categories`, `overrides` (remembered manual category choices), `settings` (savings goal).

## Categorising rules

1. A category you picked by hand for the same description wins.
2. Otherwise, the longest matching keyword wins; on a tie the newer category wins.
3. Nothing matched → "Прочее".

## Next steps worth considering

- Export/backup (CSV via expo-sharing, or a JSON backup file).
- Sync to a backend once you want the data on more than one device.
- App icon in the brand green (#00463c), using the splash donut; `assets/icon.png` is still the Expo template icon.

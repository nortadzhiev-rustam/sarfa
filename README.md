# Сарфа

Offline expense, income and savings tracker for iPhone and Android, grown out of the "Доходы и расходы" web page. Expo SDK 58, Expo Router, TypeScript.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. Everything the app uses (expo-sqlite, react-native-svg, expo-clipboard, expo-haptics) is bundled in Expo Go, so no development build is needed yet.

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
  components/          Donut (react-native-svg), Icon, ui (Segmented, Button, Fab, MonthSwitcher, Card)
```

Data lives in `sarfa.db` on the device. Tables: `records`, `categories`, `overrides` (remembered manual category choices), `settings` (savings goal).

## Categorising rules

1. A category you picked by hand for the same description wins.
2. Otherwise, the longest matching keyword wins; on a tie the newer category wins.
3. Nothing matched → "Прочее".

## Next steps worth considering

- Export/backup (CSV via expo-sharing, or a JSON backup file).
- Sync to a backend once you want the data on more than one device.
- App icon and splash in the brand green (#00463c).

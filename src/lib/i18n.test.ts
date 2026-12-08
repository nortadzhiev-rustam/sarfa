import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CATEGORIES } from '../db/seed.ts';
import { CURRENCIES, currencyTokens } from './currency.ts';
import { addDays, dayLabel, fmt, monthLabel, money, plural, today, withSymbol } from './format.ts';
import { categoryName, i18n } from './i18n.ts';
import { LANGS, langFromLocales, pluralCategory, type Lang } from './lang.ts';
import { parseNote } from './parse.ts';
import { STRINGS } from './strings/index.ts';

const NNBSP = ' ';
const NBSP = ' ';
/** Writes the no-break spaces visibly, so a failing comparison is readable. */
const show = (s: string) => s.replace(new RegExp(NNBSP, 'g'), '⍽').replace(new RegExp(NBSP, 'g'), '·');

test('Russian plural categories follow CLDR: one, few, many, and other for fractions', () => {
  const cases: [number, string][] = [
    [0, 'many'], [1, 'one'], [2, 'few'], [4, 'few'], [5, 'many'], [11, 'many'], [12, 'many'], [14, 'many'],
    [21, 'one'], [22, 'few'], [25, 'many'], [101, 'one'], [111, 'many'], [112, 'many'], [122, 'few'], [1.5, 'other'],
  ];
  for (const [n, cat] of cases) assert.equal(pluralCategory('ru', n), cat, `ru ${n}`);
});

test('plural categories match ICU (Intl.PluralRules) for every language, 0–300', () => {
  for (const lang of LANGS) {
    const icu = new Intl.PluralRules(lang);
    for (let n = 0; n <= 300; n++) assert.equal(pluralCategory(lang, n), icu.select(n), `${lang} ${n}`);
    assert.equal(pluralCategory(lang, 2.5), icu.select(2.5), `${lang} 2.5`);
  }
});

test('plural picks the form, falling back to other', () => {
  const ruForms = { one: 'запись', few: 'записи', many: 'записей', other: 'записи' };
  assert.equal(plural('ru', 1, ruForms), 'запись');
  assert.equal(plural('ru', 3, ruForms), 'записи');
  assert.equal(plural('ru', 7, ruForms), 'записей');
  assert.equal(plural('ru', 1.5, ruForms), 'записи');
  assert.equal(plural('en', 1, { one: 'record', other: 'records' }), 'record');
  assert.equal(plural('en', 0, { one: 'record', other: 'records' }), 'records');
  assert.equal(plural('tg', 1, { other: 'сабт' }), 'сабт');
});

test('record counts read correctly in every language', () => {
  const expected: Record<Lang, [number, string][]> = {
    ru: [[1, '1 запись'], [2, '2 записи'], [5, '5 записей'], [11, '11 записей'], [21, '21 запись'], [24, '24 записи']],
    tg: [[1, '1 сабт'], [5, '5 сабт']],
    uz: [[1, '1 ta yozuv'], [5, '5 ta yozuv']],
    en: [[1, '1 record'], [2, '2 records'], [0, '0 records']],
  };
  for (const lang of LANGS) {
    for (const [n, text] of expected[lang]) assert.equal(STRINGS[lang].recordCount(n), text, `${lang} ${n}`);
  }
  assert.equal(STRINGS.ru.note.addCount(3), 'Добавить 3 записи');
  assert.equal(STRINGS.en.note.addCount(1), 'Add 1 record');
  assert.equal(STRINGS.ru.overview.footer(1), '1 запись в этом месяце · данные хранятся на телефоне');
});

test('numbers group and separate decimals per language', () => {
  assert.equal(show(fmt(1234567.5, 'ru')), '1⍽234⍽567,5');
  assert.equal(show(fmt(1234567.5, 'tg')), '1⍽234⍽567,5');
  assert.equal(show(fmt(1234567.5, 'uz')), '1⍽234⍽567,5');
  assert.equal(fmt(1234567.5, 'en'), '1,234,567.50');
  assert.equal(fmt(2795, 'en'), '2,795');
  assert.equal(fmt(12.25, 'ru'), '12,25');
  assert.equal(fmt(-50, 'ru'), '−50');
  assert.equal(fmt(-0.001, 'ru'), '0', 'a negative that rounds to zero has no minus');
});

test('money places each currency per language', () => {
  const expected: Record<Lang, Record<(typeof CURRENCIES)[number], string>> = {
    ru: { TJS: '1⍽234,5·смн', RUB: '1⍽234,5·₽', USD: '1⍽234,5·$', EUR: '1⍽234,5·€', UZS: '1⍽234,5·сум' },
    tg: { TJS: '1⍽234,5·смн', RUB: '1⍽234,5·₽', USD: '1⍽234,5·$', EUR: '1⍽234,5·€', UZS: '1⍽234,5·сўм' },
    uz: { TJS: '1⍽234,5·TJS', RUB: '1⍽234,5·₽', USD: '1⍽234,5·$', EUR: '1⍽234,5·€', UZS: '1⍽234,5·soʻm' },
    en: { TJS: '1,234.50·TJS', RUB: '₽1,234.50', USD: '$1,234.50', EUR: '€1,234.50', UZS: '1,234.50·UZS' },
  };
  for (const lang of LANGS) {
    for (const c of CURRENCIES) assert.equal(show(money(1234.5, lang, c)), expected[lang][c], `${lang} ${c}`);
  }
});

test('money puts the minus before a leading sign', () => {
  assert.equal(money(-50, 'en', 'USD'), '−$50');
  assert.equal(show(money(-50, 'ru', 'TJS')), '−50·смн');
  assert.equal(show(money(-50, 'en', 'UZS')), '−50·UZS');
  assert.equal(show(money(-0.001, 'ru', 'TJS')), '0·смн');
});

test('withSymbol places the symbol around any text, as money does', () => {
  assert.equal(show(withSymbol('сумма', 'ru', 'TJS')), 'сумма·смн');
  assert.equal(withSymbol('amount', 'en', 'USD'), '$amount');
  assert.equal(show(withSymbol('amount', 'en', 'TJS')), 'amount·TJS');
});

test('month titles in every language', () => {
  assert.equal(monthLabel('2026-11', 'ru'), 'Ноябрь 2026');
  assert.equal(monthLabel('2026-11', 'tg'), 'Ноябр 2026');
  assert.equal(monthLabel('2026-11', 'uz'), 'Noyabr 2026');
  assert.equal(monthLabel('2026-01', 'en'), 'January 2026');
});

test('day labels: today, yesterday, then a date in each language', () => {
  const t = today();
  const yesterday = addDays(t, -1);
  const words: Record<Lang, [string, string]> = {
    ru: ['Сегодня', 'Вчера'],
    tg: ['Имрӯз', 'Дирӯз'],
    uz: ['Bugun', 'Kecha'],
    en: ['Today', 'Yesterday'],
  };
  for (const lang of LANGS) {
    assert.equal(dayLabel(t, lang), words[lang][0]);
    assert.equal(dayLabel(yesterday, lang), words[lang][1]);
  }
  // 28 November 2026 is a Saturday.
  assert.equal(dayLabel('2026-11-28', 'ru'), '28 ноября, сб');
  assert.equal(dayLabel('2026-11-28', 'tg'), '28 ноябр, шнб');
  assert.equal(dayLabel('2026-11-28', 'uz'), '28-noyabr, shan');
  assert.equal(dayLabel('2026-11-28', 'en'), 'Sat, November 28');
});

test('the first launch follows the first supported device language, otherwise Russian', () => {
  assert.equal(langFromLocales(['tg-TJ']), 'tg');
  assert.equal(langFromLocales(['de-DE', 'uz-Latn-UZ', 'ru-RU']), 'uz');
  assert.equal(langFromLocales(['EN_us']), 'en');
  assert.equal(langFromLocales(['fr-FR', null]), 'ru');
  assert.equal(langFromLocales([]), 'ru');
});

test('every language fills every string', () => {
  const walk = (ref: unknown, other: unknown, path: string) => {
    if (typeof ref === 'function') {
      assert.equal(typeof other, 'function', path);
      return;
    }
    if (typeof ref === 'string') {
      assert.equal(typeof other, 'string', path);
      assert.ok((other as string).trim().length > 0, `${path} is empty`);
      return;
    }
    assert.ok(other && typeof other === 'object', path);
    assert.deepEqual(Object.keys(other as object).sort(), Object.keys(ref as object).sort(), path);
    for (const k of Object.keys(ref as object)) walk((ref as never)[k], (other as never)[k], `${path}.${k}`);
  };
  for (const lang of LANGS) walk(STRINGS.ru, STRINGS[lang], lang);
});

test('the note parser understands the headings each language names in its hint', () => {
  for (const lang of LANGS) {
    const k = STRINGS[lang].kinds;
    const { items } = parseNote(`${k.income}\n5000 - a\n${k.saving}:\n500 - b\n${k.expense}\n10 - c`, 'expense');
    assert.deepEqual(items.map((i) => i.kind), ['income', 'saving', 'expense'], lang);
  }
});

test('Russian seed names are the names the database was seeded with', () => {
  for (const c of SEED_CATEGORIES) {
    assert.equal(STRINGS.ru.seedCategories[c.id as keyof typeof STRINGS.ru.seedCategories], c.name, c.id);
  }
  assert.deepEqual(Object.keys(STRINGS.ru.seedCategories).sort(), SEED_CATEGORIES.map((c) => c.id).sort());
});

test('built-in categories follow the language until renamed; "other" always does', () => {
  const rent = { id: 'e_rent', name: 'Аренда', isOther: false };
  assert.equal(categoryName(rent, 'en'), 'Rent');
  assert.equal(categoryName(rent, 'tg'), 'Иҷора');
  assert.equal(categoryName(rent, 'ru'), 'Аренда');
  assert.equal(categoryName({ ...rent, name: 'Квартира' }, 'en'), 'Квартира');
  assert.equal(categoryName({ id: 'e_xyz', name: 'Кофе', isOther: false }, 'en'), 'Кофе');
  assert.equal(categoryName({ id: 'e_other', name: 'Прочее', isOther: true }, 'uz'), 'Boshqa');
  assert.equal(categoryName({ id: 'toString', name: 'x', isOther: false }, 'en'), 'x');
});

test('i18n binds strings and formatters to one language and currency', () => {
  const a = i18n('en', 'USD');
  assert.equal(a, i18n('en', 'USD'), 'cached per pair');
  assert.equal(a.money(12.5), '$12.50');
  assert.equal(a.symbol, '$');
  assert.equal(a.symbolBefore, true);
  assert.equal(a.s.overview.donutCaption(a.symbol), 'expenses, $');
  const r = i18n('ru', 'TJS');
  assert.equal(r.s.overview.donutCaption(r.symbol), 'расходы, смн');
  assert.equal(r.symbolBefore, false);
  assert.equal(r.amountInput(1586.5), '1 586,5');
  assert.equal(a.amountInput(1586.5), '1,586.50');
});

test('every currency can be recognised by its code', () => {
  for (const c of CURRENCIES) assert.ok(currencyTokens(c).includes(c.toLowerCase()), c);
});

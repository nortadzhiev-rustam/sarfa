import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CATEGORIES, SEED_KEYWORDS_V2, SEED_KEYWORDS_V4 } from '../db/seed.ts';
import { guessCategory, mergeKeywords, parseLine, parseNote, splitKeywords } from './parse.ts';
import { summarize } from './summary.ts';
import { fmt, parseAmount, addMonths } from './format.ts';
import type { Category, MoneyRecord } from './types.ts';

const NOTE = `Расходы
150 смн - телефон фактура
88 смн - маркет
1586 смн - рассрочка
240 смн - анализ
20 смн - прием врача
20 смн - бланка пациента
58 смн - такси
220 смн - маркет
130 смн - завтрак
66 смн - apple bill
97 смн - маркет
50 смн - маркет
10 смн - такси
60 смн - бозор`;

const cat = (id: string, kind: 'expense' | 'income', keywords: string, isOther = false): Category => ({
  id, kind, name: id, color: '#000000', keywords, sort: 0, isOther,
});

const CATS = [
  cat('inst', 'expense', 'рассроч'),
  cat('groc', 'expense', 'маркет, бозор'),
  cat('health', 'expense', 'анализ, врач, бланк'),
  cat('bills', 'expense', 'телефон, apple'),
  cat('food', 'expense', 'завтрак'),
  cat('trans', 'expense', 'такси'),
  cat('other', 'expense', '', true),
  cat('salary', 'income', 'зарплат'),
  cat('iother', 'income', '', true),
];

test('parses the original note and totals 2795', () => {
  const { items, skipped } = parseNote(NOTE);
  assert.equal(items.length, 14);
  assert.equal(skipped.length, 0);
  assert.equal(items.reduce((s, i) => s + i.amount, 0), 2795);
});

test('headings switch the kind', () => {
  const { items } = parseNote('Доходы\n5000 смн - зарплата\nНакопления\n500 смн - ноутбук\nРасходы\n10 - такси');
  assert.deepEqual(items.map((i) => i.kind), ['income', 'saving', 'expense']);
});

test('categorises like the web page', () => {
  const sums: Record<string, number> = {};
  for (const i of parseNote(NOTE).items) {
    const c = guessCategory(i.label, 'expense', CATS);
    sums[c] = (sums[c] ?? 0) + i.amount;
  }
  assert.deepEqual(sums, { bills: 216, groc: 515, inst: 1586, health: 280, trans: 68, food: 130 });
});

test('newer category wins a keyword tie; overrides win over keywords', () => {
  const withTaxi = [...CATS, cat('taxi', 'expense', 'такси')];
  assert.equal(guessCategory('такси', 'expense', withTaxi), 'taxi');
  assert.equal(guessCategory('маркет', 'expense', CATS, { 'expense:маркет': 'food' }), 'food');
  assert.equal(guessCategory('что-то', 'expense', CATS), 'other');
});

test('summary balance subtracts savings', () => {
  const r = (kind: MoneyRecord['kind'], amount: number, categoryId: string | null): MoneyRecord => ({
    id: 0, kind, amount, label: '', categoryId, date: '2026-12-01', createdAt: 0,
  });
  const s = summarize([r('income', 5000, 'salary'), r('expense', 1200, 'groc'), r('saving', 500, null)], CATS);
  assert.equal(s.balance, 3300);
  assert.equal(s.expenseByCategory[0].category.id, 'groc');
});

test('formatting helpers', () => {
  assert.equal(fmt(2795, 'ru'), '2 795');
  assert.equal(fmt(12.5, 'ru'), '12,5');
  assert.equal(parseAmount('1 586,50'), 1586.5);
  assert.ok(Number.isNaN(parseAmount('abc')));
  assert.equal(addMonths('2026-12', 1), '2027-01');
});

test('amounts typed in any language format parse the same', () => {
  assert.equal(parseAmount('1586,5'), 1586.5);
  assert.equal(parseAmount('1586.5'), 1586.5);
  assert.equal(parseAmount('1,586.50'), 1586.5);
  assert.equal(parseAmount('1.586,50'), 1586.5);
  assert.equal(parseAmount('1,586'), 1586, 'three digits after the only separator group thousands');
  assert.equal(parseAmount('12,'), 12);
  assert.equal(parseAmount('1 234 567'), 1234567);
  assert.ok(Number.isNaN(parseAmount('1,2345')));
  assert.ok(Number.isNaN(parseAmount('12,5,1')));
  assert.ok(Number.isNaN(parseAmount(',5')));
  assert.ok(Number.isNaN(parseAmount('')));
});

test('a description starting with "с" keeps its first letter', () => {
  assert.deepEqual(parseLine('150 салат'), { amount: 150, label: 'салат' });
  assert.deepEqual(parseLine('20 сок'), { amount: 20, label: 'сок' });
  assert.deepEqual(parseLine('150 с. - салат'), { amount: 150, label: 'салат' });
  assert.deepEqual(parseLine('150 сомони кофе'), { amount: 150, label: 'кофе' });
  assert.deepEqual(parseLine('150смн-такси'), { amount: 150, label: 'такси' });
});

test('a line without a description has an empty label', () => {
  assert.deepEqual(parseLine('150 смн'), { amount: 150, label: '' });
});

test('the selected currency is recognised before or after the amount; somoni always is', () => {
  assert.deepEqual(parseLine('$12.5 - coffee', 'USD'), { amount: 12.5, label: 'coffee' });
  assert.deepEqual(parseLine('12$ coffee', 'USD'), { amount: 12, label: 'coffee' });
  assert.deepEqual(parseLine('USD 40 - taxi', 'USD'), { amount: 40, label: 'taxi' });
  assert.deepEqual(parseLine('150 ₽ - такси', 'RUB'), { amount: 150, label: 'такси' });
  assert.deepEqual(parseLine('150 руб. такси', 'RUB'), { amount: 150, label: 'такси' });
  assert.deepEqual(parseLine('150 р - такси', 'RUB'), { amount: 150, label: 'такси' });
  assert.deepEqual(parseLine('150 ремонт', 'RUB'), { amount: 150, label: 'ремонт' });
  assert.deepEqual(parseLine('€9 - кофе', 'EUR'), { amount: 9, label: 'кофе' });
  assert.deepEqual(parseLine('20000 soʻm - non', 'UZS'), { amount: 20000, label: 'non' });
  assert.deepEqual(parseLine("20000 so'm - non", 'UZS'), { amount: 20000, label: 'non' });
  assert.deepEqual(parseLine('20000 сум - нон', 'UZS'), { amount: 20000, label: 'нон' });
  assert.deepEqual(parseLine('150 смн - такси', 'USD'), { amount: 150, label: 'такси' });
  // Another currency's sign is not taken for the selected one: it stays in the label.
  assert.deepEqual(parseLine('12 € coffee', 'USD'), { amount: 12, label: '€ coffee' });
  // A word before the number is not a currency: the line is not an amount.
  assert.equal(parseLine('с 1 по 5 декабря', 'TJS'), null);
});

test('a whole note in dollars parses with the selected currency', () => {
  const { items, skipped } = parseNote('Income\n$5000 - salary\nExpenses\n$12.50 - coffee\n$40 taxi', 'expense', 'USD');
  assert.equal(skipped.length, 0);
  assert.deepEqual(items, [
    { kind: 'income', amount: 5000, label: 'salary' },
    { kind: 'expense', amount: 12.5, label: 'coffee' },
    { kind: 'expense', amount: 40, label: 'taxi' },
  ]);
});

test('mergeKeywords appends only what is missing, ignoring case and apostrophe style', () => {
  assert.equal(mergeKeywords('такси, автобус', 'taxi, Такси, bus'), 'такси, автобус, taxi, bus');
  assert.equal(mergeKeywords('', 'taxi, bus'), 'taxi, bus');
  assert.equal(mergeKeywords('такси, ', 'taxi'), 'такси, taxi');
  assert.equal(mergeKeywords("do'kon", 'doʻkon'), "do'kon", 'an apostrophe variant counts as present');
  const unchanged = 'такси, taxi';
  assert.equal(mergeKeywords(unchanged, 'TAXI'), unchanged);
});

/** The built-in categories as a database has them after migrations 2 and 4. */
const BUILT_IN: Category[] = SEED_CATEGORIES.map((c, i) => ({
  ...c,
  sort: c.isOther ? 10000 : i,
  budget: 0,
  keywords: mergeKeywords(mergeKeywords(c.keywords, SEED_KEYWORDS_V2[c.id] ?? ''), SEED_KEYWORDS_V4[c.id] ?? ''),
}));

test('English and Uzbek keywords cover exactly the built-in categories other than "Прочее"', () => {
  const ids = SEED_CATEGORIES.filter((c) => !c.isOther).map((c) => c.id).sort();
  assert.deepEqual(Object.keys(SEED_KEYWORDS_V2).sort(), ids);
});

test('receipt keywords only extend built-in expense categories', () => {
  const ids = new Set(SEED_CATEGORIES.filter((c) => c.kind === 'expense' && !c.isOther).map((c) => c.id));
  for (const id of Object.keys(SEED_KEYWORDS_V4)) assert.ok(ids.has(id), id);
});

test('every built-in keyword, typed as a description, lands in its own category', () => {
  for (const c of BUILT_IN.filter((x) => !x.isOther)) {
    for (const k of splitKeywords(c.keywords)) assert.equal(guessCategory(k, c.kind, BUILT_IN), c.id, `"${k}"`);
  }
});

test('English and Uzbek descriptions find the built-in categories', () => {
  const cases: [string, 'expense' | 'income', string][] = [
    ['Taxi to the airport', 'expense', 'e_trans'],
    ['Uber home', 'expense', 'e_trans'],
    ['parking', 'expense', 'e_trans'],
    ['Supermarket', 'expense', 'e_groc'],
    ['coffee with Ali', 'expense', 'e_food'],
    ['Electricity bill', 'expense', 'e_bills'],
    ['Netflix', 'expense', 'e_bills'],
    ['pharmacy', 'expense', 'e_health'],
    ['April rent', 'expense', 'e_rent'],
    ['car loan', 'expense', 'e_inst'],
    ['Salary', 'income', 'i_salary'],
    ['Invoice #12 for client', 'income', 'i_free'],
    ['Birthday gift', 'income', 'i_gift'],
    ['taksi', 'expense', 'e_trans'],
    ['Nonushta', 'expense', 'e_food'],
    ['dorixona', 'expense', 'e_health'],
    ['kvartira ijarasi', 'expense', 'e_rent'],
    ['Oylik', 'income', 'i_salary'],
    ['Repetitor darslari', 'income', 'i_side'],
    ['onamdan sovgʻa', 'income', 'i_gift'],
    ['something else', 'expense', 'e_other'],
  ];
  for (const [label, kind, id] of cases) assert.equal(guessCategory(label, kind, BUILT_IN), id, label);
});

test("Uzbek oʻ and gʻ match however the apostrophe is typed", () => {
  for (const label of ['doʻkon', "do'kon", 'do‘kon', 'do’kon', 'do`kon']) {
    assert.equal(guessCategory(label, 'expense', BUILT_IN), 'e_groc', label);
  }
  assert.equal(guessCategory("o'tkazma", 'income', BUILT_IN), 'i_gift');
});

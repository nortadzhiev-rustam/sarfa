import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guessCategory, parseNote } from './parse.ts';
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
  assert.equal(fmt(2795), '2 795');
  assert.equal(fmt(12.5), '12,5');
  assert.equal(parseAmount('1 586,50'), 1586.5);
  assert.ok(Number.isNaN(parseAmount('abc')));
  assert.equal(addMonths('2026-12', 1), '2027-01');
});

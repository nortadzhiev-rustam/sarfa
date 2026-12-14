import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BackupError, makeBackup, parseBackup, toCsv, type BackupData } from './backup.ts';
import { fullDate } from './format.ts';
import { dateInMonth, dueDates } from './recurring.ts';
import { budgetLines, recordsOfCategory, summarize } from './summary.ts';
import type { Category, MoneyRecord } from './types.ts';

const cat = (id: string, kind: 'expense' | 'income', name: string, budget = 0, isOther = false): Category => ({
  id, kind, name, color: '#000000', icon: 'gift', keywords: '', sort: 0, isOther, budget,
});

const rec = (id: number, kind: MoneyRecord['kind'], amount: number, label: string, categoryId: string | null, date: string): MoneyRecord => ({
  id, kind, amount, label, categoryId, date, createdAt: id,
});

// Built-in ids with their stored Russian names, so the CSV shows them in the export language.
const CATS = [
  cat('e_groc', 'expense', 'Продукты', 2000),
  cat('e_trans', 'expense', 'Транспорт', 300),
  cat('e_food', 'expense', 'Еда вне дома'),
  cat('e_other', 'expense', 'Прочее', 0, true),
  cat('i_salary', 'income', 'Зарплата'),
  cat('i_other', 'income', 'Прочее', 0, true),
];

const RECORDS = [
  rec(1, 'expense', 1234.5, 'маркет', 'e_groc', '2026-12-02'),
  rec(2, 'expense', 450, 'такси; ночью', 'e_trans', '2026-12-01'),
  rec(3, 'income', 9000, 'зарплата', 'i_salary', '2026-12-01'),
  rec(4, 'saving', 500, 'на ноутбук', null, '2026-12-03'),
  rec(5, 'expense', 10, '=SUM(A1)', 'deleted-category', '2026-12-04'),
];

test('a day missing from a month moves to its last day', () => {
  assert.equal(dateInMonth('2026-12', 5), '2026-12-05');
  assert.equal(dateInMonth('2026-02', 31), '2026-02-28');
  assert.equal(dateInMonth('2028-02', 30), '2028-02-29');
  assert.equal(dateInMonth('2026-04', 31), '2026-04-30');
});

test('a repeating record is due once a month, from the month after its last one, once its day comes', () => {
  assert.deepEqual(dueDates({ day: 5, lastMonth: '2026-10' }, '2026-12-11'), ['2026-11-05', '2026-12-05']);
  assert.deepEqual(dueDates({ day: 15, lastMonth: '2026-11' }, '2026-12-11'), []);
  assert.deepEqual(dueDates({ day: 11, lastMonth: '2026-11' }, '2026-12-11'), ['2026-12-11']);
  assert.deepEqual(dueDates({ day: 31, lastMonth: '2026-01' }, '2026-03-31'), ['2026-02-28', '2026-03-31']);
  assert.deepEqual(dueDates({ day: 1, lastMonth: '2026-12' }, '2027-01-01'), ['2027-01-01']);
  assert.deepEqual(dueDates({ day: 1, lastMonth: '2020-01' }, '2026-12-11', 3), ['2020-02-01', '2020-03-01', '2020-04-01']);
});

test('a category’s records are the ones its total counts, newest first', () => {
  const s = summarize(RECORDS, CATS);
  for (const t of [...s.expenseByCategory, ...s.incomeByCategory]) {
    const list = recordsOfCategory(RECORDS, CATS, t.category.id);
    assert.equal(list.length, t.count, t.category.id);
    assert.equal(list.reduce((sum, r) => sum + r.amount, 0), t.sum, t.category.id);
  }
  // A record whose category was deleted counts as "Прочее" of its own kind.
  assert.deepEqual(recordsOfCategory(RECORDS, CATS, 'e_other').map((r) => r.id), [5]);
  assert.deepEqual(recordsOfCategory(RECORDS, CATS, 'i_other'), []);
  assert.deepEqual(recordsOfCategory(RECORDS, CATS, 'missing'), []);
});

test('budgets compare the month’s spending with each limit, the closest to it first', () => {
  const s = summarize(RECORDS, CATS);
  const lines = budgetLines(s.expenseByCategory, CATS);
  assert.deepEqual(
    lines.map((l) => [l.category.id, l.spent, l.left]),
    [
      ['e_trans', 450, -150],
      ['e_groc', 1234.5, 765.5],
    ],
  );
  assert.equal(lines[0].ratio, 1.5);
  // Categories without a limit, and income, have no line.
  assert.equal(budgetLines(s.expenseByCategory, CATS.map((c) => ({ ...c, budget: 0 }))).length, 0);
});

test('CSV for Russian Excel: semicolons, decimal comma, oldest first, names in the export language', () => {
  const csv = toCsv(RECORDS, CATS, 'ru');
  assert.ok(csv.startsWith('﻿'), 'byte-order mark for Excel');
  const lines = csv.slice(1).trimEnd().split('\r\n');
  assert.equal(lines[0], 'Дата;Тип;Сумма;Категория;Описание');
  assert.equal(lines[1], '2026-12-01;Расход;450;Транспорт;"такси; ночью"');
  assert.equal(lines[2], '2026-12-01;Доход;9000;Зарплата;зарплата');
  assert.equal(lines[3], '2026-12-02;Расход;1234,5;Продукты;маркет');
  assert.equal(lines[4], '2026-12-03;Накопление;500;;на ноутбук');
  // A deleted category counts as "Прочее"; a leading "=" can't run as a formula.
  assert.equal(lines[5], "2026-12-04;Расход;10;Прочее;'=SUM(A1)");
});

test('CSV in English uses commas and a decimal point', () => {
  const lines = toCsv(RECORDS, CATS, 'en').slice(1).trimEnd().split('\r\n');
  assert.equal(lines[0], 'Date,Type,Amount,Category,Description');
  assert.equal(lines[3], '2026-12-02,Expense,1234.5,Groceries,маркет');
});

const DATA: BackupData = {
  categories: CATS,
  records: RECORDS,
  overrides: { 'expense:такси': 'e_trans' },
  recurring: [
    { id: 1, kind: 'expense', amount: 3000, label: 'аренда', categoryId: 'e_groc', day: 1, lastMonth: '2026-12', createdAt: 1 },
  ],
  settings: { lang: 'ru', currency: 'TJS', goal_name: 'ноутбук', goal_amount: '8000', pro: '1', lock: '1' },
};

test('a backup restores what it saved, without Pro or the lock', () => {
  const backup = makeBackup(DATA, new Date('2026-12-11T09:30:00Z'));
  assert.deepEqual(backup.settings, { lang: 'ru', currency: 'TJS', goal_name: 'ноутбук', goal_amount: '8000' });
  const back = parseBackup(JSON.stringify(backup));
  assert.deepEqual(back, backup);
  assert.equal(back.exportedAt, '2026-12-11T09:30:00.000Z');
});

test('a backup from an older version without budgets or repeating records still restores', () => {
  const old = JSON.parse(JSON.stringify(makeBackup(DATA)));
  delete old.recurring;
  for (const c of old.categories) delete c.budget;
  const back = parseBackup(JSON.stringify(old));
  assert.deepEqual(back.recurring, []);
  assert.ok(back.categories.every((c) => c.budget === 0));
});

test('a backup keeps each category’s icon; older copies get the built-in or neutral one', () => {
  const data = { ...DATA, categories: [...CATS, { ...cat('e_x', 'expense', 'Кофе'), icon: 'cup' as const }] };
  const back = parseBackup(JSON.stringify(makeBackup(data)));
  assert.equal(back.categories.find((c) => c.id === 'e_x')?.icon, 'cup');
  assert.ok(back.categories.filter((c) => c.id !== 'e_x').every((c) => c.icon === 'gift'));

  // Made before icons: no field. Or by a later version with icons this one doesn't draw.
  const old = JSON.parse(JSON.stringify(makeBackup(data)));
  for (const c of old.categories) delete c.icon;
  old.categories[0].icon = 'unicorn';
  old.categories[1].icon = 7;
  const icons = Object.fromEntries(parseBackup(JSON.stringify(old)).categories.map((c) => [c.id, c.icon]));
  assert.deepEqual(icons, {
    e_groc: 'cart', e_trans: 'car', e_food: 'fork', e_other: 'dots', i_salary: 'briefcase', i_other: 'dots', e_x: 'tag',
  });
});

test('files that are not a usable backup are refused with the reason', () => {
  const reason = (text: string) => {
    try {
      parseBackup(text);
      return 'ok';
    } catch (e) {
      return e instanceof BackupError ? e.reason : 'other error';
    }
  };
  const good = makeBackup(DATA);
  assert.equal(reason(JSON.stringify(good)), 'ok');
  assert.equal(reason('not json'), 'invalid');
  assert.equal(reason(JSON.stringify({ ...good, app: 'other' })), 'invalid');
  assert.equal(reason(JSON.stringify({ ...good, version: 99 })), 'newer');
  assert.equal(reason(JSON.stringify({ ...good, categories: CATS.filter((c) => c.id !== 'e_other') })), 'invalid');
  assert.equal(reason(JSON.stringify({ ...good, records: [...RECORDS, RECORDS[0]] })), 'invalid');
  assert.equal(reason(JSON.stringify({ ...good, records: [{ ...RECORDS[0], date: '1 декабря' }] })), 'invalid');
  assert.equal(reason(JSON.stringify({ ...good, exportedAt: 'yesterday' })), 'invalid');
});

test('full dates carry the year in each language', () => {
  assert.equal(fullDate('2026-11-28', 'ru'), '28 ноября 2026');
  assert.equal(fullDate('2026-11-28', 'tg'), '28 ноябр 2026');
  assert.equal(fullDate('2026-11-28', 'uz'), '28-noyabr 2026');
  assert.equal(fullDate('2026-11-28', 'en'), 'November 28, 2026');
});

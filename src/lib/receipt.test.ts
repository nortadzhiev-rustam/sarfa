import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CATEGORIES, SEED_KEYWORDS_V2, SEED_KEYWORDS_V4 } from '../db/seed.ts';
import { mergeKeywords } from './parse.ts';
import { findDate, findShop, findTotal, parseReceipt, toRows, type TextBox } from './receipt.ts';
import type { Category } from './types.ts';

/** The built-in categories as a database has them after migrations 2 and 4. */
const BUILT_IN: Category[] = SEED_CATEGORIES.map((c, i) => ({
  ...c,
  sort: c.isOther ? 10000 : i,
  budget: 0,
  keywords: mergeKeywords(mergeKeywords(c.keywords, SEED_KEYWORDS_V2[c.id] ?? ''), SEED_KEYWORDS_V4[c.id] ?? ''),
}));

const TODAY = '2026-12-14';
const read = (text: string, overrides = {}) => parseReceipt(text.trim().split('\n'), BUILT_IN, overrides, TODAY);

test('a Russian fiscal receipt: the total, not the cash given or the change', () => {
  const r = read(`
ООО "ЛЕНТА"
Кассовый чек
ИНН 7814148471
Приход
Молоко 3,2% 1 л   1 x 89.99   =89.99
Хлеб бородинский   1 x 45.00   =45.00
ИТОГ   =134.99
НАЛИЧНЫМИ   =200.00
СДАЧА   =65.01
В т.ч. НДС 10%   =12.27
12.12.2026 14:35`);
  assert.deepEqual(r, { amount: 134.99, label: 'Лента', date: '2026-12-12', categoryId: 'e_groc' });
});

test('a Tajik pharmacy receipt', () => {
  const r = read(`
Дорухонаи "Шифо"
ш. Душанбе, кӯч. Рӯдакӣ 45
Чек № 1234
Парацетамол   2 x 4.00   8.00
Витамин C   12.50
Ҳамагӣ:   20.50 смн
Нақд:   50.00
Бақия:   29.50
Сана: 05.12.2026`);
  assert.deepEqual(r, { amount: 20.5, label: 'Дорухонаи Шифо', date: '2026-12-05', categoryId: 'e_health' });
});

test('an Uzbek receipt with grouped so‘m and the shop’s kind on the second line', () => {
  const r = read(`
"KORZINKA" MChJ
Oziq-ovqat doʻkoni
Non   2 ta   6 000,00
Sut 1 l   12 500,00
Jami:   18 500,00
Shu jumladan QQS 12%:   1 982,14
Naqd:   20 000,00
Qaytim:   1 500,00
14.12.2026`);
  assert.deepEqual(r, { amount: 18500, label: 'Korzinka', date: '2026-12-14', categoryId: 'e_groc' });
});

test('an English café receipt: total after subtotal and tax, month-first date', () => {
  const r = read(`
Blue Bottle Coffee
123 Market St, San Francisco
Tel: (415) 555-0100
Latte   5.50
Croissant   4.25
Subtotal   9.75
Tax   0.85
Total   10.60
VISA ****1234   10.60
11/28/2026 09:41 AM`);
  assert.deepEqual(r, { amount: 10.6, label: 'Blue Bottle Coffee', date: '2026-11-28', categoryId: 'e_food' });
});

test('a fuel receipt finds Транспорт from what was sold', () => {
  const r = read(`
ООО «ГАЗПРОМНЕФТЬ-ЦЕНТР»
АЗС № 125
АИ-95   40,00 л x 56,30   =2 252,00
ИТОГО К ОПЛАТЕ   =2 252,00
Безналичными   =2 252,00`);
  assert.equal(r.amount, 2252);
  assert.equal(r.label, 'Газпромнефть-центр');
  assert.equal(r.categoryId, 'e_trans');
  assert.equal(r.date, null);
});

test('a category chosen by hand for the shop before wins', () => {
  const r = read(`
ООО "ЛЕНТА"
Хлеб   45.00
ИТОГ   =45.00`, { 'expense:лента': 'e_food' });
  assert.equal(r.categoryId, 'e_food');
});

test('nothing recognisable: no amount, no shop, "Прочее"', () => {
  assert.deepEqual(read('12\n***'), { amount: null, label: '', date: null, categoryId: 'e_other' });
});

test('totals in every way receipts print money', () => {
  assert.equal(findTotal(['Итого 1.234,50']), 1234.5);
  assert.equal(findTotal(['Total 1,234.50']), 1234.5);
  assert.equal(findTotal(['Jami 125 000']), 125000);
  assert.equal(findTotal(['ИТОГО: 99']), 99);
  assert.equal(findTotal(['Итого: 3 шт   450,00']), 450);
  // The amount printed on the line under "ИТОГО К ОПЛАТЕ:"
  assert.equal(findTotal(['ИТОГО К ОПЛАТЕ:', '=1 234,50', 'СПАСИБО']), 1234.5);
  // The last total wins: the one after the discount.
  assert.equal(findTotal(['Итого   500.00', 'Скидка   50.00', 'Итого к оплате   450.00']), 450);
  // Counts, tax and change are never the total.
  assert.equal(findTotal(['Всего позиций: 3', 'Сумма НДС   12.00', 'Оплата картой   120.00']), 120);
});

test('without a total line, the largest amount with kopecks, skipping ids and phones', () => {
  assert.equal(findTotal(['Хлеб 45.00', 'Молоко 89.99', 'ИНН 7701234567', 'тел 8 800 555-35-35']), 89.99);
  assert.equal(findTotal(['Картофель 2 кг   80.00', 'Кофе   250.00']), 250);
});

test('dates: day first, real, not in the future and not years old', () => {
  assert.equal(findDate(['05.12.2026 18:02'], TODAY), '2026-12-05');
  assert.equal(findDate(['2026-12-01'], TODAY), '2026-12-01');
  assert.equal(findDate(['05/12/26'], TODAY), '2026-12-05');
  assert.equal(findDate(['12/31/2025'], TODAY), '2025-12-31');
  assert.equal(findDate(['31.02.2026'], TODAY), null);
  assert.equal(findDate(['15.12.2026'], TODAY), null);
  assert.equal(findDate(['01.01.2020'], TODAY), null);
  // The first date that fits wins.
  assert.equal(findDate(['Годен до 01.06.2027', 'Дата 10.12.2026'], TODAY), '2026-12-10');
});

test('the shop’s name skips titles, legal forms and addresses', () => {
  assert.equal(findShop(['КАССОВЫЙ ЧЕК', 'ПРИХОД', 'ООО «ПЯТЁРОЧКА»', 'г. Москва, ул. Ленина 1']), 'Пятёрочка');
  assert.equal(findShop(['Добро пожаловать!', 'Кафе Rohat']), 'Кафе Rohat');
  assert.equal(findShop(['12.12.2026', '+992 900 00 00 00']), '');
});

test('lines read apart are put back on their rows, left to right', () => {
  // A label and its amount far to the right, slightly lower, in a larger font.
  const lines: TextBox[] = [
    { text: '=134.99', x: 0.7, y: 0.512, width: 0.2, height: 0.03 },
    { text: 'ИТОГ', x: 0.1, y: 0.515, width: 0.15, height: 0.02 },
    { text: 'ООО "ЛЕНТА"', x: 0.3, y: 0.05, width: 0.4, height: 0.02 },
    { text: 'Хлеб', x: 0.1, y: 0.48, width: 0.1, height: 0.02 },
    { text: '=45.00', x: 0.7, y: 0.481, width: 0.2, height: 0.02 },
    { text: '  ', x: 0.5, y: 0.9, width: 0.1, height: 0.02 },
  ];
  assert.deepEqual(toRows(lines), ['ООО "ЛЕНТА"', 'Хлеб  =45.00', 'ИТОГ  =134.99']);
});

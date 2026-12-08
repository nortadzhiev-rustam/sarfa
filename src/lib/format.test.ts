import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, endOfDay, fromDateKey, notAfterToday, toDateKey, today } from './format.ts';

test('notAfterToday keeps past days and today, and turns future days into today', () => {
  const t = today();
  assert.equal(notAfterToday(t), t);
  assert.equal(notAfterToday(addDays(t, -21)), addDays(t, -21));
  assert.equal(notAfterToday(addDays(t, 1)), t);
  assert.equal(notAfterToday('2999-01-01'), t);
});

test('endOfDay is the last moment of the same local day', () => {
  const end = endOfDay('2026-03-29');
  assert.equal(toDateKey(end), '2026-03-29');
  assert.equal(end.getHours(), 23);
  assert.equal(end.getMinutes(), 59);
  assert.ok(end > fromDateKey('2026-03-29'));
  assert.ok(end < fromDateKey('2026-03-30'));
});

test('a picked date round-trips to the same local key whatever its time of day', () => {
  assert.equal(toDateKey(new Date(2026, 10, 17, 0, 0, 0)), '2026-11-17');
  assert.equal(toDateKey(new Date(2026, 10, 17, 23, 59)), '2026-11-17');
  assert.equal(toDateKey(fromDateKey('2026-11-17')), '2026-11-17');
});

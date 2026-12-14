import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CATEGORIES } from '../db/seed.ts';
import { inkOn, luminance } from './color.ts';
import { donutLabels, minLabelGap, type DonutLabel } from './donut.ts';
import { BUILT_IN_ICONS, CATEGORY_ICONS, defaultIcon, iconOrDefault } from './icons.ts';

const TAU = Math.PI * 2;
const GAP = minLabelGap(125, 12, 3);
const close = (a: number, b: number, msg?: string) => assert.ok(Math.abs(a - b) < 1e-9, msg ?? `${a} ≠ ${b}`);

/** Smallest angle between any two icons, across the top too. */
function tightest(labels: DonutLabel[]) {
  const a = labels.map((l) => ((l.angle % TAU) + TAU) % TAU).sort((x, y) => x - y);
  return Math.min(...a.map((x, i) => (i === a.length - 1 ? a[0] + TAU - x : a[i + 1] - x)));
}

test('every built-in category has an icon of its own, and the list has no repeats', () => {
  assert.deepEqual(Object.keys(BUILT_IN_ICONS).sort(), SEED_CATEGORIES.map((c) => c.id).sort());
  for (const icon of Object.values(BUILT_IN_ICONS)) assert.ok(CATEGORY_ICONS.includes(icon), icon);
  assert.equal(new Set(CATEGORY_ICONS).size, CATEGORY_ICONS.length);
  assert.equal(defaultIcon('e_groc'), 'cart');
  assert.equal(defaultIcon('e_lx2k9'), 'tag', 'a category the user made starts neutral');
  assert.equal(defaultIcon('toString'), 'tag');
  assert.equal(iconOrDefault('plane', 'e_groc'), 'plane');
  assert.equal(iconOrDefault(null, 'i_gift'), 'gift');
});

test('icons sit at the middle of their slices when there is room', () => {
  const labels = donutLabels([50, 30, 20], { minGap: GAP });
  assert.deepEqual(labels.map((l) => l.index), [0, 1, 2]);
  close(labels[0].mid, -Math.PI / 2 + Math.PI / 2);
  close(labels[1].mid, -Math.PI / 2 + TAU * 0.65);
  for (const l of labels) close(l.angle, l.mid);
  // One slice: its icon goes to the middle of the full ring, at the bottom.
  close(donutLabels([10], { minGap: GAP })[0].angle, Math.PI / 2);
  assert.deepEqual(donutLabels([], { minGap: GAP }), []);
  assert.deepEqual(donutLabels([0, 0], { minGap: GAP }), []);
});

test('slices below the threshold get no icon', () => {
  const labels = donutLabels([90, 9, 1], { minGap: GAP, minShare: 0.02 });
  assert.deepEqual(labels.map((l) => l.index), [0, 1]);
});

test('icons of neighbouring small slices move apart evenly, in order', () => {
  // 2.5% slices are 9° wide, closer than two icons may be.
  const values = [80, 2.5, 2.5, 2.5, 12.5];
  const labels = donutLabels(values, { minGap: GAP });
  assert.deepEqual(labels.map((l) => l.index), [0, 1, 2, 3, 4]);
  const [, a, b, c] = labels;
  close(b.angle, b.mid, 'the middle one stays put');
  close(b.angle - a.angle, GAP);
  close(c.angle - b.angle, GAP);
  assert.ok(a.angle < a.mid && c.angle > c.mid);
  assert.ok(tightest(labels) >= GAP - 1e-9);
});

test('icons on both sides of the top keep apart across it', () => {
  // The last slice ends at the top, where the first one starts.
  const labels = donutLabels([3, 60, 34, 3], { minGap: GAP });
  assert.equal(labels.length, 4);
  assert.ok(tightest(labels) >= GAP - 1e-9);
  // Each moved away from the other: the first clockwise, the last back.
  assert.ok(labels[0].angle > labels[0].mid);
  assert.ok(labels[3].angle < labels[3].mid);
});

test('when icons crowd too much, the smallest slices give way', () => {
  // 25 slices of 2.6–3.8%, with one of 22% that gets crowded by them.
  const values = [22, ...Array.from({ length: 25 }, (_, i) => 3.8 - i * 0.05)];
  const labels = donutLabels(values, { minGap: GAP, maxShift: 0.3 });
  assert.ok(labels.length < values.length);
  assert.ok(labels.some((l) => l.index === 0), 'the big slice keeps its icon');
  assert.ok(tightest(labels) >= GAP - 1e-9);
  for (const l of labels) assert.ok(Math.abs(l.angle - l.mid) <= 0.3 + 1e-9);
  // The crowd's last, smallest slices gave way, not its first, larger ones.
  assert.ok(labels.some((l) => l.index === 1));
  assert.ok(!labels.some((l) => l.index === 25));
});

test('more icons than fit around the ring: only as many as fit stay', () => {
  const labels = donutLabels(Array.from({ length: 40 }, () => 1), { minGap: GAP, minShare: 0 });
  assert.ok(labels.length <= Math.floor(TAU / GAP));
  assert.ok(tightest(labels) >= GAP - 1e-9);
});

test('icon ink: deep green on the light palette colours, white on dark ones', () => {
  const dark = '#00352d';
  for (const c of ['#e8875a', '#ff6f59', '#f2a8c9', '#e06c9f', '#c98bf0', '#b0a2ff', '#6c8cff', '#5fb3f0', '#4fd1c5', '#58c9a0', '#7ccf6b', '#9bb86a', '#f5c84c', '#d9a066', '#a7b4b0']) {
    assert.equal(inkOn(c, dark, '#ffffff'), dark, c);
  }
  assert.equal(inkOn('#1f3a93', dark, '#ffffff'), '#ffffff');
  assert.equal(inkOn('#000', dark, '#ffffff'), '#ffffff');
  assert.equal(inkOn('teal', dark, '#ffffff'), dark, 'a colour it cannot read');
  close(luminance('#ffffff') ?? NaN, 1);
  close(luminance('#000000') ?? NaN, 0);
  assert.equal(luminance('#12345'), null);
});

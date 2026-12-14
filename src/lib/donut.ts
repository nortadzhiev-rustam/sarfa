/**
 * Where the donut on Обзор puts each slice's icon. Angles are in radians and grow clockwise on
 * screen (y points down), like the donut's own: its first slice starts at -π/2, the top.
 */

const TAU = Math.PI * 2;
const EPS = 1e-9;

export interface DonutLabel {
  /** The slice's index in the values given */
  index: number;
  /** Middle of the slice */
  mid: number;
  /** Where its icon sits: the middle, or nudged away from a neighbour's icon */
  angle: number;
}

export interface LabelOptions {
  /** Smallest angle between two icons' centres; see `minLabelGap` */
  minGap: number;
  /** Slices below this share of the total get no icon */
  minShare?: number;
  /** How far an icon may move from its slice; past it, the smallest slice nearby loses its icon instead */
  maxShift?: number;
}

/** The angle two round icons of `iconRadius`, centred `radius` from the middle, need to keep `space` between them. */
export function minLabelGap(radius: number, iconRadius: number, space: number): number {
  return 2 * Math.asin(Math.min(1, (iconRadius + space / 2) / radius));
}

/**
 * Icons for the slices of `values`, in slice order. Each sits at its slice's middle unless that is
 * closer than `minGap` to a neighbour's; then neighbours spread out evenly around where they'd be.
 * Slices too small, or icons that would move too far, are left out, smallest first.
 */
export function donutLabels(values: number[], { minGap, minShare = 0.02, maxShift = 0.45 }: LabelOptions): DonutLabel[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  if (!(total > 0)) return [];

  let items: { index: number; mid: number; value: number }[] = [];
  let start = -Math.PI / 2;
  values.forEach((v, index) => {
    const value = Math.max(0, v);
    const sweep = (value / total) * TAU;
    if (value / total >= minShare) items.push({ index, mid: start + sweep / 2, value });
    start += sweep;
  });

  for (;;) {
    const placed = spread(items.map((it) => it.mid), minGap);
    let drop: number[];
    if (placed) {
      let worst = 0;
      placed.shifts.forEach((s, k) => {
        if (Math.abs(s) > Math.abs(placed.shifts[worst])) worst = k;
      });
      if (!items.length || Math.abs(placed.shifts[worst]) <= maxShift + EPS) {
        return items.map((it, k) => ({ index: it.index, mid: it.mid, angle: it.mid + placed.shifts[k] }));
      }
      // Too crowded there: the smallest slice among the icons pushed together gives way.
      drop = items.flatMap((_, k) => (placed.group[k] === placed.group[worst] ? [k] : []));
    } else {
      drop = items.map((_, k) => k);
    }
    const smallest = drop.reduce((a, b) => (items[b].value < items[a].value ? b : a));
    items = items.filter((_, k) => k !== smallest);
  }
}

/**
 * Moves sorted angles (`mids`, within one turn) apart until neighbours are at least `gap` apart,
 * keeping their order and moving each group as little as it can (its average stays put).
 * Null when they can't all fit around the circle.
 */
function spread(mids: number[], gap: number): { shifts: number[]; group: number[] } | null {
  const n = mids.length;
  if (n * gap > TAU + EPS) return null;
  if (n <= 1) return { shifts: mids.map(() => 0), group: mids.map(() => 0) };

  // Open the circle at the widest space between neighbours, so no icon has to cross that point.
  let cut = 0;
  let widest = -1;
  for (let k = 0; k < n; k++) {
    const space = k === n - 1 ? mids[0] + TAU - mids[n - 1] : mids[k + 1] - mids[k];
    if (space > widest) {
      widest = space;
      cut = (k + 1) % n;
    }
  }
  const order = mids.map((_, j) => (cut + j) % n);
  const xs = order.map((k) => mids[k] + (k < cut ? TAU : 0));

  // Groups of icons that touch, each kept `gap` apart and centred on its members' own places.
  // `sum` adds up where each member would put the group's first icon.
  const runs: { first: number; size: number; sum: number }[] = [];
  xs.forEach((x, j) => {
    let run = { first: j, size: 1, sum: x };
    while (runs.length) {
      const prev = runs[runs.length - 1];
      if (prev.sum / prev.size + prev.size * gap <= run.sum / run.size + EPS) break;
      runs.pop();
      run = { first: prev.first, size: prev.size + run.size, sum: prev.sum + run.sum - run.size * prev.size * gap };
    }
    runs.push(run);
  });

  const shifts = new Array<number>(n);
  const group = new Array<number>(n);
  runs.forEach((run, g) => {
    for (let m = 0; m < run.size; m++) {
      const j = run.first + m;
      shifts[order[j]] = run.sum / run.size + m * gap - xs[j];
      group[order[j]] = g;
    }
  });

  // The last icon and the first meet again across the opening.
  const first = xs[0] + shifts[order[0]];
  const last = xs[n - 1] + shifts[order[n - 1]];
  if (first + TAU - last < gap - EPS) return null;
  return { shifts, group };
}

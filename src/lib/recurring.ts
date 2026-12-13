import { addMonths } from './format.ts';
import type { RecurringRule } from './types.ts';

const pad = (n: number) => String(n).padStart(2, '0');

/** Day `day` of `month` (YYYY-MM), moved back to the month's last day when it has fewer days. */
export function dateInMonth(month: string, day: number): string {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${month}-${pad(Math.min(Math.max(1, day), last))}`;
}

/**
 * Dates a rule still has to add, oldest first: one per month after `lastMonth` whose day has
 * come by `todayKey`. Months the app wasn't opened in are caught up, at most `max` at a time.
 */
export function dueDates(rule: Pick<RecurringRule, 'day' | 'lastMonth'>, todayKey: string, max = 36): string[] {
  const out: string[] = [];
  let month = addMonths(rule.lastMonth, 1);
  while (out.length < max) {
    const date = dateInMonth(month, rule.day);
    if (date > todayKey) break;
    out.push(date);
    month = addMonths(month, 1);
  }
  return out;
}

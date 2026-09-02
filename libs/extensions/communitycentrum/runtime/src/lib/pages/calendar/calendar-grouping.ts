import type { IIdAndBrief } from '@sneat/core';
import type {
  ICalendarHappeningBrief,
  IHappeningSlot,
  WeekdayCode2,
} from '@sneat/extension-calendarius-contract';

// Pure, framework-free grouping so it is unit-testable without Angular/Firestore.
// Monday-first, matching WeekdayCode2's own semantic order (mo..su).
export const WEEKDAY_ORDER: readonly WeekdayCode2[] = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

/** One happening's slot, on one of the weekdays it recurs on. */
export interface IRecurringWeekdayEntry {
  readonly happening: IIdAndBrief<ICalendarHappeningBrief>;
  readonly slot: IHappeningSlot;
}

export type RecurringByWeekday = ReadonlyMap<WeekdayCode2, readonly IRecurringWeekdayEntry[]>;

/**
 * Buckets recurring happenings' slots under every weekday they run on. A
 * happening with slots on several weekdays, or several slots on the same
 * weekday (e.g. a morning and an evening class), appears once per (weekday,
 * slot) pair — each with that slot's own time, not a generic happening-level
 * entry — so a weekday's list shows the real times happening there. Only
 * weekdays with at least one entry are present, in WEEKDAY_ORDER; within a
 * weekday, entries keep the input happening order, then slot key order.
 */
export function groupRecurringByWeekday(
  items: readonly IIdAndBrief<ICalendarHappeningBrief>[],
): RecurringByWeekday {
  const byWeekday = new Map<WeekdayCode2, IRecurringWeekdayEntry[]>();
  for (const happening of items) {
    for (const slot of Object.values(happening.brief.slots ?? {})) {
      for (const wd of slot.weekdays ?? []) {
        const entry: IRecurringWeekdayEntry = { happening, slot };
        const bucket = byWeekday.get(wd);
        if (bucket) {
          bucket.push(entry);
        } else {
          byWeekday.set(wd, [entry]);
        }
      }
    }
  }
  const ordered = new Map<WeekdayCode2, readonly IRecurringWeekdayEntry[]>();
  for (const wd of WEEKDAY_ORDER) {
    const bucket = byWeekday.get(wd);
    if (bucket) {
      ordered.set(wd, bucket);
    }
  }
  return ordered;
}

// A fixed Monday (2024-01-01, UTC) used only as a weekday-name carrier: format
// it with `{ weekday: 'long', timeZone: 'UTC' }` to get the locale's real
// weekday name without hand-translating seven more strings per locale. UTC is
// pinned on the format call (not just the source date) so the result can't
// shift by a day for a viewer whose local timezone falls on the other side of
// this instant from UTC.
const REFERENCE_MONDAY_UTC = Date.UTC(2024, 0, 1);

export function weekdayReferenceDate(code: WeekdayCode2): Date {
  const offset = WEEKDAY_ORDER.indexOf(code);
  return new Date(REFERENCE_MONDAY_UTC + offset * 24 * 60 * 60 * 1000);
}

// The "upcoming singles" start-time/sort helpers (parseSlotStart,
// earliestSingleSlot, sortUpcomingSingles, parseTimeOfDay) live in
// ./calendar-singles.ts, not here — this file is scoped to the recurring
// weekly-schedule grouping only.

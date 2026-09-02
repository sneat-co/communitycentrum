import type { IIdAndBrief } from '@sneat/core';
import type { ICalendarHappeningBrief } from '@sneat/extension-calendarius-contract';
import { WEEKDAY_ORDER, groupRecurringByWeekday, weekdayReferenceDate } from './calendar-grouping';

function brief(
  id: string,
  slots: Readonly<Record<string, { weekdays: string[]; start?: { time?: string } }>>,
): IIdAndBrief<ICalendarHappeningBrief> {
  return {
    id,
    brief: {
      type: 'recurring',
      status: 'active',
      kind: 'activity',
      title: id,
      slots,
    } as unknown as ICalendarHappeningBrief,
  };
}

describe('groupRecurringByWeekday', () => {
  it('returns an empty map for no happenings', () => {
    expect(groupRecurringByWeekday([]).size).toBe(0);
  });

  it('buckets a slot under every weekday it recurs on, keeping the slot with the entry', () => {
    const yoga = brief('yoga', { s1: { weekdays: ['mo', 'we'], start: { time: '09:00' } } });
    const result = groupRecurringByWeekday([yoga]);
    expect([...result.keys()]).toEqual(['mo', 'we']);
    expect(result.get('mo')).toEqual([{ happening: yoga, slot: yoga.brief.slots?.['s1'] }]);
    expect(result.get('we')).toEqual([{ happening: yoga, slot: yoga.brief.slots?.['s1'] }]);
  });

  it('keeps two same-weekday slots of one happening as two distinct entries (different times)', () => {
    const clinic = brief('clinic', {
      morning: { weekdays: ['mo'], start: { time: '08:00' } },
      evening: { weekdays: ['mo'], start: { time: '18:00' } },
    });
    const result = groupRecurringByWeekday([clinic]);
    expect(result.get('mo')?.length).toBe(2);
    expect(result.get('mo')?.map((e) => e.slot.start?.time)).toEqual(['08:00', '18:00']);
  });

  it('ignores a happening with no slots or no weekdays', () => {
    const noSlots = brief('no-slots', {});
    const noWeekdays = brief('no-weekdays', { s1: { weekdays: [] } });
    expect(groupRecurringByWeekday([noSlots, noWeekdays]).size).toBe(0);
  });

  it('orders weekdays mo..su and omits weekdays with nothing scheduled', () => {
    const fri = brief('fri-only', { s1: { weekdays: ['fr'] } });
    const mon = brief('mon-only', { s1: { weekdays: ['mo'] } });
    const result = groupRecurringByWeekday([fri, mon]);
    expect([...result.keys()]).toEqual(['mo', 'fr']);
  });

  it('lists multiple happenings on the same weekday in input order', () => {
    const a = brief('a', { s1: { weekdays: ['mo'] } });
    const b = brief('b', { s1: { weekdays: ['mo'] } });
    const result = groupRecurringByWeekday([a, b]);
    expect(result.get('mo')?.map((e) => e.happening.id)).toEqual(['a', 'b']);
  });
});

describe('weekdayReferenceDate', () => {
  it('returns a distinct UTC date per weekday, in WEEKDAY_ORDER', () => {
    const dates = WEEKDAY_ORDER.map((wd) => weekdayReferenceDate(wd));
    const isoDays = dates.map((d) => d.toISOString().slice(0, 10));
    expect(new Set(isoDays).size).toBe(WEEKDAY_ORDER.length);
    // Monday first, and each following day is exactly +1 UTC day.
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i].getTime() - dates[i - 1].getTime()).toBe(24 * 60 * 60 * 1000);
    }
  });

  it('formats to the expected English weekday names via Intl', () => {
    const names = WEEKDAY_ORDER.map((wd) =>
      new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(weekdayReferenceDate(wd)),
    );
    expect(names).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });
});

// "Upcoming singles" start-time parsing (parseSlotStart, earliestSingleSlot,
// sortUpcomingSingles, parseTimeOfDay) is tested in ./calendar-singles.spec.ts.

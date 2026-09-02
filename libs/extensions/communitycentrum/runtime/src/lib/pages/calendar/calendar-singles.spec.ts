import type { IHappeningContext } from '@sneat/extension-calendarius-contract';
import {
  earliestSingleSlot,
  parseSlotStart,
  parseTimeOfDay,
  sortUpcomingSingles,
} from './calendar-singles';

function single(
  id: string,
  slots: Readonly<Record<string, { start?: { date?: string; time?: string } }>>,
): IHappeningContext {
  return {
    id,
    brief: {
      type: 'single',
      status: 'active',
      kind: 'activity',
      title: id,
      slots,
    },
  } as unknown as IHappeningContext;
}

describe('sortUpcomingSingles', () => {
  it('orders dated happenings earliest-first', () => {
    const late = single('late', { s: { start: { date: '2026-09-10', time: '10:00' } } });
    const early = single('early', { s: { start: { date: '2026-09-03', time: '09:00' } } });
    expect(sortUpcomingSingles([late, early]).map((h) => h.id)).toEqual(['early', 'late']);
  });

  it('sorts by time on the same date', () => {
    const evening = single('evening', { s: { start: { date: '2026-09-03', time: '18:00' } } });
    const morning = single('morning', { s: { start: { date: '2026-09-03', time: '08:00' } } });
    expect(sortUpcomingSingles([evening, morning]).map((h) => h.id)).toEqual(['morning', 'evening']);
  });

  it('sorts undated happenings after every dated one', () => {
    const undated = single('undated', {});
    const dated = single('dated', { s: { start: { date: '2026-12-31', time: '23:00' } } });
    expect(sortUpcomingSingles([undated, dated]).map((h) => h.id)).toEqual(['dated', 'undated']);
  });

  it('does not mutate the input array', () => {
    const b = single('b', { s: { start: { date: '2026-09-10' } } });
    const a = single('a', { s: { start: { date: '2026-09-01' } } });
    const input = [b, a];
    sortUpcomingSingles(input);
    expect(input).toEqual([b, a]);
  });
});

describe('earliestSingleSlot', () => {
  it('returns undefined for a happening with no dated slot', () => {
    expect(earliestSingleSlot(single('title-only', {}))).toBeUndefined();
  });

  it('picks the earliest of several dated slots', () => {
    const h = single('multi', {
      later: { start: { date: '2026-09-05', time: '10:00' } },
      earlier: { start: { date: '2026-09-02', time: '10:00' } },
    });
    expect(earliestSingleSlot(h)).toEqual({ date: '2026-09-02', time: '10:00' });
  });
});

describe('parseSlotStart', () => {
  it('parses a date and time into a real Date', () => {
    const date = parseSlotStart({ date: '2026-09-03', time: '14:30' });
    expect(date?.toISOString().slice(0, 16)).toBe('2026-09-03T14:30');
  });

  it('defaults a missing time to midnight', () => {
    const date = parseSlotStart({ date: '2026-09-03' });
    expect(date?.toISOString().slice(0, 16)).toBe('2026-09-03T00:00');
  });

  it('returns undefined for a missing or malformed date', () => {
    expect(parseSlotStart(undefined)).toBeUndefined();
    expect(parseSlotStart({ date: 'not-a-date' })).toBeUndefined();
  });
});

describe('parseTimeOfDay', () => {
  it('parses HH:MM onto a fixed UTC reference date', () => {
    const date = parseTimeOfDay('09:15');
    expect(date?.getUTCHours()).toBe(9);
    expect(date?.getUTCMinutes()).toBe(15);
  });

  it('returns undefined for missing or malformed input', () => {
    expect(parseTimeOfDay(undefined)).toBeUndefined();
    expect(parseTimeOfDay('9:15')).toBeUndefined();
    expect(parseTimeOfDay('25:00')).toBeUndefined();
  });
});
